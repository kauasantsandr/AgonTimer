# Changelog

Todas as mudanças relevantes do CUBING ficam registradas aqui. O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto usa [Semantic Versioning](https://semver.org/lang/pt-BR/). A política está em `docs/versionamento.md`.

Novas versões entram no topo. Não reescreva entradas de versões já publicadas.

## [Não lançado]

### Added
- Deploy do multiplayer: `render.yaml` para o servidor no Render e `VITE_SERVER_URL` para o site apontar para ele. O endereço antigo salvo (`http://<site>:3001`) é trocado automaticamente.
- `ALLOWED_ORIGINS` no servidor: só os sites da lista conectam, também por WebSocket.

## [1.0.0-beta.1] - 2026-12-20

Primeira versão numerada, que abre a geração 1.0 do CUBING. Ela registra o que o projeto já tinha ao adotar o versionamento.

### Added
- Versionamento: versão única no `package.json`, mostrada em "Perfil e ajustes" (`CUBING v1.0.0-beta.1`), este CHANGELOG e a política em `docs/versionamento.md`.
- Timer com núcleo único (máquina de estados) para teclado/toque, GAN Smart Timer e Smart Cube. Cada sessão escolhe o método: Cronômetro, Digitar tempo ou Cubo Smart (3x3), que tem sua própria fonte do tempo (Teclado ou Timer Smart).
- Cubo Smart: o cubo só libera o início com o scramble conferido, registra os giros do solve e define a penalidade pelo estado final (resolvido, +2 a uma rotação de face, DNF além disso). Quando não dá para conferir, a pessoa decide.
- Scrambles random-state oficiais via cubing.js para as 17 modalidades da WCA.
- Sessões por modalidade, histórico, +2/DNF, exclusão com desfazer, bloqueio de solves duplicados e estatísticas (Ao5/12/50/100).
- GAN Smart Cube via Web Bluetooth: estado por facelets, bateria, sequência de movimentos com detecção de duplicados, fora de ordem e perdidos (com ressincronização), scramble guiado por estado e visualização 3D.
- GAN Smart Timer via Web Bluetooth, com tempo oficial lido do aparelho.
- Online Battle: servidor Node + Socket.IO com salas, scramble definido pelo host, resultados por rodada, chat e cubo compartilhado.
- Painel da sessão e widgets reordenáveis na lateral do Timer.
- Ajustes salvos no navegador (tema, nome nas salas, tempo segurando, servidor).
- Smart Cube sem recurso experimental: quando o navegador não lê os anúncios Bluetooth (`watchAdvertisements()`, atrás de flag no Chrome e no Edge), o app obtém o MAC do System ID que o próprio cubo informa e confere a chave com um estado de cubo válido antes de aceitar a conexão. O caminho anterior, pelos anúncios, continua sendo tentado primeiro.
- Smart Cube: quando o navegador está sem a flag necessária, o app mostra como ativá-la, com o endereço (`chrome://`, `edge://` ou `opera://flags/#enable-experimental-web-platform-features`) e um botão para copiar.

### Changed
- Smart Cube: falhas para obter o MAC agora têm mensagem em português.

### Known Issues
- O Smart Cube precisa da flag `enable-experimental-web-platform-features` no Chrome/Edge. O GAN356 i Carry S não informa o MAC pelo System ID (testado no PC e no Android), então o caminho sem flag não vale para ele.
- Web Bluetooth não existe no Firefox, no Safari nem em navegadores do iOS.
- Testado em hardware apenas o GAN356 i Carry S e o GAN Smart Timer. No celular, só a conexão do cubo sem a flag foi tentada (no Android, e falhou como esperado); com a flag no celular e o GAN Smart Timer no celular, sem teste.
- Se o pacote com o tempo final do GAN Smart Timer chegar corrompido, o solve não é gravado; o app só avisa.
- Se o primeiro ou o último movimento do cubo vier sem horário, o solve é detectado sem tempo e não é gravado.
- Não implementado: orientação por giroscópio, animação dos giros no 3D, prévia 3D de 4x4+, contas e banco de dados, resultado próprio de Fewest Moves e Multi-Blind, reentrada automática na sala após queda.
- O servidor multiplayer não limita taxa nem número de membros e aceita qualquer origem.

[Não lançado]: https://github.com/kauasantsandr/Resenha-Timer/compare/v1.0.0-beta.1...HEAD
[1.0.0-beta.1]: https://github.com/kauasantsandr/Resenha-Timer/releases/tag/v1.0.0-beta.1
