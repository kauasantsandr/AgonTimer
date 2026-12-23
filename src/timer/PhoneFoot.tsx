import { tl } from '../lib/i18n';
import { useApp } from '../store/AppStore';
import type { WidgetCtx } from '../widgets/registry';
import { ScrambleDraw } from '../components/ScrambleDraw';
import { metric } from '../lib/result';
import { useMemo } from 'react';
import { footRows } from '../lib/foot';
import { isHidden } from './hide';
/** Rodapé do celular, sempre à vista: até 5 linhas escolhidas pela pessoa (lib/foot.ts) na esquerda e o desenho do scramble na direita (menos no Smart Cube, que já guia o scramble). Durante a solve, segue o que a pessoa escolheu esconder. */
export function PhoneFoot({ ctx: { at, scr } }: { ctx: WidgetCtx }) {
  const { session, sessions, set, eff } = useApp(), m = metric(session.event), rows = useMemo(() => footRows(set.foot, session, sessions, m), [set.foot, session, sessions, m]), time = m.kind === 'time', off = (id: string) => (at.running && isHidden(eff, id)) || undefined;
  return (<div className="phone-foot">
    {rows.length ? <dl aria-label={tl`Resumo da sessão`} data-gone={off('session')}>{rows.map((r) => <div key={r.id}><dt>{r.label}</dt><dd>{r.text}</dd></div>)}</dl> : <span />}
    {time && at.scramble && at.method !== 'cube' && <div className="foot-art" role="img" aria-label={tl`Desenho do scramble`} data-gone={off('w:cube')}><ScrambleDraw event={session.event} scramble={scr.part ?? at.scramble} height="100%" view={set.draw3d ? '3D' : '2D'} /></div>}
  </div>);
}
