import { tl } from '../lib/i18n';
import { useApp } from '../store/AppStore';
import { methodOf } from '../timer/mode';
import { usesSmartCube } from '../services/scrambles';
import { WIDGETS, WIDGETS_OFF } from './registry';
import { mergeLayout, patchWidget, placeWidget } from './layout';
import { widgetForEvent, widgetFits } from './fits';
/** Liga, desliga e ordena os widgets. Só lista os que servem na modalidade atual; os outros guardam a escolha e o lugar. */
export function WidgetOrder({ onStage }: { /** o cubo está no centro do timer, então o widget dele não aparece */ onStage?: boolean }) {
  const { set, session, patchSettings } = useApp(), method = methodOf(session, set, usesSmartCube(session.event)), save = (widgets: typeof list) => patchSettings({ widgets });
  const list = mergeLayout(WIDGETS.map((w) => w.id), set.widgets, WIDGETS_OFF), here = list.filter((w) => widgetForEvent(w.id, session.event));
  return (<><ul className="order">{here.map((w, i) => { const d = WIDGETS.find((x) => x.id === w.id)!; return (<li key={w.id}>
    <label><input type="checkbox" checked={w.on} onChange={(e) => save(patchWidget(list, w.id, { on: e.target.checked }))} /><span>{d.title}<small>{d.about}{!widgetFits(w.id, session.event, method) ? tl` · só aparece no método Smart Cube` : w.id === 'cube' && onStage ? tl` · o cubo está no centro do timer` : ''}</small></span></label>
    <button className="icon" aria-label={tl`Subir ${d.title}`} disabled={!i} onClick={() => save(placeWidget(list, w.id, here[i - 1].id))}>↑</button>
    <button className="icon" aria-label={tl`Descer ${d.title}`} disabled={i === here.length - 1} onClick={() => save(placeWidget(list, w.id, here[i + 1].id))}>↓</button></li>); })}</ul>
    {here.length < list.length && <p className="k">{tl`Os widgets que não servem nesta modalidade ficam fora da lista e voltam quando você trocar.`}</p>}</>);
}
