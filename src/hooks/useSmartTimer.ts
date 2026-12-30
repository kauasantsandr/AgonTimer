import { tl } from '../lib/i18n';
import { useCallback, useRef, useState } from 'react';
import { connectTimer, type TimerEvent } from '../services/gan/timer';
import { BluetoothOffError, type NeedsFlag } from '../services/gan/bluetooth';
import { timerModel } from '../services/gan/models';
import { INITIAL, reduceTimer, type GanPhase, type GanTimerView } from '../services/gan/timerState';
/** GAN Smart Timer / Halo: estados reais do dispositivo e tempo final exato (ms) medido por ele. */
export function useSmartTimer(onEvent: (e: { phase: GanPhase; /** tempo final, uma única vez por solve */ ms?: number }) => void) {
  const [status, setStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected'); const [error, setError] = useState<string>(); const [needsFlag, setNeedsFlag] = useState<NeedsFlag>(false);
  const [view, setView] = useState<GanTimerView>(INITIAL); const viewRef = useRef<GanTimerView>(INITIAL); const [lost, setLost] = useState(false);
  const link = useRef<{ disconnect(): void } | null>(null); const cb = useRef(onEvent); cb.current = onEvent; const wanted = useRef(false); const [name, setName] = useState('Smart Timer');
  /** Conexão física (status) e leitura dos eventos são coisas diferentes: `reading` só é falso se a leitura parou. */
  const [reading, setReading] = useState(true); const [invalid, setInvalid] = useState(0); const [warning, setWarning] = useState<string>();
  const clean = () => { setReading(true); setInvalid(0); setWarning(undefined); };
  const apply = (e: TimerEvent) => {
    if (e.type === 'quiet') return setWarning(tl`O timer conectou, mas ainda não respondeu. Encoste as mãos nele; se nada mudar, desligue, ligue e conecte de novo.`);
    if (viewRef.current.phase !== 'running') setWarning((w) => (w?.includes(tl`ainda não respondeu`) ? undefined : w));
    const r = reduceTimer(viewRef.current, e, performance.now()); viewRef.current = r.view; setView(r.view);
    if (e.type === 'invalid') setInvalid((n) => n + 1);
    if (e.type === 'failed') { setReading(false); setWarning(tl`O timer segue pareado, mas a leitura parou (${e.message}). Desconecte e conecte de novo; enquanto isso, mude o método para Cronômetro.`); }
    if (r.missed) setWarning(tl`O timer parou, mas o tempo não chegou ao app. Este solve não foi gravado.`);
    if (r.save != null) setWarning(undefined);
    if (e.type !== 'invalid') cb.current(r.save != null ? { phase: r.view.phase, ms: r.save } : { phase: r.view.phase });
    if (e.type === 'state' && e.state === 'disconnect') { setStatus('disconnected'); link.current = null; setLost(wanted.current); wanted.current = false; }
  };
  const connect = useCallback(async () => {
    setError(undefined); setNeedsFlag(false); setLost(false); setStatus('connecting'); clean();
    try { const l = await connectTimer(apply); link.current = l; setName(timerModel(l.name)); wanted.current = true; viewRef.current = { ...INITIAL, phase: 'idle' }; setView(viewRef.current); setStatus('connected'); }
    catch (e: any) { setStatus('disconnected'); setError(e?.message ?? String(e)); setNeedsFlag(e instanceof BluetoothOffError && e.needsFlag && 'bluetooth'); }
  }, []); // eslint-disable-line
  const disconnect = () => { wanted.current = false; link.current?.disconnect(); link.current = null; viewRef.current = INITIAL; setView(INITIAL); setStatus('disconnected'); setLost(false); clean(); cb.current({ phase: 'disconnected' }); };
  return { /** nome comercial do timer conectado */ name, status, reading, invalid, warning, view, viewRef, error, needsFlag, lost, connect, disconnect };
}
