import { tl } from './lib/i18n';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MethodBar } from './timer/TimerStage';
import { useNarrow, useTouch } from './hooks/useNarrow';
import { GestureTour, tourSeen } from './timer/GestureTour';
import { useWakeLock } from './hooks/useWakeLock';
import { AppProvider, useApp } from './store/AppStore';
import { useScramble } from './hooks/useScramble';
import { useLegs } from './hooks/useLegs';
import { relayOf } from './lib/relay';
import { useSmartCube } from './hooks/useSmartCube';
import { useSmartTimer } from './hooks/useSmartTimer';
import { useCableTimer } from './hooks/useCableTimer';
import { useRoom } from './hooks/useRoom';
import { useAttempt, type Attempt, type Scr } from './hooks/useAttempt';
import { usesSmartCube } from './services/scrambles';
import { battleRound } from './lib/battle';
import { BATTLES } from './lib/features';
import { BattleBar } from './components/BattleBar';
import { TimerPage } from './views/TimerPage';
import { lazyView } from './lib/lazyView';
import { useDriveSync } from './hooks/useDriveSync';
import { SyncButton } from './components/SyncButton';
import { useFeedback } from './hooks/useFeedback';
import { newRecords } from './lib/records';
import { metric } from './lib/result';
import { isHidden } from './timer/hide';
import { soloSolve } from './timer/smart';
import { Icon, type IconName } from './components/Icon';
import type { CubeUpdate } from './hooks/useSmartCube';
// Páginas e janelas que não aparecem na abertura.
const StatsView = lazyView(() => import('./views/StatsView').then((m) => m.StatsView)), DevicesView = lazyView(() => import('./views/DevicesView').then((m) => m.DevicesView)), TrainView = lazyView(() => import('./views/TrainView').then((m) => m.TrainView));
const BattlesView = lazyView(() => import('./views/BattlesView').then((m) => m.BattlesView)), SettingsDialog = lazyView(() => import('./settings/SettingsDialog').then((m) => m.SettingsDialog));
type V = 'timer' | 'battles' | 'stats' | 'train' | 'dev';
/**
 * Aqui vivem as conexões (cubo, timer, sala) e a tentativa em andamento: as páginas só as exibem, então trocar de página não derruba nada.
 */
function Shell() {
  const a = useApp(); const [view, setView] = useState<V>('timer'), [cfg, setCfg] = useState<string | null>(null), [kase, setKase] = useState<string | null>(null);
  // Na página Treinar, os giros são do treino: a tentativa do timer deixa de seguir o cubo, para nenhuma solve começar sozinha.
  const [drilling, setDrilling] = useState(false), drill = useRef<((e: CubeUpdate) => void) | null>(null);
  const trainable = usesSmartCube(a.session.event) && !drilling;
  const room = useRoom(a.set.serverUrl, a.set.name);
  const attempt = useRef<Attempt | null>(null);
  const cube = useSmartCube((e) => { room.forward(e); attempt.current?.onCube(e); drill.current?.(e); });
  const smart = useSmartTimer((e) => attempt.current?.onDevice('gan', e)), cable = useCableTimer((e) => attempt.current?.onDevice('p2', e));
  const own = useScramble(a.session.event, relayOf(a.session));
  // Durante uma rodada, o Timer usa o scramble da sala até existir um solve com ele; depois volta aos scrambles próprios.
  const battle = useMemo(() => battleRound(room.room, room.me, a.sessions), [room.room, room.me, a.sessions]);
  const inRound = !!battle && !battle.sent && !battle.solve && battle.event === a.session.event;
  const scr: Scr = useLegs(a.session.event, { ...own, ...(inRound ? { scramble: battle.scramble, loading: false, failed: false, fixed: null } : {}), locked: inRound });
  const at = useAttempt({ app: a, scr, trainable, cube: { connected: cube.status === 'connected', facelets: cube.facelets, sync: cube.sync, request: cube.resync }, ganReady: smart.status === 'connected' && smart.reading, cableReady: cable.status === 'connected' && cable.reading });
  /** O timer externo desta sessão. */ const timer = at.device === 'p2' ? cable : smart;
  attempt.current = at;
  useWakeLock(view === 'timer' || view === 'train'); // com cubo ou Smart Timer ninguém toca na tela, e ela apagaria no meio da solve
  const resting = at.core.phase === 'idle' || at.core.phase === 'done'; useEffect(() => { if (view !== 'train') setDrilling(false); else if (resting) setDrilling(true); }, [view, resting]);
  const records = useMemo(() => (at.lastId && a.eff.pb !== false ? newRecords(a.sessions, at.lastId, metric, a.eff.pbOf) : []), [a.sessions, at.lastId, a.eff.pb, a.eff.pbOf]);
  const sync = useDriveSync(a, at.core.phase !== 'idle' && at.core.phase !== 'done');
  useFeedback(at.core, a.eff, records.length ? at.lastId : null);
  const playRound = () => { if (battle) { a.goToEvent(battle.event); setView('timer'); } };
  const submitRound = () => { if (battle?.solve) void room.submit(battle.round, battle.solve.t, battle.solve.pen); };
  const nav = (v: V, label: string, icon: IconName, extra?: React.ReactNode) => <button className={view === v ? 'on' : ''} title={label} aria-label={label} aria-current={view === v ? 'page' : undefined} onClick={() => { if (v === 'train') setKase(null); setView(v); }}><Icon name={icon} /><span className="nl">{label}</span>{extra}</button>;
  const small = useNarrow(), touch = useTouch(), [tour, setTour] = useState(() => !tourSeen());
  const linked = [cube, smart, cable].some((d) => d.status === 'connected'), trouble = cube.lost || [smart, cable].some((d) => d.lost || (d.status === 'connected' && !d.reading));
  const away = view !== 'timer' && (at.running || at.core.phase === 'inspecting' || at.core.review != null);
  return (<>
    <nav aria-label={tl`Principal`} data-gone={(view === 'timer' && at.running && (isHidden(a.eff, 'nav') || soloSolve(a.set, at, cube.status === 'connected'))) || undefined}><div className="logo">AgonTimer</div>
      <div className="modes">{nav('timer', 'Timer', 'timer')}{nav('stats', tl`Estatísticas`, 'stats')}{nav('train', tl`Treinar`, 'train')}{BATTLES && nav('battles', 'Online Battle', 'battle', room.room && <span className="dot" data-on="on" title={tl`Na sala ${room.room.code}`} />)}</div>
      {away && <button className="resume" onClick={() => setView('timer')}>{tl`${at.running ? tl`Solve em andamento` : at.core.review ? tl`Solve a confirmar` : tl`Inspeção em andamento`}: voltar`}</button>}
      {/* no computador, o método fica no cabeçalho, para o scramble subir; na tela pequena, na barra do timer */}
      {view === 'timer' && !small && <div className="nav-method" data-gone={(at.running && isHidden(a.eff, 'bar')) || undefined}><MethodBar at={at} /></div>}
      <div className="tools">{sync.on && <SyncButton sync={sync} />}{nav('dev', tl`Dispositivos`, 'devices', (trouble || linked) && <span className="dot" data-on={trouble ? 'bad' : 'on'} />)}<button aria-haspopup="dialog" aria-label={tl`Ajustes`} disabled={at.running} title={at.running ? tl`Termine a solve para abrir os ajustes` : tl`Ajustes`} onClick={() => setCfg('timer')}><Icon name="settings" /><span className="nl">{tl`Ajustes`}</span></button><button className="nav-guide" aria-haspopup="dialog" aria-label={tl`Guia de uso`} title={tl`Guia de uso`} disabled={at.running} onClick={() => setCfg('guide')}><span className="q">?</span></button></div></nav>
    {view === 'timer' ? <TimerPage ctx={{ at, scr, cube, timer, openDevices: () => setView('dev'), openStats: () => setView('stats') }} records={records}
      bar={battle ? <BattleBar b={battle} event={a.session.event} onPlay={playRound} onSubmit={submitRound} onBack={() => setView('battles')} /> : null} />
      : <main>
        {view === 'battles' && <BattlesView r={room} cube={cube} battle={battle} onPlay={playRound} onSubmit={submitRound} />}
        {view === 'stats' && <StatsView onTrain={(id) => { setKase(id); setView('train'); }} />}
        {view === 'train' && <TrainView cube={cube} input={drill} ready={drilling} first={kase} />}
        {view === 'dev' && <DevicesView cube={cube} timer={smart} cable={cable} training={at.training} />}
      </main>}
    {tour && touch && resting && view === 'timer' && <GestureTour first onClose={() => setTour(false)} />}
    {cfg && <SettingsDialog sync={sync} first={cfg} onClose={() => setCfg(null)} />}
    {a.trash && ('all' in a.trash ? <Undo key="all" ms={60000} label={tl`Solves excluídos`} onUndo={a.restore} onClose={a.dropTrash} /> : <Undo key={'session' in a.trash ? a.trash.session.id : a.trash.solve.id} label={'session' in a.trash ? tl`Sessão "${a.trash.session.name}" excluída` : tl`Solve ${metric(a.sessions.find((s) => s.id === (a.trash as { sid: string }).sid)?.event ?? a.session.event).solve(a.trash.solve)} excluído`} onUndo={a.restore} onClose={a.dropTrash} />)}
  </>);
}
function Undo({ label, ms = 12000, onUndo, onClose }: { label: string; ms?: number; onUndo(): void; onClose(): void }) {
  const close = useRef(onClose); close.current = onClose;
  useEffect(() => { const t = setTimeout(() => close.current(), ms); return () => clearTimeout(t); }, []);
  return <div className="toast" role="status"><span>{label}</span><button className="btn" onClick={onUndo}>{tl`Desfazer`}</button><button className="icon" aria-label={tl`Dispensar`} onClick={onClose}>✕</button></div>;
}
export default function App() { return <AppProvider><Shell /></AppProvider>; }
