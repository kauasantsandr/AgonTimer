import type { GanPhase } from '../gan/timerState';
import type { CablePacket } from './decoder';
/** `ms`: o tempo do último pacote (null: nenhum ainda). `same`: quantas vezes seguidas ele se repetiu. `still`: o último pacote não era de tempo correndo. */
export interface CableView { phase: GanPhase; ms: number | null; same: number; still: boolean }
export const CABLE_INITIAL: CableView = { phase: 'disconnected', ms: null, same: 0, still: false };
/**
 * Pacotes do cabo → as mesmas fases do Smart Timer. `save` sai uma vez por solve.
 * O tempo decide, e não só a letra, porque há timers que mandam apenas "zerado" e "correndo": mudou, está correndo; repetiu, parou.
 * O tempo que já estava no visor ao conectar nunca é gravado.
 */
export function reduceCable(v: CableView, p: CablePacket): { view: CableView; save?: number; missed?: boolean } {
  const same = p.ms === v.ms ? v.same + 1 : 0, still = p.status !== ' ', view = (phase: GanPhase): CableView => ({ phase, ms: p.ms, same, still });
  if (v.phase === 'running') {
    if (p.ms === 0) return v.still && v.ms ? { view: { phase: 'stopped', ms: 0, same: 0, still }, save: v.ms } : { view: view('idle'), missed: true }; // zerado antes da confirmação
    return same >= (still ? 1 : 2) ? { view: view('stopped'), save: p.ms } : { view: view('running') };
  }
  if (p.ms > 0) return { view: view(v.ms != null && p.ms !== v.ms ? 'running' : 'stopped') };
  if (p.status === ' ') return { view: view(v.phase === 'disconnected' || v.phase === 'stopped' ? 'idle' : v.phase) };
  return { view: view(p.status === 'A' ? 'get_set' : p.status === 'C' ? 'hands_on' : 'idle') };
}
/** O sinal sumiu. No meio da solve, o último tempo é lembrado: se o sinal voltar, ela ainda é medida. */
export const loseCable = (v: CableView): CableView => ({ ...CABLE_INITIAL, ms: v.phase === 'running' ? v.ms : null });
