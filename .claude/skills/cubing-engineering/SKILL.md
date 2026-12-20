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

- `src/App.tsx`: `Shell` cria os hooks de dispositivo, sala, scramble e treino e troca as views por `useState` (não há roteador).
- `src/store/AppStore.tsx`: contexto React com sessões, solves e ajustes, persistido em localStorage.
- `src/cube`: lógica pura e `CubeView`. `src/hooks`: ligação com React. `src/lib`: funções puras. `src/views` e `src/components`: telas.
- `vite.config.ts` exclui `cubing` do pré-bundle e usa workers ES. As opções de `build` e o import dinâmico em `services/scrambles.ts` mantêm o worker de scrambles longe de código com DOM. Não altere nada disso sem gerar um scramble no app compilado: a falha não aparece no build nem nos testes.

## 2. Timer manual (`src/hooks/useTimer.ts`)

Estados: `idle | hold | inspect | run`.

| De | Evento | Para |
|---|---|---|
| `idle` ou `inspect` | `down` | `hold` (guarda o estado anterior) |
| `hold` vindo de `idle`, com inspeção ligada | `up` | `inspect`, sem exigir tempo mínimo |
| `hold`, nos demais casos | `up` após ≥ `hold` ms | `run` |
| `hold`, nos demais casos | `up` antes disso | estado anterior |
| `run` | `down` | `idle`, chamando `onFinish` |
| `inspect` | mais de 17 s | `idle`, gravando DNF com tempo 0 |

- Penalidade de inspeção: acima de 15 s é +2, acima de 17 s é DNF.
- Os botões usam `toggle`, que inicia direto, sem `hold` nem inspeção.
- O tempo vem de `event.timeStamp`/`performance.now()`; o rAF desenha direto no DOM e também detecta o estouro da inspeção.
- Com `Settings.entry` em `'type'`, o tempo é digitado (`lib/parseTime.ts`) e gravado com origem `manual`.
- `TimerView` liga teclado e ponteiro, e bloqueia a entrada manual quando a fase do GAN Timer não é `disconnected`.

## 3. Smart Cube GAN e movimentos

`connectCube` (`services/gan/cube.ts`) → `useSmartCube` → `CubeTracker` → `CubeUpdate` → `room.forward` e `useTraining.onCube`

- A conexão assina `events$` e só então pede HARDWARE, BATTERY e FACELETS. Eventos tratados: FACELETS, MOVE, HARDWARE, BATTERY e DISCONNECT.
- `CubeTracker` usa `(serial - last) & 255`: 0 é duplicado, ≥ 128 é antigo, > 1 indica movimentos perdidos. A perda dispara pedido de FACELETS, limitado a um a cada 500 ms.
- O estado é otimista: após uma perda, os movimentos seguem aplicados até um FACELETS corrigir.
- A biblioteca também recupera movimentos perdidos. Nos recuperados, `localTimestamp` é nulo, e nas Gen3 e Gen4 `cubeTimestamp` também.
- `TrainingMachine`: `idle → scrambling → ready → solving → solved`. O tempo começa no primeiro movimento após `ready` e exige ao menos 3 movimentos.

## 4. Estado lógico, orientação e 3D

- **Estado lógico** (`cube/facelets.ts`): string de 54 caracteres. As permutações são calculadas da geometria (`STICKERS`), a mesma usada pelo 3D; mudar uma afeta a outra. Aceita só giros de faces externas.
- **Orientação física**: não existe no app. A biblioteca emite `GYRO`, mas `connectCube` o ignora. Os centros são fixos no modelo.
- **3D** (`cube/CubeView.tsx`): 27 cubos com `MeshBasicMaterial`. Cada novo `facelets` apenas recolore os adesivos, sem animar o giro. Arrastar e rolar movem a câmera, não o cubo. Só recebe `facelets` e `height`: mantenha-o sem conhecer Bluetooth ou rede.

## 5. GAN Smart Timer

`connectTimer` (`services/gan/timer.ts`) → `reduceTimer` (`timerState.ts`, função pura) → `useSmartTimer` → `useTraining.onGanStopped` → `addSolve`

- Fases: `disconnected | idle | hands_on | hands_off | get_set | running | stopped`.
- `connectTimer` troca o `error` do Subject da biblioteca: um pacote com CRC inválido encerraria a escuta para sempre. `tests/ganTimer.test.ts` prova isso com a biblioteca real; rode-o ao atualizar `gan-web-bluetooth`.
- `status` é a conexão física, e `reading`, a leitura de eventos. Com a leitura parada, o cronômetro manual é liberado.
- O tempo oficial é `recordedTime.asTimestamp` do dispositivo. O cronômetro na tela durante `running` é só visual.
- `save` é emitido apenas ao receber `stopped`, e não se repete para o mesmo tempo já em `stopped`. `addSolve` é a segunda proteção contra duplicados.
- A inspeção do app não se aplica: o solve é gravado sem penalidade.

## 6. Multiplayer

`server/index.js` trata os eventos, `server/rooms.js` guarda salas e regras em memória, e `useRoom` é o cliente.

| Cliente → servidor | Servidor → cliente |
|---|---|
| `rooms:list`, `room:create`, `room:join`, `room:leave`, `scramble:set`, `result:submit`, `latency:ping` (com ack) | `room:update` (snapshot completo) |
| `chat:send`, `cube:share`, `cube:state`, `cube:move` (sem ack) | `result:new`, `chat:new`, `cube:state`, `cube:move`, `cube:stop` |

- O host define o scramble, o que abre a rodada. Há um resultado por pessoa, só para a rodada em andamento, e espectador não envia. Durante a rodada, o Timer usa o scramble da sala (`lib/battle.ts`). Se o host sai, o membro mais antigo assume; sala vazia é apagada.
- O cliente usa só o transporte `websocket`, com 5 tentativas de reconexão. Latência: ping a cada 3 s.
- O servidor valida facelets e movimentos por regex e limita o tamanho dos textos.

## 7. Testes e validação

| Arquivo | Cobre |
|---|---|
| `tests/core.test.ts` | motor de facelets, Ao5, scrambles reais das 17 modalidades, tempo digitado |
| `tests/training.test.ts` | `CubeTracker`, `ScrambleTracker`, `TrainingMachine`, `reduceTimer`, `isDuplicate` |
| `tests/server.test.mjs` | `/health`, fluxo de sala, mensagens malformadas e rodadas, com servidor e clientes reais |
| `tests/persistence.test.ts` | gravação concorrente entre abas, migração, dados ilegíveis, falha de cota |
| `tests/ganTimer.test.ts` | biblioteca GAN real sobre Web Bluetooth simulado, pacotes inválidos |
| `tests/moveTimes.test.ts` | tempo do solve com horários ausentes ou inválidos |
| `tests/battle.test.ts` | regras da rodada no cliente e classificação |

Referência em 2026-12-20: 65 testes passando e typecheck limpo.

**Sem teste automatizado:** hooks (inclusive `useTimer` e `useRoom`), views, `CubeView`, `AppStore` (a persistência tem), conexão Bluetooth. O typecheck não cobre `server/`.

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
- Orientação por giroscópio, animação dos giros e prévia 3D de outros puzzles (inclusive 4x4+).
- Contas, autenticação e banco: solves ficam no navegador, e salas somem ao reiniciar o servidor.
- Vencedor e limite de rodadas: o `mode` da sala é só rótulo.
- Reentrada automática na sala após queda de conexão: o usuário só recebe um aviso com o código. A identidade é o `socket.id`, então quem volta entra como novo membro.
- Resultado próprio de 333fm (nº de movimentos) e 333mbf (pontos e vários scrambles): hoje só registram tempo.
- FTO: oficial na WCA a partir de 02/01/2027. O Clock sai após o Mundial de 2027.
- Timers por cabo P2 (Speed Stacks, QiYi): planejado pelo usuário, sem código.

### Não comprovado
- Hardware: o README registra teste só do GAN356 i Carry S (conexão, bateria, movimentos) e do GAN Smart Timer (conexão). Não há registro para "Marcar como resolvido", perda real de movimentos ou gravação de tempo pelo timer físico.
- GAN356 i4 e GAN16 ui Max não constam na lista da biblioteca 3.0.2.
- Implantação em produção: não há configuração no repositório.

### Problemas reproduzidos (app com biblioteca GAN simulada, 2026-12-20)
- Se o pacote com o tempo final do GAN Timer chegar corrompido, o solve não é gravado; o app só avisa. A biblioteca tem `getRecordedTimes()`, que poderia recuperá-lo, mas isso não foi testado em hardware.
- Se o primeiro ou o último movimento vier sem horário (recuperado, Gen3/Gen4), o solve é detectado, mas sem tempo, e não é gravado.
- Se o último movimento do solve se perder, sincronizar não conclui o solve.
- Espaço logo após clicar no menu, em "+2" ou em "DNF" aciona o botão focado, não o cronômetro.
- Trocar de aba descarta o timer em andamento, e soltar o ponteiro fora da área o deixa preso em `hold`.
- Se o GAN Timer terminar de conectar com o timer manual em `run`, não há como parar o manual.
- Layout: o Histórico estoura em 375 px, e o Timer em cerca de 820 px.

### Vistos na leitura, não reproduzidos
- `connectCube` não informa um provedor de MAC. Se o navegador não obtiver o MAC por `watchAdvertisements`, a conexão falha, sem entrada manual.
- Servidor sem limite de taxa ou de membros, aceita qualquer origem, e usa códigos de sala curtos gerados com `Math.random`.

Ao resolver ou desmentir uma lacuna, atualize esta lista na mesma tarefa.
