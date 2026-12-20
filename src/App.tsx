import { useEffect, useRef, useState } from 'react';
import { AppProvider, useApp } from './store/AppStore';
import { useScramble } from './hooks/useScramble';
import { useSmartCube } from './hooks/useSmartCube';
import { useSmartTimer } from './hooks/useSmartTimer';
import { useRoom } from './hooks/useRoom';
import { useTraining } from './hooks/useTraining';
import { usesSmartCube } from './services/scrambles';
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
  const scr = useScramble(a.session.event);
  const manualRunning = useRef(false); // cronômetro manual em andamento: a medição é dele, não do cubo
  const ganScramble = useRef<string | null>(null); // scramble vigente quando o GAN Timer começou a contar
  useEffect(() => { if (timer.view.phase === 'running') ganScramble.current = scr.scramble; }, [timer.view.phase]); // eslint-disable-line
  const training = useTraining({ scramble: scr.scramble, trainable, cubeConnected: cube.status === 'connected', facelets: cube.facelets, timerConnected: timer.status === 'connected', cubeAuto: !!a.set.cubeAuto, manualRunning, ganScramble,
    save: (t, s, src, mv) => a.addSolve(t, 0, s, { src, mv }), advance: () => void scr.advance() });
  tRef.current = training;
  return (<>
    <nav><div className="logo">CUBING</div>{NAV.map(([k, l]) => <button key={k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>{l}</button>)}</nav>
    <main>
      {view === 'timer' && <TimerView scr={scr} manualRunning={manualRunning} cube={{ connected: cube.status === 'connected', supported: trainable, facelets: cube.facelets, name: cube.name }} gan={{ view: timer.view, ref: timer.viewRef }} training={training} />}
      {view === 'battles' && <BattlesView r={room} cube={cube} />}
      {view === 'stats' && <StatsView />}{view === 'hist' && <HistoryView />}
      {view === 'dev' && <DevicesView cube={cube} timer={timer} training={training} />}{view === 'cfg' && <SettingsView />}
    </main></>);
}
export default function App() { return <AppProvider><Shell /></AppProvider>; }
