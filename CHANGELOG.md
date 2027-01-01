# Changelog

Todas as mudanças relevantes do AgonTimer ficam registradas aqui. O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto usa [Semantic Versioning](https://semver.org/lang/pt-BR/). A política está em `docs/versionamento.md`.

Novas versões entram no topo. Não reescreva entradas de versões já publicadas.

## [Não lançado]

### Minor changes
- Atalhos de teclado só com Alt, para nenhuma tecla solta ativar algo sem querer: Alt+N e Alt+B (scramble), Alt+X (+2), Alt+D (DNF), Alt+Delete (excluir) e Alt+0 (sem penalidade). Os atalhos com Ctrl saíram.
- Smart Cube da QiYi ("QY-QYSC…") e X-Man Tornado V4 i na busca de Smart Cube, em fase experimental: ainda sem teste com um cubo real.
- Tamanho ideal da imagem de fundo informado junto do botão de escolher a imagem.

## [1.4.0] - 2026-12-30

### Major changes
- Vídeo da solve: além do GIF, a reconstrução gera um vídeo MP4, em três tamanhos, para baixar ou compartilhar.
- Relay com side events: 3x3 OH, Skewb, Megaminx, Square-1, Pyraminx e FTO entram na combinação com os cubos do 2x2 ao 7x7.
- Recordes em destaque na lista de solves: em dourado, na cor que você escolher ou em arco-íris (Ajustes, Aparência).
- Perfis de tema: crie vários visuais e troque entre eles em Ajustes, Aparência. Cada perfil tem uma configuração para o modo claro e outra para o escuro.
- Guia dos gestos na primeira visita pelo celular: escolha entre gestos, botões ou os dois e treine cada gesto. Dá para pular passos ou fechar, e rever em Ajustes, Atalhos e gestos.

### Minor changes
- Ajustes de Aparência, Layout e Cubo: a janela encosta na direita e o app aparece inteiro ao lado, em miniatura, sem nada coberto.
- Widgets também em Ajustes, Layout e tamanhos, inclusive para esconder o de Dispositivos. Os que só servem no 3x3 (Solve ao vivo, Cruz ótima e Fases do CFOP) não são mais oferecidos nas outras modalidades.
- Trocar entre claro e escuro não mistura mais as cores escolhidas num modo com as do outro, o que podia deixar texto preto em fundo preto.
- Smart Cubes antigos da MoYu, com nome Bluetooth "MHC…", aparecem na busca de Smart Cube. Eles não informam o próprio estado: conecte com o cubo resolvido.
- Cabeçalho mais fino no computador, com mais espaço entre ele e os painéis.
- A coluna Melhor do resumo usa a cor normal do texto, em vez de verde.
- Abertura mais leve: o app baixa primeiro só o necessário para o timer e um único idioma; o cubo 3D e as outras páginas vêm logo em seguida. Históricos grandes respondem mais rápido.
- No Brave, quando o Bluetooth está desligado no navegador, o app mostra como ativá-lo, com o endereço para copiar.
- Painel da sessão: o seletor de período ocupa a largura toda. Saiu o filtro do histórico e, no celular, o atalho para o resumo do Timer, que continua em Ajustes.

### Known Issues
- O vídeo da solve só foi testado no Edge do Windows; falta conferir em celular, Safari e Firefox. Onde não houver suporte, o app avisa, e o GIF continua disponível.
- Os cubos MoYu "MHC…" só foram conferidos com cubo simulado; falta testar com um real.
- Os Smart Cubes da QiYi e os MoYu "WCU_MY3…" ainda não têm suporte.
- A ajuda do Brave foi conferida com o erro simulado; falta testar no Brave do celular.

## [1.3.1] - 2026-12-26

### Major changes
- Solves por dia, semana, mês ou período no painel da sessão: a lista, a tabela e as médias passam a ser só dos solves daquele tempo, com setas para ver os anteriores.
- Giroscópio estabilizado na reconstrução e no GIF: o cubo aparece reto mesmo se foi calibrado torto, sem o tremor da mão, e um balanço rápido não vira rotação. Vale também para as solves já gravadas e pode ser desligado em Ajustes, Cubo.

### Minor changes
- GIF da solve: opção de seguir ou não o giroscópio. Sem ele, o cubo fica parado, com a cruz embaixo.
- Scrambles do 6x6 no padrão da WCA: giros de três camadas só por U, R e F. Antes apareciam também 3Dw, 3Lw e 3Bw, que são do 7x7. Vale também para o 6x6 nos relays.

### Known Issues
- A estabilização do giroscópio foi ajustada com movimento simulado; falta conferir com solves reais. Se o cubo foi calibrado virado para outro lado (outra face na frente), as rotações continuam certas, mas a cor da frente pode não ser a que você via.

## [1.3.0] - 2026-12-26

### Major changes
- Histórico em três colunas: o tempo e duas médias à sua escolha (Ajustes, Médias). Clicar numa média abre os detalhes dela, com uma barra que mostra o melhor, os contados e os descartados, desvio padrão e botão de copiar.
- Ordenação do histórico por data, tempo ou média, separada dos filtros e podendo ser usada junto com eles.
- Multi-Phase: a solve pode ser dividida em até 10 fases, para todas as sessões ou só para uma. Cada toque marca uma fase, e os tempos aparecem no timer, no histórico e no detalhe da solve.
- Inserir scramble: cole ou digite um scramble para a próxima solve. O app confere se ele existe na modalidade.
- Reconstrução e GIF com as rotações de verdade, nos cubos com giroscópio. A orientação fica gravada na solve e vai no backup.
- Exportar para o csTimer: todas as sessões, ou só uma, no mesmo formato de arquivo dele, que outros timers também leem.
- Previsão experimental de rotação, para cubos sem giroscópio (Ajustes, Cubo). Vem desligada e só muda o que aparece na reconstrução.
- Notificações: escolha quais recordes avisam (só Ao5 e Ao100, por exemplo) e, se quiser, uma animação (confetes ou fogos) e um som. As duas vêm desligadas para quem não usava os sons do timer.

### Minor changes
- Ajustes reorganizados em três grupos (Timer, Visual e App), com seções próprias para Médias, Notificações, Layout e tamanhos e Cubo. No celular, a seção é escolhida numa lista.
- Exportar a sessão em texto ou CSV saiu do histórico e foi para Ajustes, Dados.
- Nas barras de Aparência e do tamanho do scramble, clique no valor para digitá-lo.
- No celular, +2, DNF e Excluir também têm botões embaixo do tempo. Em Ajustes, Atalhos e gestos, escolha entre somente gestos, gestos e botões ou somente botões.
- No celular deitado, o menu vira uma coluna na lateral e o scramble e o tempo usam a altura toda.
- Copiar e Próximo ficam recolhidos nos três pontos embaixo do scramble. Os atalhos e gestos continuam iguais.
- O tamanho do scramble saiu de Aparência e foi para Layout e tamanhos, voltou ao celular e pode ser diferente em cada sessão.
- No 6x6 e no 7x7, a média principal é a Mo3.
- Smart Cube: meio giro (R2) conta como um giro em todo lugar, e a solve mostra TPS e ETPS, que é o TPS sem o reconhecimento.
- Saíram as tags das solves e as dicas automáticas de cruz. As tags antigas continuam guardadas nos seus dados, no backup e no CSV.

### Known Issues
- A gravação do giroscópio na solve ainda não foi validada com um cubo real; pode haver desvio em solves longas.
- Multi-Phase com Smart Timer ou timer de cabo ainda não foi testado com o aparelho.

## [1.2.0] - 2026-12-23

### Major changes
- Categoria Big Cubes, do 8x8 ao 13x13, e, nas não oficiais, Gigaminx e Ivy Cube, todos com o desenho do scramble em 2D e 3D.
- Bordas dos elementos em Aparência: arredondamento, espessura, cor, opacidade e desfoque.
- As estatísticas e os widgets podem ter fonte própria, separada da do site.

### Minor changes
- Os side events voltaram para a categoria WCA.
- O 3x3 Fewest Moves também mostra o desenho do scramble.
- "Master Tetraminx" agora se chama Master Pyraminx.
- 2x2 OH e 4x4 OH saíram da lista. Quem já tem solves neles continua vendo a modalidade.

## [1.1.0] - 2026-12-23

### Major changes
- No celular, o rodapé do Timer tem um contador de solves e é personalizável: até 5 linhas, entre solves da sessão, total de todas as sessões, melhor, média e as médias que quiser. Escolha no painel da sessão ou em Ajustes, Timer.
- Guildford, Mini Guildford e um relay em que você escolhe os cubos, do 2x2 ao 7x7, e quantos de cada. Os scrambles aparecem um por vez, com setas, e o timer é liberado ao chegar no último cubo. Cada combinação tem as próprias sessões, médias e recordes.
- Os seletores de modalidade agora são categoria (WCA, side events, não oficiais, treino e relays) e modalidade. O 4x4 Blind, por exemplo, volta a aparecer direto na lista, sem passar pelo 4x4.

### Minor changes
- No celular, os ajustes mostram só o que tem efeito: saíram posição, larguras, tamanho do tempo e do cubo e opacidade dos painéis em Aparência, os atalhos de teclado e os widgets que já ficam fechados durante a solve.
- A fonte escolhida em Aparência agora vale para o site inteiro, inclusive scramble, tabelas, histórico e gráficos, que ficavam sempre em JetBrains Mono. Roboto entrou na lista.
- Os textos copiados de solves, médias e sessões e o CSV trazem "Gerado pelo AgonTimer em" com a data, no idioma do app.

## [1.0.1] - 2026-12-23

### Major changes
- Inglês e espanhol, em Ajustes, Idioma e app. Na primeira visita, vale o idioma do navegador; quem já usava continua em português até trocar. A página recarrega na troca, então cubos e timers precisam ser conectados de novo.
- Guia de uso dentro do app, no botão "?" do topo e em Ajustes.
- Com o mouse em cima de um movimento do scramble, aparece o cubo até aquele ponto.
- A escolha da modalidade agora tem dois seletores: o quebra-cabeça e a variação (OH, Blind, treino de casos).
- Ajustes, Atalhos e gestos: escolha se o tempo inicia e para só com o espaço ou com qualquer tecla, menos `Esc`.
- Importação: escolha entre adicionar às sessões atuais ou apagar tudo e ficar só com o arquivo, com confirmação digitada.
- Google Drive: dá para sobrescrever todos os backups por um novo ou apagar tudo o que o AgonTimer guardou lá. Os arquivos vão para a lixeira do Drive.
- Widget Solves por data: quantos solves em um dia, semana, mês ou período. Começa escondido; ligue no botão + dos widgets.
- Zona de risco em Ajustes, Dados: excluir todos os solves (dá para desfazer por 1 minuto) e resetar o AgonTimer inteiro neste navegador. As duas pedem uma palavra digitada e oferecem o backup antes. Para quem sincroniza, um alerta avisa que os solves somem também dos outros aparelhos.

### Minor changes
- O mouse não inicia nem para mais o tempo: só teclado, toque e aparelhos.
- Calendário de prática com tons que se adaptam a quanto você treina, legenda com as quantidades e o dia com mais solves em destaque.
- No celular, o desenho do scramble não aparece no método Smart Cube, e os ajustes de posição dos widgets saem da tela, porque lá não têm efeito.
- Correção: importar de novo um arquivo já importado podia criar sessões vazias.

### Known Issues
- A Política de Privacidade, os Termos de Serviço e as mensagens do servidor do Online Battle continuam só em português.
- Sobrescrever e apagar no Google Drive ainda não foram testados com uma conta real.

## [1.0.0] - 2026-12-22

Primeira versão estável do AgonTimer.

### Major changes
- QiYi Smart Timer e adaptador QiYi por Bluetooth, no mesmo botão do timer da GAN e sem precisar de opção experimental. Ainda sem teste com o aparelho real.
- Timer da MoYu, que é por cabo: reconhecido sozinho no método Timer com cabo (P2). Ainda sem teste com o aparelho real.
- Timers com cabo P2 no padrão Stackmat, pela entrada de microfone: método próprio e também fonte do tempo do Smart Cube. Ainda sem teste com o aparelho real.
- Gestos no Timer pelo celular, configuráveis em Ajustes, Atalhos e gestos. Por padrão: para a esquerda, próximo scramble; para a direita, o anterior; para baixo, penalidades (no Smart Cube, exclusão); para cima, os widgets.

### Minor changes
- No celular, +2, DNF e Excluir saem da tela e ficam no gesto, e Copiar vira só o ícone de prancheta. O cubo 3D do centro não gira mais com o dedo, para o gesto valer por cima dele.
- No celular, segurar o dedo não seleciona mais os textos da tela, só o scramble.
- Voltar o scramble agora vai só um para trás, por gesto, tecla ou botão.
- No celular, o desenho do scramble fica sempre no rodapé, à direita, com Ao5, Ao12 e Ao100 à esquerda.
- O método e a fonte do tempo "Teclado" voltam a se chamar "Cronômetro": também funcionam por toque.
- Smart Cube: sem escolha feita, quem mede é o próprio cubo, do primeiro giro até resolver. Antes era o teclado.
- Seletores de método e de fonte do tempo menores e numa linha só. No computador, eles ficam no cabeçalho, e o scramble sobe.
- A tela não apaga mais sozinha no Timer e no Treinar.
- No celular, TPS e giros durante a solve ficam pequenos, embaixo do tempo.
- GAN16 ui Max testado com o aparelho.
- Reconstrução: reconhece XCross (e XXCross em diante), pseudo slotting, multi slotting e keyhole. O nome aparece na fase em que a técnica foi usada, no texto para copiar e no GIF.
- No celular, a tabela da reconstrução cabe na tela.
- Novo endereço: https://agontimer.vercel.app.

### Known Issues
- Timers com cabo P2 (Stackmat e MoYu) e os da QiYi por Bluetooth foram testados só com sinal e aparelho simulados. Falta validar com os aparelhos.
- O timer da MoYu com Bluetooth ainda não é reconhecido.
- Em telas de até cerca de 1536 px, com a sessão e os widgets abertos do mesmo lado, o tempo fica um pouco fora do centro, por falta de espaço.

## [1.0.0-rc.1] - 2026-12-22

Candidata à versão 1.0: daqui até ela, a prioridade são correções e a validação com os aparelhos.

### Major changes
- Layout equilibrado: por padrão, a sessão fica de um lado e os widgets do outro, com o tempo no centro da tela, mesmo com um deles escondido. Em Ajustes, Aparência, dá para centralizar no espaço entre os painéis.
- O painel da sessão também pode ficar em cima ou embaixo, menor e resumido: sessão, três médias e os últimos 5 solves. Ele acompanha o centro da tela, e na mesma faixa dos widgets o conjunto fica centralizado.

### Minor changes
- Alinhamento dos widgets: no topo, no centro ou no rodapé (à esquerda, no centro ou à direita, quando estão em fileira), com largura própria quando ficam de lado.
- Importação do UkraTimer, com as modalidades certas, inclusive FTO e treinos de PLL, OLL e ZBLL.
- Histórico: com 10.000 solves ou mais, o número da solve não fica mais por baixo do tempo.
- Licença MIT: o código pode ser usado, modificado e distribuído livremente, mantendo o aviso de autoria.
- Tela do timer mais limpa: as instruções de rotina saem da tela e continuam para leitores de tela. Só aparece o que pede atenção.

### Known Issues
- Cubo no centro, tela da solve, cruz automática, giroscópio suavizado e página Treinar foram testados só com um cubo simulado. Falta validar com o aparelho.
- Em telas de até cerca de 1536 px, com a sessão e os widgets abertos do mesmo lado, o tempo fica um pouco fora do centro, por falta de espaço. Em janelas de cerca de 1024 px, isso também acontece com a sessão embaixo ou em cima e os widgets de lado.

## [1.0.0-beta.7] - 2026-12-22

### Major changes
- Animações na tela toda: troca de página, janelas, cartões, menus, resultado e a entrada e saída da solve com Smart Cube. Os giros do cubo 3D ficam contínuos, um emendando no outro. Em Ajustes, Aparência, elas podem ser suaves, rápidas ou desligadas.
- Durante a solve com um Smart Cube sem giroscópio, o cubo na tela reconhece onde a cruz foi feita e vira essa face para baixo. Com giroscópio, ele segue a mão, agora com o movimento suavizado, e há um botão para calibrar no próprio timer.
- Modelos do cubo: preto, branco, stickerless e transparente, em 2D, 3D e no GIF.
- Visual novo em todas as telas, nos temas escuro e claro. Os widgets saem da coluna da direita e viram uma bandeja de cartões embaixo do timer: arraste pelo título para mudar a ordem e use "+ Widgets" para escolher quais aparecem.
- O cubo é o mesmo em todo lugar, em 2D ou 3D: scrambles do 2x2 ao 7x7, Smart Cube ao vivo, reconstrução e treino, sempre com as cores escolhidas em Ajustes. Os outros quebra-cabeças seguem com o desenho do cubing.js.
- Com o Smart Cube conectado, o cubo 3D fica no centro do timer. Durante a solve nesse método, a tela mostra só o cubo, o tempo e, no canto, TPS e giros em tempo real. As duas coisas podem ser desligadas em Ajustes, Durante a solve.
- GIF animado da reconstrução, com cubo, tempo, fase, giro e TPS, em três tamanhos e com velocidade ajustável, para baixar ou compartilhar.
- Personalização do visual em Ajustes, Aparência: fontes da interface e do tempo, tamanhos, posição do painel da sessão e dos widgets, cores, imagem de fundo com desfoque, opacidade de cada fundo (sessão, lista de solves, timer e widgets) e desfoque atrás dos painéis. Há visuais prontos e um botão para restaurar tudo.
- Nova página Treinar: o app mostra um caso de OLL ou PLL e o Smart Cube confere se a execução está certa, com reconhecimento, execução e TPS. O cubo pode estar em qualquer estado, e os casos lentos aparecem mais.
- Escolha das médias exibidas, como no csTimer: de Mo3 a Ao10000, ou outro tamanho, para todas as sessões ou só para uma.

### Minor changes
- Estatísticas do Smart Cube: tempo médio de cruz, F2L, OLL e PLL, casos de OLL e PLL mais lentos (com atalho para treiná-los) e pausas por solve.
- Reconstrução: compara a sua cruz com a ótima, mostra o ritmo e as pausas da solve, e o replay pula direto para cada fase.
- O replay da reconstrução mostra o cubo como ele foi segurado, com a cruz embaixo.
- Giro errado no scramble: o que desfazer aparece junto do scramble, com o mesmo marcador de progresso, sem mover o cubo.
- Fundo atrás do scramble e dos textos do timer, com opacidade própria em Ajustes, Aparência. Com uma imagem de fundo, ele já vem ligado.
- O scramble, o cubo e o tempo ficam no centro da janela, e não do espaço que sobra ao lado da sessão. Durante a solve, com o resto escondido, o tempo vai para o centro exato em qualquer método.
- Os widgets ficam centralizados, com os botões de adicionar e de esconder no canto de baixo à direita. Sem widgets na tela, o cubo e o tempo crescem.
- Embaixo do tempo, os botões de penalidade ficam em cima e as médias atuais, uma embaixo da outra.
- Widgets novos: Próxima média, Evolução, Distribuição, Meta, Hoje, Cruz ótima e Fases do CFOP.
- O botão de conectar o Smart Cube ou o Smart Timer aparece no próprio timer quando falta o aparelho, e as médias atuais ficam embaixo do tempo.

### Known Issues
- Cubo no centro, tela da solve, cruz automática, giroscópio suavizado e página Treinar foram testados só com um cubo simulado. Falta validar com o aparelho.

## [1.0.0-beta.6] - 2026-12-22

### Major changes
- O timer agora se chama AgonTimer. Solves, ajustes e backups antigos continuam valendo.

### Minor changes
- O Online Battle sai do layout por enquanto, até as salas terem um servidor publicado.

## [1.0.0-beta.5] - 2026-12-22

### Major changes
- Ajustes em janela, dividida em seções como no csTimer: Timer, Durante a solve, Aparência, Atalhos, Dados, Perfil e salas, e Aplicativo. Cada ajuste do timer pode valer para todas as sessões (Global) ou só para a atual (Sessão), inclusive o método e a fonte do tempo.
- Escolha do que esconder durante a solve, parte por parte e widget por widget, com três opções prontas (Nada, Padrão e Modo foco, só com o tempo). No padrão, o widget Solve ao vivo agora continua na tela, então dá para ver giros e TPS em tempo real. O tempo correndo pode aparecer em centésimos, décimos, segundos ou ficar escondido.
- Backup e importação: baixe todas as sessões e ajustes num arquivo, e importe do AgonTimer, do csTimer ou do CubeDesk. Você confere as sessões e modalidades antes; nada é apagado e solves repetidos não entram de novo. O backup também pode ser salvo no Google Drive de cada pessoa e restaurado de lá, direto do navegador, quando o site tem o acesso do Google configurado.
- Sincronização automática entre aparelhos pelo Google Drive de cada pessoa: as sessões são buscadas ao abrir e enviadas depois de cada solve. Solves dos dois lados são juntados, e edições e exclusões também passam de um aparelho para o outro.
- Aplicativo: o AgonTimer pode ser instalado no computador e no celular, e o timer, os scrambles e as estatísticas funcionam sem internet.
- Inspeção de volta, desligada por padrão, com duração ajustável e aviso por voz ou bipe aos 8 e 12 segundos.
- Histórico: tags nos solves, filtro por texto, penalidade, tag e data, e exportação da sessão em texto (para Discord ou WhatsApp) ou CSV.

### Minor changes
- Aviso de novo recorde pessoal no single, na Ao5 e na Ao12, comparando com todas as sessões da modalidade.
- Excluir um solve, pelo atalho, pelo botão ou nos detalhes, agora pede confirmação e mostra qual solve foi excluído, com o botão Desfazer.
- Páginas de Política de Privacidade e Termos de Serviço, com links em Ajustes.
- Sons opcionais ao iniciar, parar e bater recorde.
- "Fixar scramble": repete o scramble atual, ou um colado, em todas as solves.
- O método "Cubo Smart" agora se chama "Smart Cube", e a fonte "Timer Smart", "Smart Timer". As duas listas seguem a ordem alfabética.
- No celular, a gaveta de widgets escondida não alarga mais a página nem desloca as janelas.

### Known Issues
- Sessões de Multi-Blind do csTimer não são reconhecidas na importação, porque o arquivo não traz os cubos resolvidos. As de Fewest Moves entram sem o número de movimentos.
- Backup e sincronização no Google Drive conferidos com o Google real só até a tela de login; a gravação no Drive foi testada com respostas simuladas. O acesso vale 1 hora: com o site aberto por mais tempo, é preciso clicar em "Entrar no Drive".
- Validação em hardware pendente para a inspeção com Smart Cube e Smart Timer e para a visão de giros e TPS durante a solve (testadas só com cubo simulado; o Smart Timer com inspeção, só no núcleo).

## [1.0.0-beta.4] - 2026-12-21

### Major changes
- Aparência: cor de destaque (azul, verde, laranja, rosa, roxo), alto contraste e cores do cubo 3D (esquema ocidental ou japonês, ou cada face à mão). O tempo gravado é anunciado para leitores de tela.
- Atalhos de uma tecla configuráveis em Ajustes (próximo/anterior, +2, DNF, excluir), com aviso de conflito.
- Cubo 3D com animação dos giros. Fora do 3x3, o desenho do scramble pode ser visto em 3D (botão 2D/3D no widget).
- Estatísticas novas: evolução por dia ou por semana com média móvel, distribuição dos tempos, calendário de prática com sequência de dias, comparação entre duas sessões da mesma modalidade e meta pessoal (single ou média) com progresso. Os gráficos têm dica ao passar o mouse e versão em tabela.
- Novas modalidades: FTO (WCA, oficial a partir de 02/01/2027), as não oficiais 2x2 OH, 4x4 OH, Relay 2-3-4 (um scramble e um desenho por cubo), Kilominx, Master Tetraminx, Redi Cube e Baby FTO, e o treino de casos no 3x3 (PLL, OLL, ZBLL e última camada), com o F2L resolvido e a camada de cima sorteada, que também funciona com o Smart Cube. O seletor de modalidade agrupa WCA, não oficiais e treino.
- Resultado próprio do Fewest Moves e do Multi-Blind. FMC: cole a solução (o app conta os movimentos, com rotação valendo 0 e Rw valendo 1) ou digite só os movimentos; depois de enviar e confirmar, o app confere se a solução resolve (se não resolver ou passar de 80, vale DNF). A tabela mostra Mo3, a média oficial. Multi-Blind: só registra a tentativa, sem scramble do app (cada um embaralha os próprios cubos): resolvidos, tentados (até 999) e o tempo; resultado em pontos, com DNF abaixo de 2 resolvidos ou com pontos negativos, e sem médias. Painel, modais, resumo, gráfico e estatísticas mostram movimentos ou pontos nessas modalidades.
- Detalhes das médias e do single: na tabela da sessão, o tempo e cada média (Ao5, Ao12, Ao50, Ao100, atual e melhor) abrem um modal. O da média mostra o valor, os solves com scramble (os descartados pela WCA entre parênteses), um gráfico de barras, melhor, pior, média simples e desvio padrão, e copia no estilo do csTimer. O do solve tem rodapé fixo com "Copiar tempo" (tempo e scramble) e, no Smart Cube, "Copiar com reconstrução"; solves sem Smart Cube ganham o desenho do scramble.

### Minor changes
- Smart Timer: se o pacote com o tempo final chegar corrompido, o tempo é lido do próprio timer e conferido com a duração do solve, em vez de o solve se perder.
- Servidor do multiplayer mais protegido: limite de mensagens por segundo (o excesso de chat é descartado), no máximo 32 pessoas por sala e 1000 salas, e códigos de sala com 6 caracteres sorteados de forma segura, sem letras e números que se confundem.
- Cubo Smart medindo o tempo: se o cubo não mandar o horário do primeiro ou do último giro, o app mostra o tempo medido pela chegada dos giros e pede confirmação, em vez de não gravar nada.
- O 3x3 Blind aceita o Smart Cube (scramble conferido, giros e penalidade pelo estado final), mas o tempo vem do teclado ou do Smart Timer: o cubo não mede, porque a memorização também conta.
- Botão "Copiar scramble" ao lado de Anterior e Próximo, também no scramble da sala.
- O botão "Gráfico" do painel da sessão agora se chama "Estatísticas".
- Widgets que não servem na sessão somem sozinhos: Solve ao vivo só aparece no método Cubo Smart, e Dispositivos e o desenho do scramble não aparecem no FMC nem no Multi-Blind. A escolha salva em "Organizar widgets" não muda.
- Métodos de medição em ordem alfabética: Cubo Smart, Digitar tempo, Smart Timer, Teclado e Timer com cabo (P2), este desativado por enquanto. "Cronômetro" virou "Teclado" e agora mede só pelo teclado ou toque; para medir pelo timer, escolha o método Smart Timer.
- Desenho do scramble do Megaminx: usava só a primeira das 7 linhas e parecia quase resolvido.
- No FMC e no Multi-Blind o resultado é sempre digitado: o timer (teclado e Smart Timer) não inicia nessas modalidades.
- Widget Scramble removido: o scramble já aparece no timer.
- Textos genéricos para aparelhos de outras marcas: "Smart Timer" e "Smart Cube" antes de conectar e nas mensagens do timer; o modelo real aparece depois de conectar.

### Known Issues
- Online Battle no FMC e no Multi-Blind envia só o tempo da rodada, não os movimentos nem os pontos.
- O primeiro scramble de Kilominx demora cerca de 14 s (o cubing.js monta a tabela dele); os seguintes saem rápido.
- Solves de FMC gravados antes desta versão não têm o número de movimentos: aparecem como "–" e contam como DNF nas médias, até você digitar os movimentos no solve.

## [1.0.0-beta.3] - 2026-12-21

### Changed
- Sessões antigas com o nome da modalidade ("2x2", "3x3"…) são renomeadas para "Sessão N"; nomes escolhidos por você ficam como estão.
- Sessões: a lista mostra só as sessões da modalidade escolhida, e as novas se chamam "Sessão N" (contadas na modalidade), também quando uma sessão vazia muda de modalidade.
- Widget Dispositivos: fora do 3x3 só aparece o timer.
- Scramble guiado no modelo do ONCUBE Timer: o scramble sempre parte do cubo resolvido; os giros errados se juntam (R R' some, D U D' vira U) e, até 2, viram a instrução de desfazer; com 3 ou mais erros (depois de meio segundo sem girar), ou com o cubo bagunçado mas com os giros conhecidos desde a última vez resolvido, o app calcula um caminho novo de onde o cubo está até o estado do scramble e o mostra no lugar dele, sozinho. Voltar a um ponto do scramble original o retoma. Sem saber como o cubo foi bagunçado, pede para resolvê-lo. Até 2 giros perdidos numa ressincronização são recuperados.

### Added
- Desenho do scramble em todas as modalidades WCA (widget "Cubo / desenho do scramble"); o 3x3 com Smart Cube continua com o cubo 3D ao vivo.
- Widget "Solve ao vivo" (Cubo Smart): giros e TPS durante a solve; ao terminar, tempo, giros, TPS e as fases do CFOP com os casos de OLL/PLL.
- Nome comercial do cubo e do timer conectados (ex.: "GAN356 i Carry S" em vez de "icS"; "GAN Halo Smart Timer").
- Compatibilidade: GAN356 i4 (conexão e giroscópio) e GAN Halo Smart Timer testados em hardware.
- Giroscópio: nos cubos que o enviam, o 3D (Dispositivos e widget do cubo) segue a orientação física. Calibra sozinho na conexão, e há o botão "Calibrar giroscópio" (branco em cima, verde na frente).

### Known Issues
- Validação em hardware pendente para o widget "Solve ao vivo" e para o nome comercial dos cubos e do timer.
- O replay da reconstrução troca o estado a cada giro, sem animar o giro.

## [1.0.0-beta.2] - 2026-12-21

### Added
- Reconstrução CFOP das solves com Smart Cube: cruz (cor detectada sozinha), F2L 1 a 4, OLL e PLL, com os giros de cada fase vistos com a cruz embaixo. Por fase: tempo, reconhecimento (parado antes do 1º giro), execução e TPS, além de giros e TPS totais.
- Nome dos casos: as 57 OLL e as 21 PLL, e "pulou" quando a fase não precisou de algoritmo.
- Tela da solve: linha do tempo das fases, tabela por fase, reconstrução em texto com botão para copiar junto com o scramble e replay 3D giro a giro (play/pause, posição e velocidades de 0.25x a 2x).
- Nova fonte do tempo no Cubo Smart: "Cubo". O tempo começa no 1º giro depois do scramble conferido e para quando o cubo fica resolvido, pelo relógio do cubo. Esc cancela.
- A solve com Smart Cube guarda o estado do cubo antes do 1º giro (`f0`), para a reconstrução ser exata.
- Atalhos de teclado do csTimer: Ctrl+1/2/3 (sem penalidade, +2, DNF), Ctrl+Z ou Alt+Z (apaga o último), Alt+←/→ (scramble anterior/próximo) e Alt+1 a 7, C, M, P, S para trocar a modalidade WCA.
- Deploy do multiplayer: `render.yaml` para o servidor no Render e `VITE_SERVER_URL` para o site apontar para ele. O endereço antigo salvo (`http://<site>:3001`) é trocado automaticamente.
- `ALLOWED_ORIGINS` no servidor: só os sites da lista conectam, também por WebSocket.

### Changed
- Smart Cube: o MAC é lido dos anúncios Bluetooth como no csTimer, ignorando os anúncios sem dados do fabricante (no Windows o primeiro costuma vir vazio). O MAC encontrado fica salvo por cubo.

### Known Issues
- Validação em hardware pendente para a fonte "Cubo", a leitura do MAC pelos anúncios e a reconstrução.
- O replay troca o estado a cada giro, sem animar o giro.
- Solves antigas com +2 ou DNF, sem `f0`, são reconstruídas a partir do scramble aplicado ao cubo resolvido.

## [1.0.0-beta.1] - 2026-12-20

Primeira versão numerada, que abre a geração 1.0 do AgonTimer. Ela registra o que o projeto já tinha ao adotar o versionamento.

### Added
- Versionamento: versão única no `package.json`, mostrada em "Perfil e ajustes" (`AgonTimer v1.0.0-beta.1`), este CHANGELOG e a política em `docs/versionamento.md`.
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
- Se o pacote com o tempo final do GAN Smart Timer chegar corrompido, o solve não é gravado; o app só avisa.- A recuperação do tempo final do Smart Timer e o tempo aproximado do Cubo Smart foram testados só com o aparelho simulado; falta teste em hardware.
- Não implementado: contas e banco de dados, reentrada automática na sala após queda, 3D próprio (ao vivo) para quebra-cabeças além do 3x3.
- O servidor multiplayer aceita qualquer origem quando `ALLOWED_ORIGINS` está vazio, e o limite de mensagens é por conexão, não por IP.

[Não lançado]: https://github.com/kauasantsandr/AgonTimer/compare/v1.4.0...HEAD
[1.4.0]: https://github.com/kauasantsandr/AgonTimer/compare/v1.3.1...v1.4.0
[1.3.1]: https://github.com/kauasantsandr/AgonTimer/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/kauasantsandr/AgonTimer/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/kauasantsandr/AgonTimer/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/kauasantsandr/AgonTimer/compare/v1.0.1...v1.1.0
[1.0.1]: https://github.com/kauasantsandr/AgonTimer/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/kauasantsandr/AgonTimer/compare/v1.0.0-rc.1...v1.0.0
[1.0.0-rc.1]: https://github.com/kauasantsandr/AgonTimer/compare/v1.0.0-beta.7...v1.0.0-rc.1
[1.0.0-beta.7]: https://github.com/kauasantsandr/AgonTimer/compare/v1.0.0-beta.6...v1.0.0-beta.7
[1.0.0-beta.6]: https://github.com/kauasantsandr/AgonTimer/compare/v1.0.0-beta.5...v1.0.0-beta.6
[1.0.0-beta.5]: https://github.com/kauasantsandr/AgonTimer/compare/v1.0.0-beta.4...v1.0.0-beta.5
[1.0.0-beta.4]: https://github.com/kauasantsandr/AgonTimer/compare/v1.0.0-beta.3...v1.0.0-beta.4
[1.0.0-beta.3]: https://github.com/kauasantsandr/AgonTimer/compare/v1.0.0-beta.2...v1.0.0-beta.3
[1.0.0-beta.2]: https://github.com/kauasantsandr/AgonTimer/compare/v1.0.0-beta.1...v1.0.0-beta.2
[1.0.0-beta.1]: https://github.com/kauasantsandr/AgonTimer/releases/tag/v1.0.0-beta.1
