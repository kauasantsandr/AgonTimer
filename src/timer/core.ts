import type { Penalty } from '../types';
import type { GanPhase } from '../services/gan/timerState';
/**
 * Núcleo único da cronometragem. Puro: recebe eventos de qualquer fonte e devolve o próximo estado e, no máximo, um registro.
 *
 * idle (aguardando) → inspecting (inspeção, opcional) → holding (preparação) → running → done (concluído) → próxima tentativa
 * `review`: resultado aguardando conferência (ver Review). Evento que não se aplica ao estado atual devolve o MESMO objeto.
 *
 * Quem mede: com o GAN Timer conectado (`ganOwns`), só ele inicia e para. Sem ele, a tentativa é de quem a iniciou (teclado/toque ou cubo).
 */
export type Phase = 'idle' | 'inspecting' | 'holding' | 'running' | 'review' | 'done';
export type Clock = 'manual' | 'gan' | 'cube';
/** save: tempo do cubo à espera de o usuário salvar. checking: tempo já gravado, esperando o cubo confirmar. unsolved: gravado, mas o cubo não terminou resolvido. */
export type Review = 'save' | 'checking' | 'unsolved';
export interface Core {
  phase: Phase; clock: Clock | null; review: Review | null; armed: boolean;
  inspAt: number | null; holdAt: number; t0: number; endAt: number;
  ms: number | null; pen: Penalty;
  /** Scramble e sessão capturados no início: mudanças durante o solve não o afetam. */
  scr: string; sid: string;
  note: 'cube-lost' | 'gan-lost' | null;
}
export interface Config { insp: boolean; inspMs: number; hold: number; ganOwns: boolean; scr: string; sid: string }
export interface Result { ms: number; pen: Penalty; clock: Clock; scr: string; sid: string }
export type CoreEvent =
  | { type: 'press' | 'release' | 'abort' | 'cancel' | 'cubeStart' | 'cubeLost' | 'accept' | 'discard' | 'clear'; at: number }
  | { type: 'cubeSolved'; at: number; ms: number | null; auto: boolean }
  | { type: 'gan'; at: number; phase: GanPhase; /** tempo do dispositivo, presente uma única vez por solve */ ms?: number }
  | { type: 'check'; at: number; verdict: 'pending' | 'ok' | 'unsolved' };
export const INITIAL: Core = { phase: 'idle', clock: null, review: null, armed: false, inspAt: null, holdAt: 0, t0: 0, endAt: -Infinity, ms: null, pen: 0, scr: '', sid: '', note: null };
/** Após parar, ignora novos toques por um instante: bater com a mão toda no teclado não inicia outra tentativa. */
export const STOP_GUARD = 500;
/** WCA: acima do limite é +2; mais de 2 s acima é DNF. */
export const inspectionPenalty = (elapsed: number, limit: number): Penalty => (elapsed > limit + 2000 ? 'DNF' : elapsed > limit ? 2 : 0);

type Step = { s: Core; record?: Result };
export function step(s: Core, e: CoreEvent, c: Config): Step {
  const same: Step = { s }, to = (p: Partial<Core>): Step => ({ s: { ...s, ...p } });
  const fresh = { review: null, armed: false, note: null } as const;
  const begin = (clock: Clock) => to({ ...fresh, phase: 'running', clock, t0: e.at, ms: null, pen: s.inspAt == null ? 0 : inspectionPenalty(e.at - s.inspAt, c.inspMs), inspAt: null, scr: c.scr, sid: c.sid });
  const finish = (clock: Clock, raw: number): Step => {
    const ms = Math.floor(raw), run = s.phase === 'running' ? { pen: s.pen, scr: s.scr, sid: s.sid } : { pen: 0 as Penalty, scr: c.scr, sid: c.sid };
    return { s: { ...s, ...fresh, ...run, phase: 'done', clock, ms, inspAt: null, endAt: e.at }, record: { ms, clock, ...run } };
  };
  const stop = (p: Partial<Core> = {}) => to({ ...fresh, phase: 'idle', clock: null, inspAt: null, ms: null, ...p });
  /** Desiste da preparação: volta à inspeção em andamento ou ao último resultado. */
  const rest = () => to(s.inspAt != null ? { phase: 'inspecting', clock: null, armed: false } : { phase: s.ms != null ? 'done' : 'idle', armed: false });
  const free = s.phase === 'idle' || s.phase === 'done' || s.review === 'unsolved';
  const manualHold = s.phase === 'holding' && s.clock === 'manual', cubeRun = s.phase === 'running' && s.clock === 'cube';
  switch (e.type) {
    case 'press':
      if (s.phase === 'running') return s.clock === 'manual' ? finish('manual', e.at - s.t0) : same;
      if ((!free && s.phase !== 'inspecting') || e.at - s.endAt < STOP_GUARD) return same;
      if (c.ganOwns) return c.insp && s.phase !== 'inspecting' ? to({ ...fresh, phase: 'inspecting', clock: null, inspAt: e.at }) : same;
      return to({ ...fresh, phase: 'holding', clock: 'manual', holdAt: e.at });
    case 'release':
      if (!manualHold) return same;
      if (s.inspAt == null && c.insp) return to({ phase: 'inspecting', clock: null, inspAt: e.at });
      return e.at - s.holdAt >= c.hold ? begin('manual') : rest();
    case 'abort': return manualHold ? rest() : same;
    case 'cancel': return s.phase === 'inspecting' || manualHold || cubeRun ? stop() : same;
    case 'cubeStart': return !c.ganOwns && (free || s.phase === 'inspecting') ? begin('cube') : same;
    case 'cubeSolved':
      if (!cubeRun) return same;
      if (e.auto && e.ms != null) return finish('cube', e.ms);
      return to({ phase: 'review', review: 'save', ms: e.ms == null ? null : Math.floor(e.ms), endAt: e.at });
    case 'cubeLost': return cubeRun ? stop({ note: 'cube-lost' }) : same;
    case 'accept':
      if (s.review === 'unsolved') return to({ phase: 'done', review: null });
      return s.review === 'save' && s.ms != null ? { s: { ...s, phase: 'done', review: null }, record: { ms: s.ms, pen: s.pen, clock: 'cube', scr: s.scr, sid: s.sid } } : same;
    case 'discard': return s.review === 'save' ? stop() : same;
    case 'clear': return free ? stop() : same;
    case 'check':
      if (e.verdict === 'pending') return s.phase === 'done' ? to({ phase: 'review', review: 'checking' }) : same;
      if (s.review !== 'checking') return same;
      return e.verdict === 'ok' ? to({ phase: 'done', review: null }) : to({ review: 'unsolved' });
    case 'gan': {
      const mine = s.clock === 'gan', holding = s.phase === 'holding', running = s.phase === 'running';
      if (e.ms != null) return finish('gan', e.ms); // vale mesmo se o pacote "running" se perdeu: o tempo é do dispositivo
      if (e.phase === 'running') return running && mine ? same : begin('gan');
      if (e.phase === 'hands_on' || e.phase === 'get_set') {
        const armed = e.phase === 'get_set';
        if (holding && mine) return s.armed === armed ? same : to({ armed });
        return free || holding || s.phase === 'inspecting' ? to({ ...fresh, phase: 'holding', clock: 'gan', armed }) : same;
      }
      if (!mine) return same;
      if (holding) return rest(); // mãos retiradas cedo, ou desconexão
      return running ? stop({ note: e.phase === 'disconnected' ? 'gan-lost' : null }) : same; // parou sem enviar o tempo: useSmartTimer avisa
    }
  }
}
