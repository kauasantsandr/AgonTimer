import { useCallback, useRef, useState } from 'react';
import { connectTimer, type TimerEvent } from '../services/gan/timer';
import { INITIAL, reduceTimer, type GanTimerView } from '../services/gan/timerState';
/** GAN Smart Timer / Halo: estados reais do dispositivo e tempo final exato (ms) medido por ele. */
export function useSmartTimer(onStopped: (ms: number) => void) {
  const [status, setStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected'); const [error, setError] = useState<string>();
  const [view, setView] = useState<GanTimerView>(INITIAL); const viewRef = useRef<GanTimerView>(INITIAL); const [lost, setLost] = useState(false);
  const link = useRef<{ disconnect(): void } | null>(null); const cb = useRef(onStopped); cb.current = onStopped; const wanted = useRef(false);
  const apply = (e: TimerEvent) => {
    const r = reduceTimer(viewRef.current, e, performance.now()); viewRef.current = r.view; setView(r.view);
    if (r.save != null) cb.current(r.save);
    if (e.type === 'state' && e.state === 'disconnect') { setStatus('disconnected'); link.current = null; setLost(wanted.current); wanted.current = false; }
  };
  const connect = useCallback(async () => {
    setError(undefined); setLost(false); setStatus('connecting');
    try { link.current = await connectTimer(apply); wanted.current = true; viewRef.current = { ...INITIAL, phase: 'idle' }; setView(viewRef.current); setStatus('connected'); }
    catch (e: any) { setStatus('disconnected'); setError(e?.message ?? String(e)); }
  }, []); // eslint-disable-line
  const disconnect = () => { wanted.current = false; link.current?.disconnect(); link.current = null; viewRef.current = INITIAL; setView(INITIAL); setStatus('disconnected'); setLost(false); };
  return { status, view, viewRef, error, lost, connect, disconnect };
}
