# Timer: decisões técnicas e conflitos

Código: `src/timer/core.ts` (regras, função pura), `src/timer/mode.ts` (método e fonte do tempo), `src/hooks/useAttempt.ts` (liga as fontes ao núcleo, confere o cubo e grava), `src/cube/judge.ts` (estado final → penalidade), `src/timer/useTimerInput.ts` (teclado e toque), `src/timer/TimerDisplay.tsx` (mostrador).

## Métodos, escolhidos por sessão

| Método | Quem mede | Papel do Smart Cube |
|---|---|---|
| Cronômetro | só teclado ou toque; o Smart Timer conectado é ignorado | só exibição: 3D e scramble guiado |
| Digitar tempo | o tempo digitado | só exibição |
| Smart Cube (só 3x3) | a fonte do tempo escolhida: Cronômetro, Smart Timer, timer com cabo ou Cubo (do 1º giro após o scramble até o cubo ficar resolvido, pelo relógio do cubo). No 3x3 Blind não há a fonte Cubo: a memorização conta, e o cubo só mediria a partir do 1º giro; uma sessão antiga com Cubo passa a usar Cronômetro | obrigatório: libera o início, registra os giros e define a penalidade |
| Smart Timer | só o Smart Timer; sem ele conectado e lendo, o início fica bloqueado | só exibição: 3D e scramble guiado |
| Timer com cabo (P2) | só o timer ligado na entrada de microfone; sem o sinal chegando, o início fica bloqueado | só exibição: 3D e scramble guiado |

- No Smart Cube, a fonte escolhida é a única que mede. Com Cronômetro, o GAN Timer conectado é ignorado; com Smart Timer, o teclado não cronometra.
- Sem escolha feita, a fonte é o próprio cubo (até a 1.0.0-rc.1, era o teclado). Quem já escolheu outra fonte continua com ela.
- A desconexão de um aparelho não muda as escolhas: o app avisa e impede o início até ele voltar.
- A lista segue a ordem alfabética.
- Sessões sem método próprio usam o global (Ajustes, Timer), que começa em Cronômetro. Trocar o método na tela do Timer vale só para a sessão. Até a 1.0.0-beta.3, o antigo "Cronômetro" também media pelo GAN Timer conectado; agora isso é o método Smart Timer.
- No Fewest Moves e no Multi-Blind não há método: o resultado é sempre digitado e o início fica bloqueado.

## Estados

| Estado | Na interface |
|---|---|
| `idle` | aguardando |
| `holding` | preparação: tecla, toque ou mãos no GAN Timer |
| `running` | em execução, com `clock` = `manual` ou `gan` |
| `review` | parado e aguardando: `checking` (conferindo o cubo) ou `flagged` (a pessoa decide) |
| `done` | concluído; a próxima tentativa parte daqui |
| `inspecting` | inspeção (opcional; ver abaixo) |

Um evento que não cabe no estado atual é ignorado. Cada transição produz no máximo um registro.

## Smart Cube

**Início.** Só com o estado do cubo igual ao do scramble (`TrainingMachine` em `ready`). Antes disso, o teclado não inicia e o GAN Timer é ignorado, inclusive o tempo que ele enviar; a tela diz o motivo. Um giro depois da conferência e antes do início é tratado como desvio: o app pede para desfazê-lo.

**Giros do solve.** Contam a partir do início do timer. Com o Smart Timer, contam a partir do "pronto" (mãos no aparelho, luz verde): o pacote de início pode chegar depois do primeiro giro. Se as mãos saírem sem iniciar e o cubo tiver sido girado, o scramble recomeça do estado atual.

**Penalidade pelo estado final.** Na parada, o app pede o estado ao cubo e decide pela resposta:

| Estado final | Resultado |
|---|---|
| resolvido | sem penalidade |
| a uma rotação de face, de 90° ou 180° | sem penalidade, com aviso na tela |
| mais longe | DNF |

Nada é gravado até a resposta. A penalidade nunca é inventada:

| Caso | O que acontece |
|---|---|
| Cubo desconectado na parada ou durante a conferência | tentativa sinalizada |
| Sem resposta em 1,5 s, com a sincronização pendente | tentativa sinalizada |
| Estado impossível (cores ou centros errados) | tentativa sinalizada |
| Sem resposta, mas com a sincronização em dia | vale o estado acompanhado pelo app |
| Fonte Cubo, e o cubo não mandou o horário do 1º ou do último giro (giro recuperado, Gen3/Gen4) | o tempo vem do navegador (chegada do 1º giro até a do giro que resolveu), pode estar um pouco acima, e a tentativa é sempre sinalizada (`flag: 'time'`), mesmo com o cubo conferido |

GAN Smart Timer: se o pacote com o tempo final chegar corrompido, o app lê o tempo do mostrador do timer (`getRecordedTimes`) e só o usa se ficar entre 3 s abaixo e 1 s acima da duração vista pelo navegador; senão, avisa e não grava.

Numa tentativa sinalizada, o tempo aparece na tela e a pessoa escolhe sem penalidade, DNF ou descartar. Ela não pode iniciar outra tentativa antes de decidir.

Decisão do usuário (2026-12-30): no Smart Cube não há +2, nem automático nem pelos botões, teclas e gestos do Timer. Continuam o da inspeção e a correção pelo histórico.

O QiYi e o MHC só avisam quando giram, sem pedido de estado: na conferência, fora do resolvido, `Mirror.settle` espera até 1 s pelo último giro, que pode ainda estar chegando.

## Outros conflitos

| Caso | O que acontece |
|---|---|
| O pacote de início do GAN Timer se perde | o tempo final ainda vale, se o início era permitido |
| O tempo final do GAN Timer se perde | nada é gravado; o app avisa |
| O GAN Timer desconecta durante o solve que ele mede | nada é gravado; o app avisa |
| Troca de sessão, scramble da sala ou página durante o solve | valem o scramble, a sessão e o método do início |

## Inspeção

Opcional e desligada por padrão (`Settings.inspOn`; o campo antigo `insp` estava ligado para todos com a inspeção desativada, por isso não é usado). `inspects` em `src/timer/mode.ts` diz quando ela vale: não no Blind, nem com o Smart Cube como fonte do tempo, que só começa no 1º giro. Espaço ou toque inicia a inspeção também quando o Smart Timer mede. A penalidade dela se junta à do estado final do cubo: vale a mais grave. Os avisos aos 8 e 12 s e os sons ficam em `src/hooks/useFeedback.ts`, que só observa o núcleo.

## Ajustes globais e por sessão

`src/lib/scope.ts`: os ajustes de `SCOPED` podem ter um valor próprio em `Session.set`. O timer lê sempre `useApp().eff` (globais com as trocas da sessão), nunca `set`, e grava com `patchTimer`. Método e fonte do tempo seguem a mesma ideia com `Session.method`/`clock` e `Settings.entry`/`clock`.

## O que some durante a solve

`src/timer/hide.ts`: uma escolha por parte da tela e por widget. Sem escolha salva, somem o painel, os botões, o scramble e os widgets, menos o Solve ao vivo; quem tinha desligado "esconder os painéis" continua vendo tudo. As partes ficam transparentes, sem sair do lugar.

## Fases (Multi-Phase)

`Settings.phases` (global ou por sessão, 1 a 10) vai para `Config.phases` e é capturado no início da tentativa. Com fases, `press` marca em `Core.splits` até faltar uma; o último para o tempo. `SPLIT_GUARD` (150 ms) ignora a mesma batida em várias teclas. Nos timers externos, o toque só marca (relógio do navegador) e quem para é o aparelho; marca além do tempo dele é descartada. Com o Smart Cube medindo, não há fases: as dele saem da reconstrução. O solve guarda só as marcas do meio (`Solve.ph`); a última fase vai até `t`, então corrigir o tempo não mexe nas outras. O +2 vale para a solve, não para uma fase. Leitura em `src/lib/phases.ts`.

## Scramble inserido

`useScramble().insert(texto)` põe o texto como o scramble atual, uma vez só; "Anterior" volta ao que estava. Inserir e fixar passam pela mesma conferência (`src/services/readScramble.ts`), que aplica o texto no quebra-cabeça da modalidade.

## Scramble fixo

`useScramble().fix(texto)` repete o scramble até soltar ou trocar de modalidade; numa rodada de Battle, vale o da sala. Como o texto não muda, `turn` avisa o acompanhamento do cubo de que ele deve ser refeito. O solve é gravado com `repeat`, para dois tempos iguais no mesmo scramble não parecerem evento duplicado do aparelho.

## Timer com cabo (P2)

Código: `src/services/cable` (`connect.ts` abre o microfone, `decoder.ts` lê o sinal, `cableState.ts` vira fases) e `src/hooks/useCableTimer.ts`. Para o núcleo, é a mesma fonte `gan` do Smart Timer; `useAttempt.device` diz qual aparelho vale, e os eventos do outro são ignorados.

- O sinal é serial de 1200 bauds, repetido várias vezes por segundo. O pacote tem a letra de estado, 5 ou 6 dígitos, a soma dos dígitos + 64, LF e CR. Fontes: `Protocol.md` de PaddyCo/StackmatTimer e a biblioteca MIT stilesdev/stackmat, que lê o mesmo sinal dos testes com os mesmos tempos.
- O timer da MoYu usa outro sinal no mesmo cabo: 8000 pulsos por segundo, 24 bits com os 6 dígitos do tempo, sem soma nem letra de estado. Por isso só vale depois de 3 leituras coerentes seguidas. Fonte: leitura do `stackmat.js` do csTimer.
- Não usamos a biblioteca: ela descarta os erros do microfone, perde pacotes cortados entre dois blocos de áudio e só lê uma polaridade.
- Quem decide é o tempo, não a letra: se mudou, está correndo; se repetiu, parou. Um timer que não manda a letra de "parado" também funciona.
- O tempo que já estava no visor ao conectar não é gravado.
- Se o sinal some no meio da solve, a tentativa é desfeita com aviso. Se ele volta com o tempo ainda correndo, a medição é retomada.

## QiYi Smart Timer

Código: `src/services/qiyi`. `connectTimer` (`src/services/gan/timer.ts`) abre um seletor só, com GAN e QiYi, e segue pela marca do aparelho escolhido. Os eventos que saem são os mesmos.

- Protocolo próprio, cifrado em AES-128 com chave fixa. Fonte: leitura do `qiyitimer.js` do csTimer (GPL); aqui há só os fatos do protocolo, com código escrito do zero.
- O cumprimento inicial leva o endereço do aparelho, deduzido do fim do nome Bluetooth. Se o nome fugir do padrão, tentamos os anúncios Bluetooth, que dependem da opção experimental do navegador.
- O tempo oficial chega num aviso próprio, logo depois do de parada, e é confirmado ao timer. Se não chegar em 0,8 s, vale o tempo do aviso de parada.
- Um tempo guardado no timer antes da conexão é confirmado, mas não gravado.
- A inspeção do próprio timer é ignorada: vale a do app.

## Teclas que iniciam e param

Código: `startsWith` e `stopsWith` em `src/timer/keymap.ts`. `Settings.startKey` (padrão: espaço) e `Settings.stopKey` (padrão: qualquer tecla) aceitam `space` ou `any`; valem só para o teclado e para todas as sessões.

- `Esc` nunca inicia nem para. Com o tempo correndo no Cronômetro, não faz nada.
- Todo atalho exige Alt (decisão do usuário, 2027-01-01: teclas soltas eram apertadas sem querer); só o `Esc`, que cancela, fica sem. O +2 é Alt+X porque Alt+P já é Pyraminx. As combinações fixas (`FIXED`) não podem ser escolhidas; uma troca antiga que use uma delas volta ao padrão.
- O mouse é ignorado: só toque e caneta usam a área do timer.

## Relays

Código: `src/lib/relay.ts` (cubos, nomes, comparação) e `src/hooks/useLegs.ts`. O scramble inteiro, uma linha por cubo, é gravado no solve; na tela aparece um cubo por vez.

- O início fica bloqueado (`block` = `relay`) até a pessoa chegar ao último cubo. Voltar para conferir não bloqueia de novo; um scramble novo, ou o fixo repetido, sim.
- Atalhos e gestos de anterior e próximo andam pelos cubos. Scramble novo, só no botão "Novo relay".
- Digitar o tempo não exige passar pelos cubos.
- No relay personalizado, os cubos ficam em `Session.relay`: uma quantidade por item de `RELAY_CHOICES`, do 2x2 ao 7x7 e depois os side events (sem eles, só as seis primeiras, como antes). Item novo entra só no fim da lista. Médias, recordes, metas e comparações só juntam relays com os mesmos cubos.

## Gestos (celular)

Código: `src/timer/swipe.ts` (ações e direção) e `src/timer/useSwipe.ts`. Só no toque e com o timer parado. `Settings.penBy` escolhe se penalidade e exclusão vão por gestos, botões ou os dois; com "Somente botões", `swipeFor` anula só os gestos que mexem na última solve.

- O mesmo toque prepara o início. Se o dedo sair do lugar nos primeiros 350 ms, vira gesto e a preparação é desfeita, então deslizar nunca inicia. Depois disso, mexer o dedo não cancela.
- No Smart Cube, "Penalidade" vira exclusão: a penalidade vem do estado final do cubo.
