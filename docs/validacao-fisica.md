# Validação com o GAN356 i Carry S e o GAN Smart Timer

**Situação:** em 2026-12-20, o usuário fez solves com o cubo e o timer juntos (etapa 5) e não houve problema de contabilização. Esse teste foi feito antes do método Smart Cube, quando o cubo só anexava os giros ao tempo do timer; as etapas 8 a 10 cobrem o método novo e ainda não foram feitas. As outras etapas também não foram relatadas. Os testes automáticos usam dispositivos simulados e não substituem este roteiro.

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

## 2b. Smart Cube sem flag (computador e celular)
O app obtém o MAC do cubo pelo System ID quando o navegador não lê os anúncios. Use um perfil do Chrome **sem** a flag `enable-experimental-web-platform-features` (confira em `chrome://flags` que está em "Default"): no computador em http://localhost:5173 e no Android por HTTPS.
1. Conecte o cubo. Esperado: conecta em poucos segundos, com bateria e 3D igual ao cubo na mão.
2. Gire as faces. O 3D deve acompanhar, sem giros estranhos.
3. Se falhar, anote a mensagem inteira, com o System ID que ela mostra, e o modelo do cubo.
4. Repita com a flag ligada. Esperado: continua conectando como antes.

## 3. Scramble guiado
1. Siga o scramble. Cada movimento feito fica apagado.
2. Erre um de propósito. Esperado: "Movimento incorreto. Desfaça: …".
3. Termine. Esperado: "Scramble pronto: comece a girar".

## 4. Solve completo só com o cubo
1. Resolva. O tempo corre a partir do primeiro giro e para no último.
2. O app pergunta se deve salvar (ou salva direto, conforme Ajustes). Esperado: um registro, com os movimentos nos detalhes.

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

## 8. Smart Cube com Cronômetro
1. Escolha o método Smart Cube e a fonte Cronômetro.
2. Antes de terminar o scramble, aperte espaço. Esperado: não inicia e a tela diz o motivo.
3. Termine o scramble, gire uma face de propósito e aperte espaço. Esperado: não inicia e pede para desfazer o giro.
4. Desfaça o giro e faça um solve normal, parando pelo teclado. Esperado: um registro sem penalidade, com os giros nos detalhes.
5. Faça um solve e pare deixando uma face girada 90°. Esperado: +2. Repita deixando uma face a 180°. Esperado: +2. Repita deixando duas faces giradas. Esperado: DNF.

## 9. Smart Cube com Smart Timer
1. Mude a fonte para Smart Timer, com o GAN Timer conectado.
2. Tente iniciar pelo timer sem fazer o scramble. Esperado: nada é gravado e a tela avisa.
3. Faça o scramble e 5 solves rápidos, girando o cubo logo ao soltar o timer. Esperado: 5 registros com o tempo do visor e sem penalidade.

## 10. Escolhas e desconexões
1. Desligue o GAN Timer com a fonte em Smart Timer. Esperado: a escolha continua e a tela pede para reconectar.
2. Desligue o cubo no meio de um solve e pare o timer. Esperado: o app pede para escolher a penalidade, ou descartar.
3. Crie outra sessão. Esperado: ela começa no Cronômetro, e a primeira continua em Smart Cube.

## 11. Timer com cabo (P2)
1. Ligue o timer na entrada de microfone, escolha o método Timer com cabo (P2) e conecte. Esperado: em Dispositivos, "recebendo". Se aparecer "sem sinal", troque a entrada de áudio.
2. Faça 10 solves. Esperado: 10 registros iguais ao visor, uma vez cada.
3. Conecte com um tempo antigo no visor. Esperado: nada gravado.
4. Zere logo depois de parar. Esperado: o tempo gravado, ou um aviso de que não chegou.
5. Tire o cabo no meio de uma solve. Esperado: aviso, nada gravado, e o início bloqueado até o sinal voltar.
6. Anote o modelo do timer, o aparelho e o adaptador usados.

## 12. QiYi Smart Timer
1. Conecte por Buscar Smart Timer. Esperado: "QiYi Smart Timer" no seletor e na tela, sem pedir endereço nem opção experimental. Anote o nome Bluetooth completo.
2. Faça 10 solves. Esperado: 10 registros iguais ao visor, uma vez cada.
3. Faça uma solve com o app desconectado e conecte depois. Esperado: ela não é gravada.
4. Use a inspeção do próprio timer. Esperado: o tempo gravado não inclui a inspeção.
5. Desligue o timer no meio de uma solve. Esperado: aviso, e nada gravado.

## 13. Timer da MoYu com cabo
Repita o roteiro do timer com cabo. Observe também se o tempo para na hora certa no app: esse timer não informa que parou, só repete o tempo.

## 14. Giroscópio na reconstrução
Precisa de um cubo com giroscópio (GAN356 i4, por exemplo).
1. Conecte, segure com o branco em cima e o verde na frente e clique em Calibrar giroscópio.
2. Faça uma solve com rotações que você lembre (um `y` no F2L, um `x` na PLL). Abra o detalhe. Esperado: "Rotações medidas pelo giroscópio do cubo", e o replay vira no mesmo instante em que você virou.
3. Confira os nomes: um `R U R'` feito depois de um `y` deve aparecer como `R U R'`, não como `B U B'`.
4. Crie o GIF. Esperado: as mesmas rotações, sem saltos.
5. Recarregue a página, exporte um backup e restaure em outro navegador. Esperado: o replay continua igual.
6. Faça uma solve longa (mais de 2 minutos). Observe se a orientação escorrega aos poucos: o giroscópio pode acumular erro no eixo vertical.
7. Num cubo sem giroscópio, ligue a Previsão experimental de rotação e anote em que partes ela erra.

## 15. TPS e ETPS
Faça uma solve com R2 e U2. Esperado: cada um conta um giro no contador ao vivo, no widget, no detalhe e no GIF, com o mesmo total.
