import { useEffect, useState, type ReactNode } from 'react';
import { useApp } from '../store/AppStore';
import { SessionPanel } from '../panels/SessionPanel';
import { TimerStage } from '../timer/TimerStage';
import { WidgetColumn } from '../widgets/WidgetColumn';
import type { WidgetCtx } from '../widgets/registry';
import { PARTS, isHidden } from '../timer/hide';
import type { NewRecord } from '../lib/records';
type Side = 'left' | 'right';
const narrow = () => matchMedia('(max-width:960px)').matches;
/** Página do timer: sessão à esquerda, cronômetro no centro, widgets à direita. Em telas estreitas, as laterais viram gavetas. */
export function TimerPage({ ctx, bar, records, onStats }: { ctx: WidgetCtx; bar: ReactNode; records: NewRecord[]; onStats(): void }) {
  const a = useApp(), { set } = a; const [drawer, setDrawer] = useState<Side | null>(null);
  // Durante a solve, some só o que a pessoa escolheu em Ajustes; cada widget cuida de si (WidgetColumn).
  const hide = ctx.at.running ? PARTS.map((p) => p.id).filter((id) => isHidden(a.eff, id)).join(' ') : '';
  useEffect(() => { // Esc fecha a gaveta
    if (!drawer) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) setDrawer(null); }, wide = () => { if (!narrow()) setDrawer(null); };
    addEventListener('keydown', k); addEventListener('resize', wide); return () => { removeEventListener('keydown', k); removeEventListener('resize', wide); };
  }, [drawer]);
  const toggle = (s: Side) => (narrow() ? setDrawer(drawer === s ? null : s) : a.patchSettings({ [s]: set[s] === false }));
  const open = (s: Side) => (narrow() ? drawer === s : set[s] !== false);
  const side = (s: Side, label: string, body: ReactNode) => (<aside id={`side-${s}`} className={`side ${s}${drawer === s ? ' shown' : ''}`} data-closed={set[s] === false || undefined} aria-label={label}>
    <button className="btn drawer-x" onClick={() => setDrawer(null)}>Fechar</button>{body}</aside>);
  return (<div className="page" data-hide={hide || undefined}>
    {side('left', 'Sessão', <SessionPanel onStats={onStats} />)}
    <div className="mid">
      <div className="mid-bar">
        <button className="btn" aria-controls="side-left" aria-expanded={open('left')} onClick={() => toggle('left')}>Sessão</button>
        {bar}
        <button className="btn" aria-controls="side-right" aria-expanded={open('right')} onClick={() => toggle('right')}>Widgets</button>
      </div>
      <TimerStage at={ctx.at} scr={ctx.scr} timer={ctx.timer} records={records} />
    </div>
    {side('right', 'Widgets', <WidgetColumn ctx={ctx} />)}
    {drawer && <div className="shade" onClick={() => setDrawer(null)} />}
  </div>);
}
