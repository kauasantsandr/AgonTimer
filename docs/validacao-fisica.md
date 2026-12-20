# Validação com o GAN356 i Carry S e o GAN Smart Timer

**Situação:** em 2026-12-20, o usuário fez solves com o cubo e o timer juntos (etapa 5) e não houve problema de contabilização. As outras etapas ainda não foram relatadas. Os testes automáticos usam dispositivos simulados e não substituem este roteiro.

Preparação: Chrome ou Edge no computador, `npm run dev:all` e http://localhost:5173. Use uma sessão nova de 3x3. Se algo falhar, anote o passo, o que apareceu na tela e a mensagem do widget Dispositivos.

## 1. GAN Timer sozinho
1. Conecte em Dispositivos. Esperado: "Conectado".
2. Coloque as mãos: o tempo fica vermelho e depois verde. Solte: começa a correr.
3. Pare. O tempo do app deve ser igual ao do visor do aparelho.
4. Faça 5 seguidos. Esperado: 5 registros no histórico, sem repetição nem falta.
5. Retire as mãos antes do verde. Esperado: nada é gravado.

## 2. Smart Cube sozinho
1. Desconecte o timer e conecte o cubo. Esperado: bateria visível e Cubo 3D igual ao cubo na mão.
2. Gire cada face. O 3D deve acompanhar.

## 3. Scramble guiado
1. Siga o scramble. Cada movimento feito fica apagado.
2. Erre um de propósito. Esperado: "Movimento incorreto. Desfaça: …".
3. Termine. Esperado: "Scramble pronto: comece a girar".

## 4. Solve completo só com o cubo
1. Resolva. O tempo corre a partir do primeiro giro e para no último.
2. O app pergunta se deve salvar (ou salva direto, conforme Perfil e ajustes). Esperado: um registro, com os movimentos nos detalhes.

## 5. Cubo e timer juntos
1. Conecte os dois, faça o scramble e resolva usando o timer.
2. Esperado: **um** registro, com o tempo do timer e os movimentos do cubo.
3. Repita parando o timer com o cubo não resolvido. Esperado: o tempo é gravado e o app sugere +2 ou DNF.

## 6. Desconexão e reconexão
1. Desligue o cubo durante o scramble. Esperado: aviso, e o timer continua funcionando. Reconecte.
2. Desligue o GAN Timer durante um solve. Esperado: aviso, nada gravado, e o teclado volta a funcionar. Reconecte e faça mais um solve.
3. Troque de página com os dois conectados. Esperado: continuam conectados.

## 7. Consistência dos tempos
Faça 10 solves com os dois e compare cada tempo com o visor. Esperado: 10 registros iguais.
