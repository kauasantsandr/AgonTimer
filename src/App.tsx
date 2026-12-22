import { useEffect, useMemo, useRef, useState } from 'react';
import { AppProvider, useApp } from './store/AppStore';
import { useScramble } from './hooks/useScramble';
import { useSmartCube } from './hooks/useSmartCube';
import { useSmartTimer } from './hooks/useSmartTimer';
import { useRoom } from './hooks/useRoom';
import { useAttempt, type Attempt, type Scr } from './hooks/useAttempt';
import { usesSmartCube } from './services/scrambles';
import { battleRound } from './lib/battle';
import { BATTLES } from './lib/features';
import { BattleBar } from './components/BattleBar';
import { TimerPage } from './views/TimerPage';
import { StatsView } from './views/StatsView';
import { DevicesView } from './views/DevicesView';
import { BattlesView } from './views/BattlesView';
import { SettingsDialog } from './settings/SettingsDialog';
import { useDriveSync } from './hooks/useDriveSync';
import { SyncButton } from './components/SyncButton';
import { useFeedback } from './hooks/useFeedback';
import { newRecords } from './lib/records';
import { metric } from './lib/result';
import { isHidden } from './timer/hide';
type V = 'timer' | 'battles' | 'stats' | 'dev';
/**
 * Aqui vivem as conexões (cubo, timer, sala) e a tentativa em andamento: as páginas só as exibem, então trocar de página não derruba nada.
 */
function Shell() {
  const a = useApp(); const [view, setView] = useState<V>('timer'), [cfg, setCfg] = useState(false);
  const trainable = usesSmartCube(a.session.event);
  const room = useRoom(a.set.serverUrl, a.set.name);
  const attempt = useRef<Attempt | null>(null);
  const cube = useSmartCube((e) => { room.forward(e); attempt.current?.onCube(e); });
  const timer = useSmartTimer((e) => attempt.current?.onGan(e));
  const own = useScramble(a.session.event);
  // Durante uma rodada, o Timer usa o scramble da sala até existir um solve com ele; depois volta aos scrambles próprios.
  const battle = useMemo(() => battleRound(room.room, room.me, a.sessions), [room.room, room.me, a.sessions]);
  const inRound = !!battle && !battle.sent && !battle.solve && battle.event === a.session.event;
  const scr: Scr = { ...own, ...(inRound ? { scramble: battle.scramble, loading: false, failed: false, fixed: null } : {}), locked: inRound };
  const at = useAttempt({ app: a, scr, trainable, cube: { connected: cube.status === 'connected', facelets: cube.facelets, sync: cube.sync, request: cube.resync }, ganReady: timer.status === 'connected' && timer.reading });
  attempt.current = at;
  const records = useMemo(() => (at.lastId && a.eff.pb !== false ? newRecords(a.sessions, at.lastId, metric) : []), [a.sessions, at.lastId, a.eff.pb]);
  const sync = useDriveSync(a, at.core.phase !== 'idle' && at.core.phase !== 'done');
  useFeedback(at.core, a.eff, records.length ? at.lastId : null);
  const playRound = () => { if (battle) { a.goToEvent(battle.event); setView('timer'); } };
  const submitRound = () => { if (battle?.solve) void room.submit(battle.round, battle.solve.t, battle.solve.pen); };
  const nav = (v: V, label: string, extra?: React.ReactNode, short?: string) => <button className={view === v ? 'on' : ''} aria-current={view === v ? 'page' : undefined} onClick={() => setView(v)}>{extra}{short ? <><span className="lg">{label}</span><span className="sm">{short}</span></> : label}</button>;
  const linked = cube.status === 'connected' || timer.status === 'connected', trouble = cube.lost || timer.lost || (timer.status === 'connected' && !timer.reading);
  const away = view !== 'timer' && (at.running || at.core.phase === 'inspecting' || at.core.review != null);
  return (<>
    <nav aria-label="Principal" data-gone={(view === 'timer' && at.running && isHidden(a.eff, 'nav')) || undefined}><div className="logo">AgonTimer</div>
      <div className="modes">{nav('timer', 'Timer')}{BATTLES && nav('battles', 'Online Battle', room.room && <span className="dot" data-on="on" title={`Na sala ${room.room.code}`} />, 'Battle')}</div>
      {away && <button className="resume" onClick={() => setView('timer')}>{at.running ? 'Solve em andamento' : at.core.review ? 'Solve a confirmar' : 'Inspeção em andamento'}: voltar</button>}
      <div className="tools">{sync.on && <SyncButton sync={sync} />}{nav('dev', 'Dispositivos', <span className="dot" data-on={trouble ? 'bad' : linked ? 'on' : 'off'} />)}<button aria-haspopup="dialog" disabled={at.running} title={at.running ? 'Termine a solve para abrir os ajustes' : undefined} onClick={() => setCfg(true)}>Ajustes</button></div></nav>
    {view === 'timer' ? <TimerPage ctx={{ at, scr, cube, timer, openDevices: () => setView('dev') }} records={records} onStats={goStats}
      bar={battle ? <BattleBar b={battle} event={a.session.event} onPlay={playRound} onSubmit={submitRound} onBack={() => setView('battles')} /> : null} />
      : <main>
        {view === 'battles' && <BattlesView r={room} cube={cube} battle={battle} onPlay={playRound} onSubmit={submitRound} />}
        {view === 'stats' && <StatsView onBack={() => setView('timer')} />}
        {view === 'dev' && <DevicesView cube={cube} timer={timer} training={at.training} />}
      </main>}
    {cfg && <SettingsDialog sync={sync} onClose={() => setCfg(false)} />}
    {a.trash && <Undo key={'session' in a.trash ? a.trash.session.id : a.trash.solve.id} label={'session' in a.trash ? `Sessão "${a.trash.session.name}" excluída` : `Solve ${metric(a.sessions.find((s) => s.id === (a.trash as { sid: string }).sid)?.event ?? a.session.event).solve(a.trash.solve)} excluído`} onUndo={a.restore} onClose={a.dropTrash} />}
  </>);
  function goStats() { setView('stats'); }
}
function Undo({ label, onUndo, onClose }: { label: string; onUndo(): void; onClose(): void }) {
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => { const t = setTimeout(() => close.current(), 12000); return () => clearTimeout(t); }, []);
  return <div className="toast" role="status"><span>{label}</span><button className="btn" onClick={onUndo}>Desfazer</button><button className="icon" aria-label="Dispensar" onClick={onClose}>✕</button></div>;
}
export default function App() { return <AppProvider><Shell /></AppProvider>; }
