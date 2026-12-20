# CUBING

React + TypeScript + Vite. Servidor multiplayer em Node + Socket.IO.

## Rodar
```
npm install
npm run dev:all     # cliente em http://localhost:5173 e servidor em http://localhost:3001
npm test            # motor do cubo, médias, scrambles cubing.js, servidor Socket.IO
```
Web Bluetooth exige Chrome/Edge em localhost ou HTTPS.

## Estrutura
- `src/lib` formatação e estatísticas (Ao5/12/50/100, WCA) · `src/hooks/useTimer` máquina de estados com `performance.now()`/`event.timeStamp` + rAF (sem setInterval)
- `src/services/scrambles.ts` scrambles random-state oficiais via cubing.js (as 17 modalidades oficiais da WCA em `EVENTS`; Smart Cube só em 3x3 e 3x3 OH)
- `src/cube` estado padronizado (54 facelets Kociemba), motor de movimentos e `CubeView` 3D (só recebe `facelets`)
- `src/services/gan` Bluetooth (gan-web-bluetooth) → eventos normalizados · `src/hooks/useSmartCube|useSmartTimer`
- `src/services/multiplayer.ts` + `src/hooks/useRoom.ts` cliente · `server/` salas, scramble, resultados, chat, relé de cubo

## Compatibilidade GAN (conforme README do gan-web-bluetooth 3.0.2)
| Dispositivo | Situação |
|---|---|
| GAN356 i Carry S | testado em hardware (conexão, bateria, movimentos) |
| GAN356 i Carry, i 3 (Gen2), i Carry 2 (Gen3) | listados pela biblioteca; não testados em hardware |
| GAN356 i4 | NÃO listado; o seletor (prefixo "GAN") o mostra, mas a conexão pode falhar. Requer teste e possível adaptador próprio |
| GAN16 ui Max | NÃO listado; mesmo caso |
| GAN Smart Timer | testado em hardware (conexão) |
| GAN Halo Smart Timer | listado pela biblioteca; não testado em hardware |

## Treino com Smart Cube
- `cube/tracker.ts`: reconstrói o estado por MOVEs numerados (serial 0-255 circular); descarta duplicados e fora de ordem, detecta movimentos perdidos (pede FACELETS), corrige divergência no mesmo serial. Botões em Smart Devices: Sincronizar e Marcar como resolvido (REQUEST_RESET).
- `cube/scrambleTracker.ts`: acompanha o scramble por estado (R2 vale R R ou R' R'), mostra movimento incorreto e como desfazer, valida o estado final.
- `cube/training.ts`: idle → scrambling → ready → solving → solved. Solve só é detectado após scramble validado e com mínimo de movimentos.
- GAN Timer é a medição oficial (ms do dispositivo, salvos uma vez por resolução); movimentos do cubo são anexados ao solve. Sem GAN Timer, o solve detectado pelo cubo pode ser salvo manualmente ou automaticamente (Perfil).
- Cada solve guarda tempo, scramble, data/hora, origem (`src`) e movimentos (`mv`). Duplicados são bloqueados em `lib/dedupe.ts`.

## Pendências conhecidas
Orientação por giroscópio (não usada; o estado por facelets independe da orientação), animação dos movimentos no 3D, prévia 3D de 4x4+, auth/banco, resultado próprio de Fewest Moves (nº de movimentos) e Multi-Blind (pontos e vários scrambles): hoje ambos só registram tempo. Timers por cabo P2 (Speed Stacks, QiYi etc.).

## Timer e Smart Cube
- O cronômetro manual funciona mesmo sem dispositivos conectados (barra de espaço ou botões Iniciar/Parar).
- Os scrambles são gerados em todas as modalidades, com ou sem dispositivos. O treino guiado exige Smart Cube conectado e modalidade com cubo 3x3 (3x3 ou 3x3 OH); vale também nas Battles.
- Battles: durante uma rodada, o Timer usa o scramble da sala, e só o solve feito com ele pode ser enviado.
- Entrada manual de tempo: cronômetro (teclado, toque ou botão) ou digitação (`1234` = 12.34), para quem usa um timer sem conexão.
- Com o GAN Smart Timer conectado, o cronômetro manual fica desabilitado e os tempos reais recebidos do dispositivo são registrados na sessão.
- O backend expõe `GET /health` para verificar se a porta 3001 está ativa.
