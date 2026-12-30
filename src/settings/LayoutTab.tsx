import { tl } from '../lib/i18n';
import { useApp } from '../store/AppStore';
import { inColumn, trayOf } from '../lib/look';
import { DEFAULTS, SCR_SIZE } from '../lib/scope';
import { useNarrow, usePhone } from '../hooks/useNarrow';
import { WidgetOrder } from '../widgets/WidgetOrder';
import { Row, Slider, useScope } from './parts';
import { Range, Seg, useLookPatch } from './lookParts';
/** Onde cada parte da tela fica e de que tamanho. Na tela pequena a sessão é gaveta e os widgets, uma folha embaixo: posição e medidas deles não têm efeito. */
export function LayoutTab() {
  const { set, eff, patchTimer } = useApp(), look = set.look ?? {}, save = useLookPatch(), at = useScope(), pos = trayOf(look), col = inColumn(pos), small = useNarrow(), phone = usePhone();
  return (<>
    <h3>{small ? tl`Tamanho` : tl`Posição e tamanho`}</h3>
    {!small && <><Seg label={tl`Painel da sessão`} value={look.side ?? 'left'} opts={[['left', tl`Esquerda`], ['right', tl`Direita`], ['top', tl`Em cima`], ['bottom', tl`Embaixo`]]} onChange={(side) => save({ side })} />
    <Seg label="Widgets" value={pos} opts={[['left', tl`Esquerda`], ['right', tl`Direita`], ['top', tl`Em cima`], ['bottom', tl`Embaixo`]]} onChange={(tray) => save({ tray })} />
    <Seg label={tl`Alinhar widgets`} value={look.trayAt ?? (col ? 'start' : 'center')} opts={[['start', col ? tl`No topo` : tl`À esquerda`], ['center', tl`No centro`], ['end', col ? tl`No rodapé` : tl`À direita`]]} onChange={(trayAt) => save({ trayAt })} />
    <Seg label={tl`Centro do tempo`} value={look.center ?? 'screen'} opts={[['screen', tl`Na tela`], ['free', tl`Entre os painéis`]]} onChange={(center) => save({ center })} /></>}
    <Range label={tl`Tudo`} k="scale" unit="%" />{!phone && <Range label={tl`Tempo`} k="timeSize" unit="%" />}{!phone && <Range label={tl`Cubo no centro`} k="cubeSize" unit="%" />}
    {!small && <Range label={tl`Largura da sessão`} k="sideW" unit=" px" />}{!small && (col ? <Range key="w" label={tl`Largura dos widgets`} k="trayW" unit=" px" /> : <Range key="h" label={tl`Altura dos widgets`} k="trayH" unit=" px" />)}
    <h3>Widgets</h3><p className="k">{tl`Marque os que quer ver, como Dispositivos ou Resumo. Vale para todas as sessões.`}</p><WidgetOrder />
    <h3>{tl`Scramble`}</h3>
    <Row label={tl`Tamanho do scramble`} note={tl`Vale para os scrambles de todas as modalidades, gerados ou inseridos.`} {...at('scrSize')}><Slider bare label={tl`Tamanho do scramble`} value={eff.scrSize ?? DEFAULTS.scrSize} {...SCR_SIZE} def={DEFAULTS.scrSize} unit="%" onSave={(scrSize) => patchTimer({ scrSize })} /></Row>
    <p className="scr sample" aria-hidden="true">R U2 F' L D</p>
  </>);
}
