# AgonTimer

React + TypeScript + Vite. Servidor multiplayer em Node + Socket.IO.

Versão atual: definida no `package.json` (1.0.0-beta.1). Histórico em `CHANGELOG.md`; política de versões e lançamento em `docs/versionamento.md`.

## Rodar
```
npm install
npm run dev:all     # cliente em http://localhost:5173 e servidor em http://localhost:3001
npm test            # motor do cubo, médias, scrambles cubing.js, servidor Socket.IO
```
Web Bluetooth exige Chrome/Edge em localhost ou HTTPS.

### Bluetooth por plataforma
- **GAN Smart Timer**: usa só a API estável (escolher o aparelho e conectar). Não depende de flag.
- **GAN Smart Cube**: os dados vêm cifrados com uma chave derivada do MAC do cubo. A biblioteca o lê dos anúncios Bluetooth por `watchAdvertisements()`, desativado por padrão no Chrome e no Edge (flag experimental). Quando esse caminho não está disponível, o app lê o System ID que o próprio cubo informa (serviço padrão Device Information, API estável) e só aceita o MAC obtido dele se o cubo responder com um estado válido (`src/services/gan/mac.ts`). No GAN356 i Carry S real (2026-12-20, PC e Android) o System ID não veio: **para esse cubo, a flag é necessária**. Quando falta, o app mostra o passo a passo com o endereço da flag para copiar (`chrome://`, `edge://` ou `opera://`; sites não podem abrir esses endereços por link). Ninguém digita MAC, e nenhum MAC é inventado ou testado às cegas.
- Firefox, Safari e todos os navegadores do iOS não têm Web Bluetooth.
- Celular: nenhuma conexão foi testada em hardware.

### Testar no celular (HTTPS na rede local)
1. `bash scripts/dev-cert.sh <IP desta máquina>` cria em `.cert/` (fora do Git) uma CA local, restrita a esse IP e a localhost, e o certificado do servidor. Refaça se o IP mudar.
2. No Android, instale `.cert/cubing-dev-ca.crt` em Configurações → Segurança → Criptografia e credenciais → Instalar certificado → Certificado de CA.
3. `npm run dev:all:https` e abra `https://<IP>:5173` no Chrome do celular, na mesma rede Wi-Fi.
4. Online Battle nesse modo: em Ajustes, Perfil e salas, use como servidor o próprio endereço `https://<IP>:5173` (o Vite repassa `/socket.io` ao servidor da porta 3001).
Depois dos testes, remova a CA do celular (Credenciais do usuário).

## Estrutura
- `src/App.tsx` conexões, tentativa em andamento e navegação (Timer, Online Battle, Dispositivos; Ajustes é uma janela)
- `src/timer` núcleo da cronometragem (máquina de estados), entrada por teclado/toque e mostrador · `src/hooks/useAttempt` liga teclado, GAN Timer e Smart Cube ao núcleo. Decisões e conflitos: `docs/timer.md`
- `src/panels` painel da sessão e detalhes do solve · `src/widgets` bandeja de widgets embaixo do timer (para criar um, acrescente-o a `WIDGETS` em `registry.tsx`)
- `src/lib` formatação, estatísticas (Ao5/12/50/100, WCA), digitação de tempos e regras da Battle
- `src/services/scrambles.ts` scrambles random-state oficiais via cubing.js (as 17 modalidades da WCA e o FTO, modalidades não oficiais e treino de casos do 3x3 em `EVENTS`; Smart Cube só nas de cubo 3x3) · `src/lib/result.ts` resultado por modalidade: tempo, movimentos (FMC) ou pontos (Multi-Blind)
- `src/cube` estado padronizado (54 facelets Kociemba), motor de movimentos e `CubeView` 3D (só recebe `facelets`)
- `src/services/gan` Bluetooth (gan-web-bluetooth) → eventos normalizados · `src/hooks/useSmartCube|useSmartTimer`
- `src/services/multiplayer.ts` + `src/hooks/useRoom.ts` cliente · `server/` salas, scramble, resultados, chat, relé de cubo

## Compatibilidade GAN (conforme README do gan-web-bluetooth 3.0.2)
| Dispositivo | Situação |
|---|---|
| GAN356 i Carry S | testado em hardware (conexão, bateria, movimentos) |
| GAN356 i Carry, i 3 (Gen2), i Carry 2 (Gen3) | listados pela biblioteca; não testados em hardware |
| GAN356 i4 | testado em hardware em 2026-12-21 (conexão, giroscópio; não listado pela biblioteca 3.0.2, mas funciona) |
| GAN16 ui Max | NÃO listado; mesmo caso |
| GAN Smart Timer | testado em hardware (conexão; solves gravados corretamente junto com o i Carry S) |
| GAN Halo Smart Timer | testado em hardware em 2026-12-21 |

## Treino com Smart Cube
- `cube/tracker.ts`: reconstrói o estado por MOVEs numerados (serial 0-255 circular); descarta duplicados e fora de ordem, detecta movimentos perdidos (pede FACELETS), corrige divergência no mesmo serial. Botões em Dispositivos: Sincronizar e Marcar como resolvido (REQUEST_RESET).
- `cube/scrambleTracker.ts`: acompanha o scramble por estado (R2 vale R R ou R' R'), mostra movimento incorreto e como desfazer, valida o estado final.
- `cube/training.ts`: idle → scrambling → ready → solving → solved. Solve só é detectado após scramble validado e com mínimo de movimentos.
- No método Smart Cube, o cubo libera o início (só com o scramble conferido), registra os giros do solve e define a penalidade pelo estado final. Quem mede é a fonte do tempo escolhida: teclado ou GAN Smart Timer.
- Cada solve guarda tempo, scramble, data/hora, origem (`src`) e movimentos (`mv`). Duplicados são bloqueados em `lib/dedupe.ts`.

## Pendências conhecidas
Orientação por giroscópio (não usada; o estado por facelets independe da orientação), auth/banco. O 3D próprio (Smart Cube) é só do 3x3; os outros quebra-cabeças usam a prévia 2D/3D do cubing.js. Timers por cabo P2 (Speed Stacks, QiYi etc.).

## Timer
- Espaço (ou toque): segure e solte para iniciar; qualquer tecla para. Esc cancela. `N`/`B` trocam o scramble, `P`/`D` marcam +2/DNF e `Delete` exclui o último solve (com desfazer).
- Cada sessão escolhe o método: Smart Cube (3x3, 3x3 OH, 3x3 Blind e treino de casos), que tem a sua própria fonte do tempo (Teclado, Smart Timer ou Cubo; no Blind o Cubo não mede, porque a memorização conta), Digitar tempo (`1234` = 12.34), Smart Timer ou Teclado (teclado/toque). Timer com cabo (P2) aparece, desativado, para uma próxima versão. No Fewest Moves e no Multi-Blind o resultado é sempre digitado.
- Smart Cube: cubo resolvido no fim vale sem penalidade; a uma rotação de face, +2; mais longe, DNF. Se o app não conseguir conferir o cubo, a pessoa decide. Detalhes em `docs/timer.md`.
- Inspeção opcional (Ajustes, Timer), desligada por padrão, com aviso por voz ou bipe aos 8 e 12 s.
- Ajustes é uma janela com seções. Cada ajuste do timer vale para todas as sessões (Global) ou só para a atual (Sessão).
- Smart Cube conectado: cubo 3D no centro do timer e, na solve, só o cubo, o tempo e o TPS (`src/timer/smart.ts`).
- Na solve, a face da cruz vai para baixo (`src/cube/hold.ts`) quando o cubo não tem giroscópio; modelos do cubo em `MODELS` (`src/lib/appearance.ts`).
- Reconstrução em GIF, gerada no próprio aparelho (`src/cube/cubeGif.ts`, `src/lib/gif.ts`).
- Visual personalizável (`src/lib/look.ts`): a imagem de fundo fica só no aparelho, no IndexedDB, fora do backup e do Drive.
- Treinar: casos de OLL e PLL conferidos pelo Smart Cube, que pode estar em qualquer estado (`src/cube/drill.ts`). Nessa página, os giros não contam como solve.
- Médias exibidas (Mo3 a Ao10000, ou outro tamanho): Escolher médias, no painel da sessão, ou Ajustes, Timer.
- Durante a solve, some só o que estiver marcado em Ajustes, Durante a solve. Por padrão, o widget Solve ao vivo (giros e TPS) fica na tela.
- "Fixar scramble" repete o scramble atual, ou um colado, até você soltar.

## Dados
- Tudo fica no navegador. Em Ajustes, Dados: baixe um backup e importe arquivos do AgonTimer, do csTimer ou do CubeDesk. Importar só acrescenta. Com o Google configurado (ver Deploy), o backup também pode ir para o Drive da pessoa, e as sessões podem sincronizar sozinhas entre aparelhos com a mesma conta. O acesso do Google vale 1 hora: é renovado ao abrir o site, e com a página aberta por mais tempo o menu mostra "Entrar no Drive".
- No painel da sessão: filtro por texto, penalidade, tag e data, e exportação em texto ou CSV.

## Aplicativo e uso sem internet
O build gera um service worker (`scripts/sw.js` → `dist/sw.js`) com todos os arquivos do site. Em `npm run dev` ele não existe: teste com `npm run build` e `npx vite preview`. Uma versão nova entra quando todas as abas da antiga forem fechadas.

## Outras regras
- Trocar de página não interrompe o solve nem derruba as conexões.
- Trocar a modalidade leva à sessão dela; sessões nunca misturam modalidades novas com solves antigos. Excluir uma sessão pede confirmação e pode ser desfeito logo em seguida.
- Battles: durante uma rodada, o Timer usa o scramble da sala, e só o solve feito com ele pode ser enviado.
- O backend expõe `GET /health` para verificar se a porta 3001 está ativa.

Roteiro de validação com os aparelhos: `docs/validacao-fisica.md`.

## Deploy
O Online Battle está fora do layout por enquanto (`BATTLES` em `src/lib/features.ts`); os passos 1 a 3 só valem quando ele voltar.

O site (estático) fica na Vercel; o servidor multiplayer precisa de um serviço que mantenha um processo Node rodando, com HTTPS.
1. **Servidor no Render:** New → Blueprint → este repositório (usa `render.yaml`: plano grátis, `node server/index.js`, `/health`). Anote o endereço `https://….onrender.com`. No plano grátis ele dorme após ~15 min sem uso, e a primeira conexão depois disso demora para acordar.
2. **`ALLOWED_ORIGINS`** (no Render): sites autorizados, separados por vírgula. O `render.yaml` já traz `https://resenha-timer.vercel.app`. Sem a variável, o servidor aceita qualquer origem (desenvolvimento).
3. **Vercel:** Settings → Environment Variables → `VITE_SERVER_URL` = endereço do Render, e faça um novo deploy. Quem já tinha o padrão antigo salvo (`http://<site>:3001`) passa para o novo automaticamente; um endereço digitado à mão fica.
4. **Backup e sincronização no Google Drive (opcional):** no Google Cloud, crie um projeto, ative a *Google Drive API*, configure a tela de consentimento com a permissão `drive.file` e crie um *ID do cliente OAuth* do tipo *Aplicativo da Web*, com `https://resenha-timer.vercel.app` e `http://localhost:5173` nas origens JavaScript autorizadas, e os mesmos endereços, também sem `/` no fim, nos URIs de redirecionamento autorizados (usados para renovar o acesso ao abrir). Na Vercel, `VITE_GOOGLE_CLIENT_ID` = esse ID, e faça um novo deploy. O ID é público; não use a chave secreta. Sem a variável, a opção não aparece.

As salas ficam na memória do servidor: somem quando ele reinicia ou dorme. Um servidor só, sem escalar.
