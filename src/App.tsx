import { useEffect, useRef, useState } from 'react';
import { AppProvider, useApp } from './store/AppStore';
import { useScramble } from './hooks/useScramble';
import { useSmartCube } from './hooks/useSmartCube';
import { useSmartTimer } from './hooks/useSmartTimer';
import { useRoom } from './hooks/useRoom';
import { useTraining } from './hooks/useTraining';
import { EVENTS, usesSmartCube } from './services/scrambles';
import { battleRound } from './lib/battle';
import { BattleBar } from './components/BattleBar';
import type { CubeUpdate } from './hooks/useSmartCube';
import { TimerView } from './views/TimerView'; import { StatsView } from './views/StatsView'; import { HistoryView } from './views/HistoryView';
import { DevicesView } from './views/DevicesView'; import { BattlesView } from './views/BattlesView'; import { SettingsView } from './views/SettingsView';
const NAV = [['timer', 'Timer'], ['battles', 'Battles'], ['stats', 'Estatísticas'], ['hist', 'Histórico'], ['dev', 'Smart Devices'], ['cfg', 'Perfil']] as const;
type V = (typeof NAV)[number][0];
function Shell() {
  const a = useApp(); const [view, setView] = useState<V>('timer');
  const trainable = usesSmartCube(a.session.event);
  const room = useRoom(a.set.serverUrl, a.set.name);
  const tRef = useRef<{ onCube(e: CubeUpdate): void; onGanStopped(ms: number): void } | null>(null);
  const cube = useSmartCube((e) => { room.forward(e); tRef.current?.onCube(e); });
  const timer = useSmartTimer((ms) => tRef.current?.onGanStopped(ms));
  const own = useScramble(a.session.event);
  // Durante uma rodada, o Timer usa o scramble da sala até existir um solve com ele; depois volta aos scrambles próprios.
  const battle = battleRound(room.room, room.me, a.sessions);
  const inRound = !!battle && !battle.sent && !battle.solve && battle.event === a.session.event;
  const scr = { ...own, ...(inRound ? { scramble: battle.scramble, loading: false, failed: false } : {}), locked: inRound };
  const playRound = () => {
    if (!battle) return;
    if (a.session.event !== battle.event) { const s = a.sessions.find((x) => x.event === battle.event); if (s) a.selectSession(s.id); else a.newSession('Battle ' + (EVENTS.find((e) => e.id === battle.event)?.label ?? battle.event), battle.event); }
    setView('timer');
  };
  const submitRound = () => { if (battle?.solve) void room.submit(battle.round, battle.solve.t, battle.solve.pen); };
  const manualRunning = useRef(false); // cronômetro manual em andamento: a medição é dele, não do cubo
  const ganScramble = useRef<string | null>(null); // scramble vigente quando o GAN Timer começou a contar
  useEffect(() => { if (timer.view.phase === 'running') ganScramble.current = scr.scramble; }, [timer.view.phase]); // eslint-disable-line
  const training = useTraining({ scramble: scr.scramble, trainable, cubeConnected: cube.status === 'connected', facelets: cube.facelets, timerConnected: timer.status === 'connected' && timer.reading, cubeAuto: !!a.set.cubeAuto, manualRunning, ganScramble,
    save: (t, s, src, mv) => a.addSolve(t, 0, s, { src, mv }), advance: () => void scr.advance() });
  tRef.current = training;
  return (<>
    <nav><div className="logo">CUBING</div>{NAV.map(([k, l]) => <button key={k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>{l}</button>)}</nav>
    <main>
      {view === 'timer' && battle && <BattleBar b={battle} event={a.session.event} onPlay={playRound} onSubmit={submitRound} onBack={() => setView('battles')} />}
      {view === 'timer' && <TimerView scr={scr} manualRunning={manualRunning} cube={{ connected: cube.status === 'connected', supported: trainable, facelets: cube.facelets, name: cube.name }} gan={{ view: timer.view, ref: timer.viewRef, warning: timer.warning }} training={training} />}
      {view === 'battles' && <BattlesView r={room} cube={cube} battle={battle} onPlay={playRound} onSubmit={submitRound} />}
      {view === 'stats' && <StatsView />}{view === 'hist' && <HistoryView />}
      {view === 'dev' && <DevicesView cube={cube} timer={timer} training={training} />}{view === 'cfg' && <SettingsView />}
    </main></>);
}
export default function App() { return <AppProvider><Shell /></AppProvider>; }
