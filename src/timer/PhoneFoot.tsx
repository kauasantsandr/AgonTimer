import { tl } from '../lib/i18n';
import { useApp } from '../store/AppStore';
import type { WidgetCtx } from '../widgets/registry';
import { ScrambleDraw } from '../components/ScrambleDraw';
import { metric } from '../lib/result';
import { avgDefs } from '../lib/averages';
import { ao } from '../lib/stats';
import { isHidden } from './hide';
/** Rodapé do celular, sempre à vista: médias atuais na esquerda e o desenho do scramble na direita (menos no Smart Cube, que já guia o scramble). Durante a solve, segue o que a pessoa escolheu esconder. */
export function PhoneFoot({ ctx: { at } }: { ctx: WidgetCtx }) {
  const { session, set, eff } = useApp(), m = metric(session.event), time = m.kind === 'time', off = (id: string) => (at.running && isHidden(eff, id)) || undefined;
  return (<div className="phone-foot">
    <dl aria-label={tl`Médias atuais`} data-gone={off('session')}>{(time ? avgDefs(m, [5, 12, 100]) : m.defs).map((d) => { const v = ao(session.solves, d.n, m.value, d.mean); return <div key={d.n}><dt>{d.label}</dt><dd>{v == null ? '–' : m.avg(v)}</dd></div>; })}</dl>
    {time && at.scramble && at.method !== 'cube' && <div className="foot-art" role="img" aria-label={tl`Desenho do scramble`} data-gone={off('w:cube')}><ScrambleDraw event={session.event} scramble={at.scramble} height="100%" view={set.draw3d ? '3D' : '2D'} /></div>}
  </div>);
}
