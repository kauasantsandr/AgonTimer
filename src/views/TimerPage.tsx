import { tl } from '../lib/i18n';
import { useEffect, useState, type ReactNode } from 'react';
import { useApp } from '../store/AppStore';
import { SessionPanel } from '../panels/SessionPanel';
import { MethodBar, TimerStage } from '../timer/TimerStage';
import { PhoneFoot } from '../timer/PhoneFoot';
import { WidgetTray } from '../widgets/WidgetTray';
import type { WidgetCtx } from '../widgets/registry';
import { Icon } from '../components/Icon';
import { PARTS, isHidden } from '../timer/hide';
import type { NewRecord } from '../lib/records';
import { isNarrow as narrow, useNarrow } from '../hooks/useNarrow';
import { trayOf } from '../lib/look';
import { soloSolve, wideSolve } from '../timer/smart';
type Side = 'left' | 'right';
/** Página do timer: sessão ao lado, cronômetro no centro e a bandeja de widgets, nas posições escolhidas em Ajustes, Aparência. */
export function TimerPage({ ctx, bar, records }: { ctx: WidgetCtx; bar: ReactNode; records: NewRecord[] }) {
  const a = useApp(), { set } = a; const [drawer, setDrawer] = useState<Side | null>(null);
  // Durante a solve, some só o que a pessoa escolheu em Ajustes; cada widget cuida de si (WidgetTray).
  const hide = ctx.at.running ? PARTS.map((p) => p.id).filter((id) => isHidden(a.eff, id)).join(' ') : '';
  useEffect(() => { // Esc fecha a gaveta
    if (!drawer) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('dialog[open]')) setDrawer(null); }, wide = () => { if (!narrow()) setDrawer(null); };
    addEventListener('keydown', k); addEventListener('resize', wide); return () => { removeEventListener('keydown', k); removeEventListener('resize', wide); };
  }, [drawer]);
  const toggle = (s: Side) => (narrow() ? setDrawer(drawer === s ? null : s) : a.patchSettings({ [s]: set[s] === false }));
  const open = (s: Side) => (narrow() ? drawer === s : set[s] !== false);
  const side = (s: Side, cls: string, label: string, body: ReactNode) => (<aside id={`side-${s}`} className={`${cls}${drawer === s ? ' shown' : ''}`} data-closed={set[s] === false || undefined} aria-label={label}>
    <button className="btn drawer-x" onClick={() => setDrawer(null)}>{tl`Fechar`}</button>{body}</aside>);
  const flip = (s: Side, label: string, icon: 'left' | 'tray') => <button className={`btn flat flip-${s}`} aria-label={label} aria-controls={`side-${s}`} aria-expanded={open(s)} title={`${open(s) ? tl`Esconder` : tl`Mostrar`} ${label.toLowerCase()}`} onClick={() => toggle(s)}><Icon name={icon} /><span className="lg">{label}</span></button>;
  const solo = soloSolve(a.set, ctx.at, ctx.cube.status === 'connected'), wide = !solo && wideSolve(a.eff, ctx.at, a.session.event, ctx.cube.status === 'connected'), small = useNarrow(), at = small ? 'left' : set.look?.side ?? 'left', pos = trayOf(set.look), right = at === 'right', flat = at === 'top' || at === 'bottom';
  const align = set.look?.trayAt ?? (pos === 'left' || pos === 'right' ? 'start' : 'center');
  const session = side('left', flat ? `side flat at-${at}` : right ? 'side on-right' : 'side', tl`Sessão`, <SessionPanel onStats={ctx.openStats} compact={flat} />), tray = side('right', `tray at-${pos} al-${align}`, 'Widgets', <WidgetTray ctx={ctx} />);
  /** Faixa de cima ou de baixo: com a sessão e os widgets no mesmo lugar, eles dividem a linha. */
  const band = (p: 'top' | 'bottom') => { const s = at === p, t = pos === p; return s && t ? <div className={`dock at-${p}`}>{session}{tray}</div> : s ? session : t ? tray : null; };
  return (<div data-center={set.look?.center ?? 'screen'} className="page" data-hide={hide || undefined} data-solo={solo || undefined} data-wide={wide || undefined}>
    {pos === 'left' && tray}{at === 'left' && session}
    <div className="mid">
      <div className="mid-bar">{right ? flip('right', 'Widgets', 'tray') : flip('left', tl`Sessão`, 'left')}{small && <MethodBar at={ctx.at} />}{right ? flip('left', tl`Sessão`, 'left') : flip('right', 'Widgets', 'tray')}</div>
      {bar}{band('top')}
      <TimerStage at={ctx.at} scr={ctx.scr} timer={ctx.timer} cube={ctx.cube} records={records} solo={solo} wide={wide} onPanel={(p) => toggle(p === 'session' ? 'left' : 'right')} />
      {small && <PhoneFoot ctx={ctx} />}
      {band('bottom')}
    </div>
    {right && session}{pos === 'right' && tray}
    {drawer && <div className="shade" onClick={() => setDrawer(null)} />}
  </div>);
}
