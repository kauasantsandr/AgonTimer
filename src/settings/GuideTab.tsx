import { tl } from '../lib/i18n';
import type { ReactNode } from 'react';
/** Guia de uso: uma seção por assunto, fechada até a pessoa abrir. Descreve só o que existe no app. */
const Part = ({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) => <details className="guide" open={open}><summary>{title}</summary>{children}</details>;
export function GuideTab() {
  return (<>
    <Part title={tl`Primeira solve`} open><ol>
      <li>{tl`Escolha a modalidade no painel da sessão. O segundo seletor, quando aparece, traz as variações: OH, Blind e treino de casos.`}</li>
      <li>{tl`Faça no cubo o scramble do topo da tela. Com o mouse em cima de um movimento, você vê o cubo até aquele ponto.`}</li>
      <li>{tl`Os três pontos embaixo do scramble mostram Copiar, Próximo e Inserir, para usar um scramble seu na próxima solve.`}</li>
      <li>{tl`Segure a barra de espaço, ou o dedo na tela, até o tempo ficar verde. Solte para iniciar.`}</li>
      <li>{tl`Aperte qualquer tecla, ou toque na tela, para parar. O tempo é salvo sozinho.`}</li></ol></Part>
    <Part title={tl`Corrigir, penalizar e excluir`}><ul>
      <li>{tl`No computador, use os botões embaixo do tempo ou Alt+X (+2), Alt+D (DNF) e Alt+Delete.`}</li>
      <li>{tl`No celular, use os botões embaixo do tempo ou deslize o dedo para baixo na tela do Timer. Em Atalhos e gestos, você escolhe um dos dois ou ambos.`}</li>
      <li>{tl`Clique num solve da lista para ver o scramble, comentar ou corrigir o tempo. Clique numa média para ver as solves dela.`}</li>
      <li>{tl`Excluiu sem querer? O aviso embaixo da tela tem o botão Desfazer.`}</li></ul></Part>
    <Part title={tl`Teclas e gestos`}><ul>
      <li>{tl`Em Atalhos e gestos, você escolhe se o tempo inicia e para só com o espaço ou com qualquer tecla. Esc nunca inicia nem para.`}</li>
      <li>{tl`No celular, deslize para a esquerda para o próximo scramble, para a direita para o anterior e para cima para abrir os widgets. Cada gesto pode ser trocado.`}</li></ul></Part>
    <Part title={tl`Sessões e médias`}><ul>
      <li>{tl`Cada sessão guarda uma modalidade só. Trocar a modalidade leva para a sessão dela.`}</li>
      <li>{tl`Ao5 é a média de 5 solves sem o melhor e o pior. Mo3 é a média simples de 3.`}</li>
      <li>{tl`Nos ajustes, os botões Global e Sessão dizem se um ajuste vale para todas as sessões ou só para a atual.`}</li>
      <li>{tl`Em Notificações, você escolhe quais recordes avisam, com animação e som se quiser.`}</li></ul></Part>
    <Part title="Smart Cube"><ol>
      <li>{tl`Abra o AgonTimer no Chrome ou no Edge, no computador ou no Android, e gire o cubo para acordá-lo.`}</li>
      <li>{tl`Na tela do Timer, troque o método para Smart Cube e clique em Conectar Smart Cube.`}</li>
      <li>{tl`Faça o scramble no cubo. Se errar, a tela mostra o que desfazer.`}</li>
      <li>{tl`Com o scramble pronto, o tempo começa no primeiro giro e para quando o cubo fica resolvido.`}</li></ol>
      <p>{tl`O estado final decide a penalidade: resolvido ou a um giro disso, o tempo vale; mais longe é DNF. Clique no solve para ver a reconstrução, com o tempo de cada fase.`}</p>
      <p>{tl`Se o cubo tem giroscópio, a reconstrução e o GIF repetem as rotações que você fez. Antes de começar, segure-o com o branco em cima e o verde na frente e clique em Calibrar.`}</p></Part>
    <Part title={tl`Smart Timer e timer com cabo`}><ul>
      <li>{tl`Smart Timer: troque o método, conecte por Bluetooth e use o aparelho normalmente. O tempo gravado é o dele.`}</li>
      <li>{tl`Timer com cabo (P2): ligue o cabo na entrada de microfone e libere o microfone quando o navegador pedir.`}</li></ul></Part>
    <Part title={tl`Widgets e estatísticas`}><ul>
      <li>{tl`Em cima da tabela da sessão, escolha Por dia, Por semana, Por mês ou Período para ver só os solves daquele tempo, com as médias deles.`}</li>
      <li>{tl`O botão + dos widgets liga, desliga e reordena os cartões. Solves por data conta quantos você fez num dia, semana, mês ou período.`}</li>
      <li>{tl`Em Estatísticas ficam a evolução, a distribuição, a meta, o calendário de prática e o dia com mais solves.`}</li></ul></Part>
    <Part title={tl`Backup e outros aparelhos`}><ul>
      <li>{tl`Os solves ficam só neste navegador: limpar os dados do site apaga tudo. Baixe um backup de vez em quando, em Dados.`}</li>
      <li>{tl`Ao importar um arquivo, escolha entre adicionar às sessões atuais ou ficar só com o que está nele.`}</li>
      <li>{tl`Para usar as mesmas sessões em mais de um aparelho, ligue a sincronização pelo Google Drive, onde ela estiver disponível.`}</li></ul></Part>
  </>);
}
