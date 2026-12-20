import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { Penalty } from '../types';
import type { GanTimerView } from '../services/gan/timerState';
import { fmt } from '../lib/format';
export type TimerState = 'idle' | 'hold' | 'inspect' | 'run';
interface Opts { insp: boolean; hold: number; onFinish(ms: number, pen: Penalty): void }
/** Máquina de estados do timer. Usa performance.now()/event.timeStamp (alta resolução) e rAF só para desenhar — nunca setInterval. */
export function useTimer({ insp, hold, onFinish }: Opts, disp: RefObject<HTMLElement | null>, ext?: RefObject<GanTimerView>) {
  const [state, setState] = useState<TimerState>('idle'); const [ready, setReady] = useState(false);
  const r = useRef({ st: 'idle' as TimerState, prev: 'idle' as TimerState, holdAt: 0, t0: 0, inspAt: 0 });
  const cb = useRef(onFinish); cb.current = onFinish;
  const set = (s: TimerState) => { r.current.st = s; setState(s); };
  const finish = (ms: number) => {
    const { inspAt } = r.current; let pen: Penalty = 0;
    if (inspAt) { const d = (r.current.t0 - inspAt) / 1000; pen = d > 17 ? 'DNF' : d > 15 ? 2 : 0; }
    r.current.inspAt = 0; set('idle'); cb.current(ms, pen);
  };
  const down = useCallback((ts: number) => {
    const c = r.current;
    if (c.st === 'run') return finish(ts - c.t0);
    if (c.st === 'idle' || c.st === 'inspect') { c.prev = c.st; c.holdAt = ts; set('hold'); }
  }, []); // eslint-disable-line
  const up = useCallback((ts: number) => {
    const c = r.current; if (c.st !== 'hold') return;
    if (c.prev === 'idle' && insp) { c.inspAt = ts; set('inspect'); }
    else if (ts - c.holdAt >= hold) { c.t0 = ts; set('run'); }
    else set(c.prev);
  }, [insp, hold]);
  const startNow = useCallback(() => {
    const c = r.current;
    if (c.st === 'run') return;
    c.inspAt = 0; c.t0 = performance.now(); set('run');
  }, []);
  const stopNow = useCallback(() => {
    const c = r.current; if (c.st === 'run') finish(performance.now() - c.t0);
  }, []);
  const toggle = useCallback(() => {
    if (r.current.st === 'run') stopNow(); else startNow();
  }, [startNow, stopNow]);
  /** Inicia o timer a partir de um dispositivo externo (GAN Smart Timer). */
  const external = useCallback((ms: number) => { cb.current(ms, 0); }, []);
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      const c = r.current, now = performance.now(), el = disp.current;
      if (el) {
        if (c.st === 'run') { el.textContent = fmt(now - c.t0); el.style.color = ''; }
        else if (c.st === 'inspect') {
          const rem = 15 - (now - c.inspAt) / 1000;
          el.textContent = rem >= 0 ? String(Math.ceil(rem)) : rem > -2 ? '+2' : 'DNF';
          el.style.color = rem < -2 ? 'var(--bad)' : rem < 3 ? 'var(--warn)' : '';
          if (rem < -2) { c.inspAt = 0; set('idle'); cb.current(0, 'DNF'); } // inspeção estourou: DNF
        } else if (c.st === 'hold') { const ok = now - c.holdAt >= hold || (c.prev === 'idle' && insp); el.style.color = ok ? 'var(--ok)' : 'var(--bad)'; setReady((p) => (p === ok ? p : ok)); }
        else {
          const g = ext?.current; // GAN Smart Timer sincroniza o cronômetro virtual
          if (g?.phase === 'running') { el.textContent = fmt(now - g.t0); el.style.color = ''; }
          else if (g?.phase === 'stopped' && g.ms != null) { el.textContent = fmt(g.ms); el.style.color = ''; }
          else if (g?.phase === 'hands_on') el.style.color = 'var(--bad)';
          else if (g?.phase === 'get_set') { el.textContent = '0.00'; el.style.color = 'var(--ok)'; }
          else el.style.color = '';
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw); return () => cancelAnimationFrame(raf);
  }, [disp, hold, insp]);
  return { state, ready, down, up, startNow, stopNow, toggle, external };
}
