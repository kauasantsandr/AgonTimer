import { tl } from '../lib/i18n';
import { useState } from 'react';
import { useApp } from '../store/AppStore';
import { Dialog } from '../components/Dialog';
import { Icon } from '../components/Icon';
import { WIDGETS, WIDGETS_OFF, type WidgetCtx } from './registry';
import { mergeLayout, moveWidget, patchWidget, placeWidget } from './layout';
import { widgetFits } from './fits';
import type { WidgetState } from '../types';
import { isHidden } from '../timer/hide';
import { cubeOnStage } from '../timer/smart';
/** Bandeja de widgets, embaixo do timer. Cada cartão amplia, sai e muda de lugar (arrastando, ou pelas setas do organizador). */
export function WidgetTray({ ctx }: { ctx: WidgetCtx }) {
  const a = useApp(); const [big, setBig] = useState<string | null>(null), [edit, setEdit] = useState(false), [drag, setDrag] = useState<string | null>(null), [over, setOver] = useState<string | null>(null);
  const list = mergeLayout(WIDGETS.map((w) => w.id), a.set.widgets, WIDGETS_OFF), save = (widgets: WidgetState[]) => a.patchSettings({ widgets });
  const def = (id: string) => WIDGETS.find((w) => w.id === id)!; const fits = (id: string) => widgetFits(id, a.session.event, ctx.at.method), onStage = cubeOnStage(a.set, a.session.event, ctx.cube.status === 'connected'), shown = list.filter((w) => w.on && fits(w.id) && !(w.id === 'cube' && onStage)) /* o cubo já está no centro */, zoomed = big ? def(big) : null;
  const open = a.set.right !== false;
  const gone = (id: string) => (ctx.at.running && isHidden(a.eff, 'w:' + id)) || undefined; // some, mas guarda o lugar: os outros não pulam
  return (<>
    <div className="w-list">{shown.map((w) => { const d = def(w.id); return (<section key={w.id} className="widget" data-gone={gone(w.id)} data-widget={w.id} data-over={(over === w.id && drag !== w.id) || undefined} aria-label={d.title}
      onDragOver={(e) => { if (drag) { e.preventDefault(); setOver(w.id); } }} onDrop={(e) => { e.preventDefault(); if (drag) save(placeWidget(list, drag, w.id)); setDrag(null); setOver(null); }}>
      <header draggable title={tl`Arraste para mudar de lugar`} onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', w.id); setDrag(w.id); }} onDragEnd={() => { setDrag(null); setOver(null); }}><h3>{d.title}</h3>
        <button className="icon" aria-label={tl`Ampliar ${d.title}`} title={tl`Ampliar`} onClick={() => setBig(w.id)}><Icon name="expand" size={15} /></button>
        <button className="icon" aria-label={tl`Tirar ${d.title}`} title={tl`Tirar`} onClick={() => save(patchWidget(list, w.id, { on: false }))}><Icon name="close" size={15} /></button></header>
      <div className="w-body">{d.body({ ctx, big: false })}</div>
    </section>); })}</div>
    <div className="w-tools" data-gone={ctx.at.running || undefined}>{shown.length > 0 && <button className="w-add w-flip" aria-expanded={open} title={open ? tl`Esconder widgets` : tl`Mostrar widgets`} aria-label={open ? tl`Esconder widgets` : tl`Mostrar widgets`} onClick={() => a.patchSettings({ right: !open })}><Icon name={open ? 'hide' : 'tray'} /></button>}
    <button className="w-add" onClick={() => setEdit(true)} title={tl`Adicionar ou organizar widgets`}><Icon name="plus" /><span>Widgets</span></button></div>
    {zoomed && <Dialog title={zoomed.title} wide onClose={() => setBig(null)}><div className="w-big">{zoomed.body({ ctx, big: true })}</div></Dialog>}
    {edit && <Dialog title="Widgets" onClose={() => setEdit(false)}><p className="sub">{tl`Marque os que quer ver. Na tela, dá para arrastar pelo título para mudar a ordem.`}</p><ul className="order">{list.map((w, i) => { const d = def(w.id); return (<li key={w.id}>
      <label><input type="checkbox" checked={w.on} onChange={(e) => save(patchWidget(list, w.id, { on: e.target.checked }))} /><span>{d.title}<small>{d.about}{!fits(w.id) ? tl` · não aparece nesta sessão` : w.id === 'cube' && onStage ? tl` · o cubo está no centro do timer` : ''}</small></span></label>
      <button className="icon" aria-label={tl`Subir ${d.title}`} disabled={!i} onClick={() => save(moveWidget(list, w.id, -1))}>↑</button>
      <button className="icon" aria-label={tl`Descer ${d.title}`} disabled={i === list.length - 1} onClick={() => save(moveWidget(list, w.id, 1))}>↓</button></li>); })}</ul></Dialog>}
  </>);
}
