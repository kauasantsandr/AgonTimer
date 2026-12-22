---
name: cubing-engineering
description: Visão geral da arquitetura do CUBING, regras de preservação, validação obrigatória e lacunas conhecidas. Use antes de criar, alterar, depurar ou refatorar funcionalidades centrais (timer, scrambles, Smart Cube e Smart Timer GAN, estado e visualização 3D do cubo, treino, gravação de solves, multiplayer) e antes de trocar ou atualizar bibliotecas e protocolos.
---

# Engenharia do CUBING

Esta Skill dá a visão do conjunto, o que preservar e como validar. Os invariantes detalhados ficam nas skills de área; carregue também a da área alterada:

| Área | Skill |
|---|---|
| Cubo, Bluetooth GAN, GAN Timer, treino, 3D | `smart-cube` |
| Timer manual, solves, scrambles, estatísticas, persistência | `solves-data` |
| Servidor, salas, Socket.IO | `multiplayer` |

Conteúdo levantado do código em 2026-12-20. Se o código divergir deste texto, vale o código: corrija a Skill na mesma tarefa.

## Regras

**Preservar**
1. Antes de alterar, leia o fluxo inteiro afetado e liste o que já funciona nele. Nada disso pode sumir ou mudar sem pedido do usuário.
2. Faça a menor alteração que resolve o pedido. Não aproveite para refatorar, renomear ou reformatar.
3. As lacunas abaixo são conhecimento, não autorização: não as corrija de passagem. Avise o usuário se a tarefa esbarrar em uma.

**Não substituir sem necessidade**

4. Mantenha os protocolos e bibliotecas da tabela de stack. Uma troca, ou um protocolo próprio em paralelo, exige as três condições: limitação demonstrada (erro, teste ou trecho do código da biblioteca), alternativa dentro da biblioteca atual descartada e aprovação explícita do usuário. "Mais moderno" ou "mais simples" não basta.
5. Não reimplemente criptografia, UUIDs ou decodificação GAN: isso é do `gan-web-bluetooth`. Um modelo não suportado pode exigir adaptador próprio, mas só com dados de hardware real.
6. Não mude os contratos compartilhados (54 facelets URFDLB, notação de movimentos, `CubeEvent`, `TimerEvent`, eventos Socket.IO, chave `cubing.v2`) sem atualizar todos os consumidores e tratar dados já salvos.

**Não inventar**

7. Afirme sobre dispositivo, protocolo ou biblioteca apenas o que estiver no código, em `node_modules/<lib>` ou em teste. O resto é hipótese e deve ser dito como tal.

## 1. Stack e estrutura

| Função | Tecnologia (versão instalada) | Único ponto de uso |
|---|---|---|
| UI | React 19.3.1, TypeScript 7.1.2, Vite 8.4.4 | `src/` |
| Bluetooth GAN | gan-web-bluetooth 3.0.2 (observables rxjs) | `src/services/gan/` |
| Render 3D | three 0.187.0, sem wrapper React | `src/cube/CubeView.tsx` |
| Scrambles | cubing 0.66.1 (`cubing/scramble`) | `src/services/scrambles.ts` |
| Tempo real | socket.io e socket.io-client 4.8.4 | `server/index.js`, `src/services/multiplayer.ts` |
| Testes | vitest 5.1.2, ambiente node | `tests/` |

- `src/App.tsx`: `Shell` cria os hooks de dispositivo, sala, scramble e tentativa e troca as páginas por `useState` (não há roteador). `TimerPage` junta `panels` (sessão), `timer` (centro) e `widgets`.
- `src/widgets/registry.tsx`: lista `WIDGETS`. A ordem e a visibilidade ficam em `Settings.widgets`; `layout.ts` tolera dados antigos ou inválidos. `fits.ts` esconde o widget que não serve na sessão (método e modalidade), sem mexer na escolha salva.
- `src/store/AppStore.tsx`: contexto React com sessões, solves e ajustes, persistido em localStorage.
- `src/cube`: lógica pura e `CubeView`. `src/hooks`: ligação com React. `src/lib`: funções puras. `src/views` e `src/components`: telas.
- `src/settings`: janela de ajustes por seções. PWA: `scripts/sw.js` vira `dist/sw.js` no build (plugin em `vite.config.ts`) com a lista de todos os arquivos; `lib/pwa.ts` registra. Mudou o build? Teste sem internet no app compilado.
- `vite.config.ts` exclui `cubing` do pré-bundle e usa workers ES. As opções de `build` e o import dinâmico em `services/scrambles.ts` mantêm o worker de scrambles longe de código com DOM. Não altere nada disso sem gerar um scramble no app compilado: a falha não aparece no build nem nos testes.

## 2. Timer (`src/timer`, `src/hooks/useAttempt.ts`)

Resultado por modalidade em `lib/result.ts` (`metric(event)`): tempo, movimentos no FMC (`Solve.fm`, `sol`) ou pontos no Multi-Blind (`Solve.mb`). Estatísticas recebem `metric.value` e `metric.defs`; exiba sempre com `metric.solve/single/avg`, nunca com `fmt` direto. No FMC e no Multi-Blind o núcleo fica bloqueado e o resultado entra por `timer/ResultForms.tsx` → `useAttempt.typed`.

Um núcleo puro (`core.ts`) recebe eventos do teclado/toque e do GAN Timer: `idle → holding → running → done`, mais `review` (`checking`, `flagged`). Métodos por sessão (`mode.ts`): Teclado, Digitar tempo, Smart Timer e Smart Cube, que tem fonte do tempo própria (Teclado, Smart Timer ou Cubo; no 3x3 Blind o Cubo não mede, `cubeClockAllowed`/`sourceOf`). Só mede a fonte do método: Teclado ignora o Smart Timer. "Timer com cabo (P2)" é só uma opção desativada. Estados, regras e conflitos em `docs/timer.md`.

- `step` devolve o mesmo objeto quando o evento não se aplica, e no máximo um registro por transição.
- `Config.blocked` impede o início; no Smart Cube, vale enquanto o cubo estiver desconectado ou o scramble não estiver conferido. A fonte que não foi escolhida é ignorada.
- No Smart Cube, a parada leva a `checking`: `useAttempt` pede um FACELETS e `cube/judge.ts` transforma o estado final em penalidade. Sem conferência confiável, a tentativa fica `flagged` e a pessoa decide.
- `useAttempt` vive no `Shell`, então a tentativa sobrevive à troca de página. Scramble, sessão e método são capturados no início.
- Inspeção: opcional (`Settings.inspOn`, regra em `inspects`, `mode.ts`). Ajustes do timer: leia `useApp().eff` e grave com `patchTimer` (globais ou por sessão, `lib/scope.ts`). O que some na solve: `timer/hide.ts`. Sons: `useFeedback`.
- `useTimerInput` só existe com a página do Timer aberta. A barra de espaço é sempre do timer, mesmo com um botão focado; com um `<dialog>` aberto, o teclado é ignorado.

## 3. Smart Cube GAN e movimentos

`connectCube` (`services/gan/cube.ts`) → `useSmartCube` → `CubeTracker` → `CubeUpdate` → `room.forward` e `useAttempt.onCube` → `useTraining`

- MAC: primeiro pelos anúncios (biblioteca), depois pelo System ID conferido (`mac.ts`). `connectCube` acrescenta o serviço 0x180A ao `requestDevice` da biblioteca e devolve o mesmo aparelho nas novas tentativas, sem abrir o seletor de novo.
- A conexão assina `events$` e só então pede HARDWARE, BATTERY e FACELETS. Eventos tratados: FACELETS, MOVE, HARDWARE, BATTERY e DISCONNECT.
- `CubeTracker` usa `(serial - last) & 255`: 0 é duplicado, ≥ 128 é antigo, > 1 indica movimentos perdidos. A perda dispara pedido de FACELETS, limitado a um a cada 500 ms.
- O estado é otimista: após uma perda, os movimentos seguem aplicados até um FACELETS corrigir.
- A biblioteca também recupera movimentos perdidos. Nos recuperados, `localTimestamp` é nulo, e nas Gen3 e Gen4 `cubeTimestamp` também.
- `TrainingMachine`: `idle → scrambling → ready → solving → solved`. O tempo começa no primeiro movimento após `ready` e exige ao menos 3 movimentos.

## 4. Estado lógico, orientação e 3D

- **Estado lógico** (`cube/facelets.ts`): string de 54 caracteres. As permutações são calculadas da geometria (`STICKERS`), a mesma usada pelo 3D; mudar uma afeta a outra. Aceita só giros de faces externas.
- **Orientação física**: `GYRO` vira o evento `gyro`, que `useSmartCube` manda direto para `cube/gyro.ts` (fora do React, sem passar pelo tracker nem pelo multiplayer). `CubeView` com `gyro` gira o grupo. Os centros continuam fixos no modelo lógico. Validação em hardware com giroscópio pendente.
- **3D** (`cube/CubeView.tsx`): 27 cubos com `MeshBasicMaterial`. Se o novo `facelets` for um giro de face do anterior (`moveBetween`/`turnOf` em `facelets.ts`), a camada gira com as cores antigas (110 ms; 170 ms no meia-volta) e só então recolore; um estado novo no meio conclui a animação; com "reduzir movimento" do sistema, só recolore. Cores das faces vêm de `cube/colors.ts` (Ajustes). Arrastar e rolar movem a câmera, não o cubo. Só redesenha quando algo muda. Só recebe `facelets`, `height` e `zoom`: mantenha-o sem conhecer Bluetooth ou rede.

## 5. GAN Smart Timer

`connectTimer` (`services/gan/timer.ts`) → `reduceTimer` (`timerState.ts`, função pura) → `useSmartTimer` → `useAttempt.onGan` → núcleo → `addSolve`

- Fases: `disconnected | idle | hands_on | hands_off | get_set | running | stopped`.
- `connectTimer` troca o `error` do Subject da biblioteca: um pacote com CRC inválido encerraria a escuta para sempre. `tests/ganTimer.test.ts` prova isso com a biblioteca real; rode-o ao atualizar `gan-web-bluetooth`.
- `status` é a conexão física, e `reading`, a leitura de eventos. Com a leitura parada, o método Smart Timer fica bloqueado (`block` = `timer`).
- O tempo oficial é `recordedTime.asTimestamp` do dispositivo. O cronômetro na tela durante `running` é só visual.
- `save` é emitido apenas ao receber `stopped`, e não se repete para o mesmo tempo já em `stopped`. `addSolve` é a segunda proteção contra duplicados.
- Mede no método Smart Timer e no Smart Cube com a fonte Smart Timer; no Teclado, é ignorado.

## 6. Multiplayer

`server/index.js` trata os eventos, `server/rooms.js` guarda salas e regras em memória, e `useRoom` é o cliente.

| Cliente → servidor | Servidor → cliente |
|---|---|
| `rooms:list`, `room:create`, `room:join`, `room:leave`, `scramble:set`, `result:submit`, `latency:ping` (com ack) | `room:update` (snapshot completo) |
| `chat:send`, `cube:share`, `cube:state`, `cube:move` (sem ack) | `result:new`, `chat:new`, `cube:state`, `cube:move`, `cube:stop` |

- O host define o scramble, o que abre a rodada. Há um resultado por pessoa, só para a rodada em andamento, e espectador não envia. Durante a rodada, o Timer usa o scramble da sala (`lib/battle.ts`). Se o host sai, o membro mais antigo assume; sala vazia é apagada.
- O cliente usa só o transporte `websocket`, com 5 tentativas de reconexão. Latência: ping a cada 3 s.
- O servidor valida facelets e movimentos por regex, limita o tamanho dos textos e as mensagens por conexão (`bucket`/`LIMITS` em `server/index.js`: o excesso é descartado, e quem espera ack recebe erro). Salas: até `MAX_ROOMS`; pessoas por sala: até `MAX_MEMBERS` ("Sala cheia").

## 7. Testes e validação

| Arquivo | Cobre |
|---|---|
| `tests/core.test.ts` | motor de facelets, Ao5, scrambles reais das 17 modalidades, tempo digitado |
| `tests/training.test.ts` | `CubeTracker`, `ScrambleTracker`, `TrainingMachine`, `reduceTimer`, `isDuplicate` |
| `tests/server.test.mjs` | `/health`, fluxo de sala, mensagens malformadas e rodadas, com servidor e clientes reais |
| `tests/persistence.test.ts` | gravação concorrente entre abas, migração, dados ilegíveis, falha de cota |
| `tests/ganTimer.test.ts` | biblioteca GAN real sobre Web Bluetooth simulado, pacotes inválidos |
| `tests/moveTimes.test.ts` | tempo do solve com horários ausentes ou inválidos |
| `tests/timerCore.test.ts` | núcleo do timer: fontes, bloqueio do Smart Cube, penalidade, conferência, sequência aleatória |
| `tests/judge.test.ts` | estado final do cubo → penalidade, estados impossíveis |
| `tests/insights.test.ts` | estatísticas: agrupamento por dia/semana (dia local, semana começa na segunda), média móvel, histograma, sequência de dias, meta |
| `tests/appearance.test.ts`, `tests/keymap.test.ts` | cores do cubo e destaque; atalhos configuráveis (conflito e teclas reservadas) |
| `tests/widgets.test.ts` | ordem e visibilidade dos widgets, e quais servem em cada sessão (`fits.ts`) |
| `tests/sync.test.ts` | sincronização: junção, edições, exclusões, três aparelhos em ordem aleatória |
| `tests/battle.test.ts` | regras da rodada no cliente e classificação |
| `tests/share.test.ts` | janela da média atual e da melhor, solves descartados, textos para copiar |
| `tests/events.test.ts` | lista de modalidades, relay, Multi-Blind com N cubos, treino de casos (estado sorteado e scramble real), desenho por parte |
| `tests/results.test.ts` | resultado do FMC (movimentos, Mo3, leitura e conferência da solução) e do Multi-Blind (pontos, DNF, ordem) |
| `tests/ganCube.test.ts` | conexão do cubo com a biblioteca real e cubo Gen2 simulado: MAC pelo System ID, leitura errada descartada, caminho por anúncios intacto, mensagens de erro |

| `tests/scope.test.ts` | ajustes por sessão, o que esconder na solve, inspeção, precisão do tempo correndo |
| `tests/backup.test.ts` | backup, importação do csTimer e do CubeDesk, arquivos malformados, repetição sem duplicar |
| `tests/history.test.ts` | filtro, tags, recordes, exportação em texto e CSV, scramble fixo |

Referência em 2026-12-22: 234 testes passando e typecheck limpo.

**Sem teste automatizado:** hooks (inclusive `useAttempt` e `useRoom`), views, `CubeView`, `AppStore` (a persistência tem), conexão Bluetooth. O typecheck não cobre `server/`.

### Antes de declarar concluído

1. Rode `npm run typecheck` e `npm test`. Rode também `npm run build` se mexeu em dependências, configuração do Vite, imports ou workers.
2. Lógica pura nova ou corrigida ganha teste. Em correção de bug, o teste deve falhar antes da correção.
3. Faça a verificação que os testes não alcançam:
   - UI, timer ou 3D: exercite no navegador com `npm run dev:all`.
   - Multiplayer: dois clientes, incluindo entrada tardia e saída do host se o fluxo for afetado.
   - Bluetooth, GAN Timer ou hooks de dispositivo: exige hardware real. Sem ele, escreva "validação em hardware pendente" e diga o que testar.
4. Reveja os fluxos vizinhos listados na regra 1.
5. No relato, separe o que foi executado (com resultado), o que não foi e o que é hipótese. Falha ou etapa pulada impede dizer "concluído" sem ressalva.

## Lacunas

### Não implementado
- 3D próprio (`CubeView`, Smart Cube) só para o 3x3. Os outros quebra-cabeças têm só a prévia do cubing.js (`ScrambleDraw`, 2D ou 3D por `Settings.draw3d`), sem estado ao vivo.
- Contas, autenticação e banco: solves ficam no navegador, e salas somem ao reiniciar o servidor.
- Vencedor e limite de rodadas: o `mode` da sala é só rótulo.
- Reentrada automática na sala após queda de conexão: o usuário só recebe um aviso com o código. A identidade é o `socket.id`, então quem volta entra como novo membro.
- Battles no FMC e no Multi-Blind: a rodada envia só o tempo, não movimentos nem pontos.
- O Clock sai da WCA após o Mundial de 2027 (o FTO já está em `EVENTS`, oficial a partir de 02/01/2027).
- Interface só em português.
- Timers por cabo P2 (Speed Stacks, QiYi): planejado pelo usuário, sem código.

### Não comprovado
- MAC do cubo: `connectCube` deixa a biblioteca tentar `watchAdvertisements()` (atrás de flag no Chrome/Edge) e, sem ele, lê o System ID (0x180A/0x2A23) e confere cada leitura (`mac.ts`). No GAN356 i Carry S real o System ID não veio (PC e Android, 2026-12-20): ele exige a flag. Decisão do usuário: manter a flag e mostrar `FlagHelp` (endereço para copiar) quando `CubeMacError.needsFlag`. Não acrescente entrada manual de MAC, tentativa às cegas nem app nativo sem novo pedido.
- Hardware: o README registra teste só do GAN356 i Carry S (conexão, bateria, movimentos) e do GAN Smart Timer (conexão). Em 2026-12-20 o usuário confirmou solves com o cubo e o timer juntos, sem erro de contabilização. Não há registro para "Marcar como resolvido", perda real de movimentos, desconexão durante o solve nem cubo sozinho. O roteiro está em `docs/validacao-fisica.md`.
- GAN356 i4: fora da lista da biblioteca 3.0.2, mas testado em hardware (conexão e giroscópio, 2026-12-21). GAN Halo Smart Timer testado em hardware (2026-12-21). GAN16 ui Max segue sem teste.
- Implantação em produção: site na Vercel (https://resenha-timer.vercel.app); servidor previsto no Render (`render.yaml`, `VITE_SERVER_URL`), ainda não criado.

### Corrigidos só na simulação (2026-12-21), validação em hardware pendente
- Pacote com o tempo final do GAN Timer corrompido: `connectTimer` segura o estado seguinte, lê `getRecordedTimes()` e emite `stopped` se o tempo bater com a duração do navegador (`recoveredTimeFits`). Não se sabe se o mostrador do aparelho já traz o tempo novo nesse instante.
- Primeiro ou último giro sem horário (fonte Cubo): o núcleo usa o tempo do navegador e sinaliza a tentativa (`flag: 'time'`, `Core.approx`); a pessoa confirma ou descarta.

### Vistos na leitura, não reproduzidos
- Servidor aceita qualquer origem se `ALLOWED_ORIGINS` estiver vazia (desenvolvimento). Desde 2026-12-21 tem limite de mensagens por conexão (`LIMITS`), de salas (`MAX_ROOMS`) e de pessoas por sala (`MAX_MEMBERS`), e códigos de 6 caracteres com `crypto.randomInt`. O limite é por conexão, não por IP: muitas conexões ainda passam.

Ao resolver ou desmentir uma lacuna, atualize esta lista na mesma tarefa.
