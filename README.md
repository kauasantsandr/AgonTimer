# AgonTimer

Timer de speedcubing no navegador, feito para quem usa Smart Cube e bom para quem não usa. Gratuito, sem cadastro, sem anúncios e em português, inglês e espanhol.

**[Abrir o AgonTimer](https://agontimer.vercel.app)** · [Novidades](CHANGELOG.md) · [Relatar um problema](https://github.com/kauasantsandr/AgonTimer/issues)

![AgonTimer no computador: sessão à esquerda, Smart Cube conectado e tempo no centro, widgets à direita](docs/img/timer.png)

![AgonTimer no celular: timer com o cubo ao vivo, reconstrução da solve, penalidades por gesto e histórico](docs/img/celular.png)

> Se algo falhar, [avise](https://github.com/kauasantsandr/AgonTimer/issues).

## Destaques

**Ele entende a sua solve.** Com um Smart Cube, cada solve vira uma reconstrução CFOP: tempo, reconhecimento, giros e TPS de cada fase (com e sem o reconhecimento) e os casos de OLL e PLL. Ele também reconhece **XCross, pseudo slotting, multi slotting e keyhole**. Dá para rever em replay e compartilhar em GIF, com as rotações do cubo nos modelos com giroscópio.

**Errou o scramble? Ele conserta.** O cubo acompanha o embaralhamento giro a giro e mostra o que desfazer. Se você se perder, ele calcula outro caminho a partir de onde o cubo está, até o mesmo scramble.

**O cubo decide a penalidade.** Ao parar, o AgonTimer confere o estado final: resolvido ou DNF. E o próprio cubo pode ser o cronômetro, do primeiro giro até resolver.

**Cubo 3D ao vivo no centro da tela.** Com giros e TPS em tempo real, e seguindo a sua mão nos cubos com giroscópio.

**Treino conferido pelo cubo.** Na página Treinar, você pratica OLL e PLL no cubo físico, e ele diz se o caso foi resolvido.

**Um celular na mão, sem botões no caminho.** Deslize para trocar o scramble, dar +2 ou DNF e abrir os painéis. Você escolhe o que cada gesto faz, e a tela não apaga no meio da solve.

**Cada sessão do seu jeito.** Método, fonte do tempo, inspeção, médias e o que some da tela podem ser diferentes em cada sessão.

**Seus dados são seus.** Tudo fica no navegador, com backup e sincronização opcionais pelo seu próprio Google Drive.

## E o que se espera de um bom timer

- Scrambles no padrão da WCA, gerados pelo cubing.js, para as modalidades oficiais, mais modalidades não oficiais (Gigaminx, Ivy Cube, Kilominx…), Big Cubes do 8x8 ao 13x13, Guildford, Mini Guildford, relays com os cubos que você escolher e treino de casos do 3x3. No Multi-Blind, só a tentativa é registrada.
- Cinco formas de medir: cronômetro (teclado ou toque), tempo digitado, Smart Timer, timer com cabo P2 e Smart Cube.
- Inspeção opcional, com aviso por voz ou bipe.
- Médias de Mo3 a Ao10000, recordes, evolução, distribuição, calendário de prática, metas e comparação entre sessões.
- Multi-Phase: divida a solve em até 10 fases e veja o tempo de cada uma.
- Previsão da próxima média: o melhor caso, o pior e o tempo que bate o recorde.
- Histórico com duas médias à sua escolha, comentários, ordenação, solves por dia ou período e exportação em texto, CSV ou no formato do csTimer.
- Temas, cores, fontes, imagem de fundo, modelos de cubo, posição dos painéis e widgets que você liga, desliga e reordena.
- Funciona sem internet depois da primeira visita e pode ser instalado como aplicativo.

## Como usar

1. Abra o [site](https://agontimer.vercel.app) e escolha a modalidade.
2. Faça o scramble que aparece no topo.
3. Segure e solte a barra de espaço, ou a tela, para iniciar. Qualquer tecla, ou um toque, para o tempo. O mouse não inicia nem para.

| No computador | No celular | O que faz |
|---|---|---|
| `Alt+N` | Deslizar para a esquerda | Próximo scramble |
| `Alt+B` | Deslizar para a direita | Scramble anterior |
| `Alt+X` / `Alt+D` | Deslizar para baixo | +2 / DNF na última solve |
| `Alt+Delete` | Deslizar para baixo | Exclui a última solve |
| | Deslizar para cima | Abre os widgets |
| `Esc` | | Cancela a tentativa |

Tudo isso, menos o `Esc`, pode ser trocado em Ajustes, Atalhos e gestos, junto com as teclas que iniciam e param o tempo. O botão "?" do topo abre o guia de uso.

## Aparelhos

Os aparelhos sem fio usam Web Bluetooth, disponível no Chrome e no Edge, no computador e no Android. Firefox, Safari e os navegadores do iPhone e do iPad não têm esse recurso.

| Aparelho | Situação |
|---|---|
| GAN356 i Carry S | Testado: conexão, bateria e movimentos |
| GAN356 i4 | Testado: conexão e giroscópio |
| GAN16 ui Max | Testado |
| GAN Smart Timer | Testado |
| GAN Halo Smart Timer | Testado |
| GAN356 i Carry, i 3 e i Carry 2 | Previstos pela biblioteca, ainda sem teste com o aparelho |
| Smart Cubes antigos da MoYu (nome Bluetooth "MHC…") | Conferidos com cubo simulado, ainda sem teste com o real |
| QiYi Smart Cube | Testado no celular (Android). No computador, a conexão ainda não foi confirmada |
| X-Man Tornado V4 i | Experimental: conferido com cubo simulado, ainda sem teste com o real |
| QiYi Smart Timer e adaptador QiYi | Conferidos com aparelho simulado, ainda sem teste com o real |
| Timers com cabo P2, padrão Stackmat (Speed Stacks, QiYi Timer e compatíveis) | Conferidos com sinal simulado, ainda sem teste com o real |
| Timer da MoYu com cabo | Conferido com sinal simulado, ainda sem teste com o real |

- Alguns cubos, como o GAN356 i Carry S, precisam de uma opção experimental do navegador. Quando for o caso, o AgonTimer mostra o passo a passo.
- Os timers com cabo entram pela entrada de microfone. Em celulares e notebooks com uma entrada só, costuma ser preciso um adaptador USB com entrada de microfone.

Tem um aparelho sem teste? [Conte como foi](https://github.com/kauasantsandr/AgonTimer/issues).

## Seus dados

As solves ficam no seu navegador, sem conta. Em Ajustes, Dados, você pode:

- baixar um backup e restaurá-lo depois;
- importar do csTimer, do UkraTimer e do CubeDesk, adicionando às sessões atuais ou ficando só com o arquivo;
- salvar o backup no seu Google Drive, sobrescrever ou apagar os que estão lá e sincronizar as sessões entre aparelhos;
- excluir todas as solves ou resetar o timer inteiro, com confirmação digitada.

A imagem de fundo fica só no aparelho e não entra no backup. Veja também a [Política de Privacidade](https://agontimer.vercel.app/privacidade.html) e os [Termos de Serviço](https://agontimer.vercel.app/termos.html).

## O que ainda falta

- Smart Cubes MoYu mais novos ("WCU_MY3…"), os de outras marcas e o timer da MoYu com Bluetooth.
- Online Battle: as salas existem no código, mas estão fora do site até terem um servidor publicado.

## Para desenvolvedores

Feito com React, TypeScript, Vite e Three.js. Os scrambles vêm do [cubing.js](https://js.cubing.net/cubing/), e o Bluetooth da GAN, do [gan-web-bluetooth](https://github.com/afedotov/gan-web-bluetooth). Os protocolos dos timers da QiYi, da MoYu e do padrão Stackmat foram entendidos com a ajuda do [csTimer](https://github.com/cs0x7f/cstimer), do [stackmat](https://github.com/stilesdev/stackmat) e do [StackmatTimer](https://github.com/PaddyCo/StackmatTimer).

Com o Node.js 22.12 ou mais recente:

```
git clone https://github.com/kauasantsandr/AgonTimer.git
cd AgonTimer
npm install
npm run dev
```

O site abre em `http://localhost:5173`.

| Comando | O que faz |
|---|---|
| `npm run dev` | Só o site |
| `npm run dev:all` | Site e servidor das salas (porta 3001) |
| `npm test` | Testes |
| `npm run typecheck` | Checagem de tipos |
| `npm run build` | Versão de produção em `dist/` |

Mais detalhes:

- [Desenvolvimento](docs/desenvolvimento.md): estrutura do código, Bluetooth, teste no celular e deploy
- [Regras do timer](docs/timer.md)
- [Validação com os aparelhos](docs/validacao-fisica.md)
- [Versionamento e lançamento](docs/versionamento.md)

## Licença

Código aberto sob a [licença MIT](LICENSE). As bibliotecas usadas mantêm as próprias licenças.

AgonTimer é um projeto independente, sem vínculo com a GAN, a WCA ou o csTimer.
