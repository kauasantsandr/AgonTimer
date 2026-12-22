# AgonTimer

Timer de speedcubing no navegador, com suporte a Smart Cube e Smart Timer da GAN. Gratuito, sem cadastro e em português.

**[Abrir o AgonTimer](https://agontimer.vercel.app)** · [Novidades](CHANGELOG.md) · [Relatar um problema](https://github.com/kauasantsandr/AgonTimer/issues)

![Tela do timer, com a sessão à esquerda, o tempo no centro e os widgets à direita](docs/img/timer.png)

> Versão candidata à 1.0. Se algo falhar, [avise](https://github.com/kauasantsandr/AgonTimer/issues).

## O que ele faz

**Timer**
- Cinco formas de medir, escolhidas por sessão: cronômetro (teclado ou toque), tempo digitado, Smart Timer, timer com cabo P2 ou Smart Cube.
- Scrambles oficiais (random-state) das modalidades da WCA, além de modalidades não oficiais e treino de casos do 3x3. No Multi-Blind, só a tentativa é registrada.
- Inspeção opcional, com aviso por voz ou bipe.
- Você escolhe o que some da tela durante a solve.

**Smart Cube**
- Acompanha o scramble giro a giro e mostra o que desfazer quando você erra.
- Cubo 3D ao vivo, com giros e TPS em tempo real. Nos cubos com giroscópio, ele segue a sua mão.
- Penalidade definida pelo estado final do cubo.
- Reconstrução CFOP de cada solve: tempo, reconhecimento e TPS por fase, casos de OLL e PLL, replay e GIF para compartilhar.
- Página Treinar, com casos de OLL e PLL conferidos pelo próprio cubo.

**Estatísticas**
- Médias de Mo3 a Ao10000, recordes, evolução, distribuição, calendário de prática, metas e comparação entre sessões.
- Histórico com tags, comentários, filtros e exportação em texto ou CSV.

**Do seu jeito**
- Temas, cores, fontes, imagem de fundo, modelos de cubo e posição dos painéis.
- Widgets que você liga, desliga e reordena.
- Atalhos configuráveis.

## Como usar

1. Abra o [site](https://agontimer.vercel.app) e escolha a modalidade.
2. Faça o scramble que aparece no topo.
3. Segure e solte a barra de espaço, ou a tela, para iniciar. Qualquer tecla, ou um toque, para o tempo.

| Tecla | O que faz |
|---|---|
| `Espaço` | Inicia, ao segurar e soltar |
| `Esc` | Cancela a tentativa |
| `N` / `B` | Próximo scramble / anterior |
| `P` / `D` | Marca +2 / DNF na última solve |
| `Delete` | Exclui a última solve, com confirmação |

As teclas de letra e o `Delete` podem ser trocados em Ajustes, Atalhos. O site também pode ser instalado como aplicativo e funciona sem internet depois da primeira visita.

## Smart Cube e Smart Timer

A conexão usa Web Bluetooth, disponível no Chrome e no Edge. Firefox, Safari e os navegadores do iPhone e do iPad não têm esse recurso.

Alguns cubos, como o GAN356 i Carry S, precisam de uma opção experimental do navegador ligada. Quando for o caso, o AgonTimer mostra o passo a passo.

| Aparelho | Situação |
|---|---|
| GAN356 i Carry S | Testado: conexão, bateria e movimentos |
| GAN356 i4 | Testado: conexão e giroscópio |
| GAN16 ui Max | Testado |
| GAN Smart Timer | Testado |
| GAN Halo Smart Timer | Testado |
| Timers com cabo P2, padrão Stackmat (Speed Stacks e compatíveis) | Leitura conferida com sinal simulado, ainda sem teste com o aparelho |
| GAN356 i Carry, i 3 e i Carry 2 | Previstos pela biblioteca, ainda sem teste com o aparelho |

Tem um aparelho sem teste? [Conte como foi](https://github.com/kauasantsandr/AgonTimer/issues).

## Seus dados

As solves ficam no seu navegador, sem conta. Em Ajustes, Dados, você pode:

- baixar um backup e restaurá-lo depois;
- importar do csTimer, do UkraTimer e do CubeDesk, sem apagar o que já existe;
- salvar o backup no seu Google Drive e sincronizar as sessões entre aparelhos.

A imagem de fundo fica só no aparelho e não entra no backup. Veja também a [Política de Privacidade](https://agontimer.vercel.app/privacidade.html) e os [Termos de Serviço](https://agontimer.vercel.app/termos.html).

## O que ainda falta

- Smart Cubes de outras marcas.
- Online Battle: as salas existem no código, mas estão fora do site até terem um servidor publicado.

## Para desenvolvedores

Feito com React, TypeScript, Vite e Three.js. Os scrambles vêm do [cubing.js](https://js.cubing.net/cubing/), e o Bluetooth, do [gan-web-bluetooth](https://github.com/afedotov/gan-web-bluetooth).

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
