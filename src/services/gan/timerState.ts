import type { TimerEvent } from './timer';
export type GanPhase = 'disconnected' | 'idle' | 'hands_on' | 'hands_off' | 'get_set' | 'running' | 'stopped';
export interface GanTimerView { phase: GanPhase; t0: number; ms: number | null }
export const INITIAL: GanTimerView = { phase: 'disconnected', t0: 0, ms: null };
/** Reduz eventos reais do GAN Timer para o estado exibido. `save` só vem na transição para "stopped" (evita salvar duas vezes). */
export function reduceTimer(v: GanTimerView, e: TimerEvent, now: number): { view: GanTimerView; save?: number } {
  if (e.type === 'stopped') return v.phase === 'stopped' && v.ms === e.ms ? { view: v } : { view: { phase: 'stopped', t0: v.t0, ms: e.ms }, save: e.ms };
  switch (e.state) {
    case 'running': return { view: { phase: 'running', t0: now, ms: null } };
    case 'finished': return { view: v.phase === 'stopped' ? v : { ...v, phase: 'stopped' } };
    case 'disconnect': return { view: { ...INITIAL } };
    case 'idle': case 'hands_on': case 'hands_off': case 'get_set': return { view: { phase: e.state, t0: 0, ms: v.phase === 'stopped' && e.state === 'idle' ? v.ms : null } };
  }
}
