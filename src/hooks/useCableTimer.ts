import { tl } from '../lib/i18n';
import { useCallback, useEffect, useRef, useState } from 'react';
import { openCable, type CableInput, type CableLink } from '../services/cable/connect';
import { CABLE_INITIAL, loseCable, reduceCable, type CableView } from '../services/cable/cableState';
import { INITIAL, type GanPhase, type GanTimerView } from '../services/gan/timerState';
/** Sem pacote por este tempo, o sinal sumiu (o timer manda vários por segundo). */
const LOST_MS = 1200;
/** A entrada escolhida vale só neste aparelho: fica fora dos ajustes, que vão para o backup e o Drive. */
const KEY = 'agontimer.p2', saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
/** Timer com cabo P2, lido pela entrada de microfone. Mesma forma do useSmartTimer, para as telas tratarem os dois igual. */
export function useCableTimer(onEvent: (e: { phase: GanPhase; ms?: number; at?: number }) => void) {
  const [status, setStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected'), [error, setError] = useState<string>(), [lost, setLost] = useState(false);
  const [view, setView] = useState<GanTimerView>(INITIAL), [signal, setSignal] = useState(false), [heard, setHeard] = useState(false), [warning, setWarning] = useState<string>(), [inputs, setInputs] = useState<CableInput[]>([]), [input, setInput] = useState('');
  const V = useRef<CableView>(CABLE_INITIAL), link = useRef<CableLink | null>(null), last = useRef(-Infinity), loud = useRef(-Infinity), turn = useRef(0), cb = useRef(onEvent); cb.current = onEvent;
  const show = (phase: GanPhase, ms: number | null, t0 = 0) => setView({ phase, t0, ms });
  const drop = useCallback(() => { turn.current++; link.current?.close(); link.current = null; V.current = CABLE_INITIAL; last.current = -Infinity; setSignal(false); setHeard(false); setWarning(undefined); setView(INITIAL); setStatus('disconnected'); cb.current({ phase: 'disconnected' }); }, []);
  const connect = useCallback(async (id?: string) => {
    drop(); const mine = turn.current; setError(undefined); setLost(false); setStatus('connecting');
    try {
      const l = await openCable(id ?? saved(), {
        packet: (p) => {
          if (mine !== turn.current) return; const now = performance.now(), was = V.current, r = reduceCable(was, p); last.current = now; V.current = r.view; setSignal(true);
          if (r.missed) setWarning(tl`O timer foi zerado antes de o tempo final chegar ao app. Esta solve não foi gravada.`);
          if (r.save != null) { setWarning(undefined); show('stopped', r.save); cb.current({ phase: 'stopped', ms: r.save }); }
          else if (r.view.phase !== was.phase) { const at = now - p.ms; show(r.view.phase, r.view.phase === 'stopped' ? p.ms : null, at); cb.current(r.view.phase === 'running' ? { phase: 'running', at } : { phase: r.view.phase }); }
        },
        sound: (x) => { if (x > 0.02) loud.current = performance.now(); },
        end: () => { if (mine !== turn.current) return; drop(); setLost(true); },
      });
      if (mine !== turn.current) return l.close();
      link.current = l; setInputs(l.inputs); setInput(l.input); setStatus('connected'); if (id) try { localStorage.setItem(KEY, id); } catch { /* sem espaço: vale só agora */ }
    } catch (e: any) { if (mine === turn.current) { setStatus('disconnected'); setError(e?.message ?? String(e)); } }
  }, [drop]);
  useEffect(() => {
    if (status !== 'connected') return;
    const t = setInterval(() => { const now = performance.now(); setHeard(now - loud.current < LOST_MS); if (V.current.phase === 'disconnected' || now - last.current < LOST_MS) return; V.current = loseCable(V.current); setSignal(false); show('disconnected', null); cb.current({ phase: 'disconnected' }); }, 300);
    return () => clearInterval(t);
  }, [status]);
  useEffect(() => () => { turn.current++; link.current?.close(); }, []);
  const noSignal = status !== 'connected' || signal ? undefined : heard ? tl`Chega som por esta entrada, mas não é o sinal do timer. Escolha outra em Dispositivos, ou confira se o timer está ligado.` : tl`Nenhum sinal do timer. Ligue o timer e confira o cabo e a entrada escolhida em Dispositivos.`;
  return { wired: true as const, name: tl`Timer com cabo`, status, reading: signal, invalid: 0, warning: warning ?? noSignal, view, error, needsFlag: false as const, lost, connect: () => void connect(), disconnect: () => { drop(); setLost(false); }, inputs, input, pick: (id: string) => void connect(id) };
}
