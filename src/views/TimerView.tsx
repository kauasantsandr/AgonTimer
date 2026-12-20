import { useEffect, useRef, useState } from 'react';
import { useApp } from '../store/AppStore';
import { useTimer } from '../hooks/useTimer';
import { fmt, fmtSolve } from '../lib/format';
import { parseTime } from '../lib/parseTime';
import { ao } from '../lib/stats';
import { CubeView } from '../cube/CubeView';
import { SessionBar } from '../components/SessionBar';
import { EVENTS } from '../services/scrambles';
import type { Penalty } from '../types';
import type { useScramble } from '../hooks/useScramble';
import type { Training } from '../hooks/useTraining';
import type { GanTimerView } from '../services/gan/timerState';
import { ScrambleTrack } from '../components/ScrambleTrack';

export interface CubeLive { connected: boolean; /** a modalidade atual aceita Smart Cube (3x3) */ supported: boolean; facelets: string; name?: string }
const GAN_LABEL: Record<string, string> = {
  hands_on: 'GAN Timer: mãos no timer', get_set: 'GAN Timer: pronto, solte as mãos',
  running: 'GAN Timer: cronometrando', stopped: 'GAN Timer: tempo registrado',
  hands_off: 'GAN Timer: mãos removidas cedo',
};

export function TimerView({ scr, manualRunning, cube, gan, training }: { scr: ReturnType<typeof useScramble> & { /** scramble definido pela sala: não pode ser trocado */ locked: boolean }; manualRunning: { current: boolean }; cube: CubeLive; gan: { view: GanTimerView; ref: { current: GanTimerView }; warning?: string }; training: Training }) {
  const a = useApp(); const disp = useRef<HTMLDivElement>(null);
  const solves = a.session.solves, last = solves[solves.length - 1];
  const ev = EVENTS.find((e) => e.id === a.session.event)!;
  const used = useRef(''); // scramble vigente no início: um que chegue durante o solve não pode ser gravado nele
  const t = useTimer({ insp: a.set.insp, hold: a.set.hold, onFinish: (ms: number, pen: Penalty) => {
    a.addSolve(ms, pen, used.current);
    void scr.advance();
  } }, disp, gan.ref);
  useEffect(() => {
    if (t.state === 'inspect' || t.state === 'run') used.current = scr.scramble;
    manualRunning.current = t.state === 'run';
    return () => { manualRunning.current = false; };
  }, [t.state]); // eslint-disable-line

  const typingRef = useRef(false); typingRef.current = a.set.entry === 'type' && t.state === 'idle';

  useEffect(() => {
    const kd = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || /INPUT|SELECT|TEXTAREA|BUTTON/.test((e.target as HTMLElement).tagName)) return;
      e.preventDefault();
      if (gan.view.phase !== 'disconnected') return;
      if (!e.repeat && !typingRef.current) t.down(e.timeStamp);
    };
    const ku = (e: KeyboardEvent) => { if (e.code === 'Space' && gan.view.phase === 'disconnected') t.up(e.timeStamp); };
    addEventListener('keydown', kd); addEventListener('keyup', ku);
    return () => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); };
  }, [t.down, t.up, gan.view.phase]);

  const stop = (e: React.PointerEvent) => e.stopPropagation();
  const ganRunning = gan.view.phase === 'running';
  const manualEnabled = gan.view.phase === 'disconnected';
  const typing = manualEnabled && a.set.entry === 'type' && t.state === 'idle';
  const live = cube.connected && cube.supported;
  const [text, setText] = useState(''); const parsed = parseTime(text);
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (parsed == null) return; a.addSolve(parsed, 0, scr.scramble, { src: 'manual' }); setText(''); void scr.advance(); };
  // Sem o blur, a barra de espaço acionaria o botão de novo em vez do cronômetro.
  const click = (f: () => void) => (e: React.MouseEvent<HTMLButtonElement>) => { e.currentTarget.blur(); f(); };
  const manualPointerDown = (e: React.PointerEvent) => { if (manualEnabled && !typing) t.down(e.timeStamp); };
  const manualPointerUp = (e: React.PointerEvent) => { if (manualEnabled && !typing) t.up(e.timeStamp); };
  return (<div className="split">
    <div className="timer" onPointerDown={manualPointerDown} onPointerUp={manualPointerUp}>
      <div onPointerDown={stop} onPointerUp={stop}>
        <ScrambleTrack t={training} plain={scr.loading ? 'gerando scramble…' : scr.failed ? 'Não foi possível gerar o scramble. Tente “Novo scramble”.' : scr.scramble} />
        {!scr.locked && <div className="row" style={{ justifyContent: 'center', marginTop: -22, marginBottom: 22 }}>
          <button className="btn" disabled={!scr.hasPrev || scr.loading} onClick={click(scr.prev)}>← anterior</button>
          <button className="btn" disabled={scr.loading} onClick={click(scr.next)}>Novo scramble</button>
        </div>}
      </div>
      <div id="disp" ref={disp} style={{ display: typing ? 'none' : undefined }}>0.00</div>
      {typing && <form onSubmit={submit} className="typed" onPointerDown={stop} onPointerUp={stop}>
        <input autoFocus aria-label="Tempo" inputMode="decimal" autoComplete="off" placeholder="0.00" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn" disabled={parsed == null}>Salvar{parsed != null ? ' ' + fmt(parsed) : ''}</button>
      </form>}
      <div className="hint">{typing ? 'Digite o tempo e tecle Enter: 1234 = 12.34 · 10234 = 1:02.34' : manualEnabled ? `Espaço: ${a.set.insp ? 'inspeção 15s → segure e solte para iniciar' : 'segure e solte para iniciar'} · clique nos controles abaixo` : 'GAN Smart Timer conectado: use o timer físico para iniciar e parar'}</div>
      {gan.warning && <div className="note" style={{ margin: '10px 0 0' }}>{gan.warning}</div>}
      {GAN_LABEL[gan.view.phase] && <div className="hint" style={{ marginTop: 6 }}>{GAN_LABEL[gan.view.phase]}</div>}
      <div className="row" style={{ justifyContent: 'center', marginTop: 18 }} onPointerDown={stop} onPointerUp={stop}>
        {manualEnabled && t.state === 'idle' && <select aria-label="Entrada de tempo" value={a.set.entry ?? 'keys'} onChange={(e) => { e.currentTarget.blur(); a.patchSettings({ entry: e.target.value as 'keys' | 'type' }); }}><option value="keys">Cronômetro</option><option value="type">Digitar tempo</option></select>}
        {!typing && <button className="btn" onClick={t.toggle} disabled={!manualEnabled || ganRunning}>{manualEnabled ? (t.state === 'run' ? 'Parar cronômetro' : 'Iniciar cronômetro') : 'GAN Smart Timer conectado'}</button>}
        {last && <><button className="btn" onClick={() => a.patchSolve(last.id, { pen: last.pen === 2 ? 0 : 2 })}>+2</button>
          <button className="btn" onClick={() => a.patchSolve(last.id, { pen: last.pen === 'DNF' ? 0 : 'DNF' })}>DNF</button>
          <button className="btn" onClick={() => a.removeSolve(last.id)}>excluir</button><span className="tag">último: {fmtSolve(last)}</span></>}
        {a.trash && <button className="btn" onClick={a.restore}>restaurar</button>}
      </div>
    </div>
    <div>
      <div style={{ marginBottom: 10 }}><SessionBar events /></div>
      {live ? <CubeView facelets={cube.facelets} /> : cube.supported ? <div className="note">Conecte seu Smart Cube na seção Smart Devices para acompanhar o cubo e seguir o scramble passo a passo.</div> : cube.connected && <div className="note">O Smart Cube funciona apenas nas modalidades com cubo 3x3.</div>}
      <div className="hint">{cube.supported && (live ? `Smart Cube ao vivo${cube.name ? ' · ' + cube.name : ''} · ` : 'Smart Cube não conectado · ')}{ev.label} · {solves.length} solves · Ao5 {fmt(ao(solves, 5))} · Ao12 {fmt(ao(solves, 12))}</div>
    </div>
  </div>);
}
