# Continuidade: novo Timer e evolução da plataforma
Atualizado: 2026-12-20

## Objetivo e restrições do usuário
- Timer com navbar Timer / Online Battle, painel da sessão à esquerda, cronômetro dominante e widgets independentes à direita. Referências: csTimer, CubeDesk, Linear.
- Sem push, sem reescrever o histórico do Git, sem apagar dados salvos, sem trocar a biblioteca GAN. Não declarar teste físico sem confirmação do usuário.

## Etapa atual e próximo passo concreto
Código concluído e commitado. O usuário validou solves com o cubo e o timer juntos, sem erro de contabilização, e considera o timer funcional por ora. Restam as outras etapas de `docs/validacao-fisica.md`, quando ele quiser.

## Decisões
- Fonte do tempo, estados e conflitos: `docs/timer.md`.
- A página Histórico foi substituída pelo painel esquerdo e pelos detalhes do solve, com as mesmas ações. Estatísticas segue como página, aberta por "Gráfico".
- Trocar a modalidade vai para a sessão dela, em vez de mudar a modalidade da sessão atual, para não misturar tempos.
- Excluir sessão guarda o id em `Data.del`, para outra aba não a recolocar.
- O app nunca aplica +2 ou DNF por conta do estado do cubo; só sugere.

## Verificação
- `npm test`: 99 passaram. `npm run typecheck` e `npm run build`: sem erros.
- Navegador (Edge, build com dispositivos simulados): teclado, inspeção, sessões, widgets, GAN Timer, cubo, os dois juntos, Battle com duas pessoas e layouts de 360 a 1920 px, sem falhas nem erros de console. Os scripts ficaram fora do repositório.
- Hardware: solves com cubo e timer juntos confirmados pelo usuário. Não executado: as demais etapas físicas, celular físico, Chrome, duas redes diferentes, deploy.

## Pendências e riscos
- `services/gan` não mudou. O único pedido novo ao cubo é um FACELETS após a parada do timer, quando ele ainda não consta como resolvido.
- O prazo de 1,3 s para a conferência é uma estimativa; ajustar com o hardware.
- Battles: sem vencedor nem reentrada automática. FMC e MBLD só registram tempo. Demais lacunas na skill `cubing-engineering`.
