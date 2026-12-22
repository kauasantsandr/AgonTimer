import { useState } from 'react';
import { useApp } from '../store/AppStore';
import { Dialog } from '../components/Dialog';
import { WIDGETS, type WidgetCtx } from './registry';
import { mergeLayout, moveWidget, patchWidget } from './layout';
import { widgetFits } from './fits';
import type { WidgetState } from '../types';
import { isHidden } from '../timer/hide';
/** Coluna de widgets. Cada um recolhe, amplia e some sozinho; a ordem e a visibilidade ficam nas configurações. */
export function WidgetColumn({ ctx }: { ctx: WidgetCtx }) {
  const a = useApp(); const [big, setBig] = useState<string | null>(null); const [edit, setEdit] = useState(false);
  const list = mergeLayout(WIDGETS.map((w) => w.id), a.set.widgets), save = (widgets: WidgetState[]) => a.patchSettings({ widgets });
  const def = (id: string) => WIDGETS.find((w) => w.id === id)!; const fits = (id: string) => widgetFits(id, a.session.event, ctx.at.method), shown = list.filter((w) => w.on && fits(w.id)), zoomed = big ? def(big) : null;
  const gone = (id: string) => (ctx.at.running && isHidden(a.eff, 'w:' + id)) || undefined; // some, mas guarda o lugar: os outros não pulam
  return (<>
    {shown.map((w) => { const d = def(w.id); return (<section key={w.id} className="widget" data-gone={gone(w.id)} data-widget={w.id} aria-label={d.title}>
      <header><button className="w-title" aria-expanded={w.open} onClick={() => save(patchWidget(list, w.id, { open: !w.open }))}><span className="chev">›</span>{d.title}</button>
        <button className="icon" aria-label={`Ampliar ${d.title}`} title="Ampliar" onClick={() => setBig(w.id)}>⤢</button>
        <button className="icon" aria-label={`Ocultar ${d.title}`} title="Ocultar" onClick={() => save(patchWidget(list, w.id, { on: false }))}>✕</button></header>
      {w.open && <div className="w-body">{d.body({ ctx, big: false })}</div>}
    </section>); })}
    {!shown.length && <p className="sub">Nenhum widget visível.</p>}
    <button className="link" data-gone={ctx.at.running || undefined} onClick={() => setEdit(true)}>Organizar widgets</button>
    {zoomed && <Dialog title={zoomed.title} wide onClose={() => setBig(null)}>{zoomed.body({ ctx, big: true })}</Dialog>}
    {edit && <Dialog title="Organizar widgets" onClose={() => setEdit(false)}><ul className="order">{list.map((w, i) => { const d = def(w.id); return (<li key={w.id}>
      <label><input type="checkbox" checked={w.on} onChange={(e) => save(patchWidget(list, w.id, { on: e.target.checked }))} /><span>{d.title}<small>{d.about}{!fits(w.id) && ' · não aparece nesta sessão'}</small></span></label>
      <button className="icon" aria-label={`Subir ${d.title}`} disabled={!i} onClick={() => save(moveWidget(list, w.id, -1))}>↑</button>
      <button className="icon" aria-label={`Descer ${d.title}`} disabled={i === list.length - 1} onClick={() => save(moveWidget(list, w.id, 1))}>↓</button></li>); })}</ul></Dialog>}
  </>);
}
