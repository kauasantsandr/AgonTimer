import { isSolved } from './facelets';
import { ScrambleTracker } from './scrambleTracker';
export type Phase = 'idle' | 'scrambling' | 'ready' | 'solving' | 'solved';
export interface TimedMove { m: string; t: number }
export interface SolveResult { ms: number; moves: TimedMove[]; scramble: string }
const MIN_MOVES = 3;
/**
 * Contexto do treino com Smart Cube. Um solve só é detectado se o scramble foi executado e validado
 * (idle → scrambling → ready → solving → solved). Estado "resolvido" fora de `solving` nunca conta.
 */
export class TrainingMachine {
  phase: Phase = 'idle'; tracker: ScrambleTracker | null = null; moves: TimedMove[] = []; result: SolveResult | null = null; private t0 = 0;
  reset() { this.phase = 'idle'; this.tracker = null; this.moves = []; this.result = null; }
  /** Carrega o scramble; o estado atual do cubo é o ponto de partida. */
  load(scramble: string, base: string | null) {
    this.reset(); if (!base || !scramble) return;
    const t = new ScrambleTracker(scramble, base); if (!t.supported) return;
    this.tracker = t; this.phase = 'scrambling'; this.sync();
  }
  private sync() { if (this.phase === 'scrambling' && this.tracker?.done) this.phase = 'ready'; else if (this.phase === 'ready' && !this.tracker?.done) this.phase = 'scrambling'; }
  /** `at` = tempo do movimento em ms (relógio do cubo quando disponível). Retorna o resultado uma única vez. */
  onMove(move: string, facelets: string, at: number): SolveResult | null {
    if (this.phase === 'scrambling' || this.phase === 'ready') {
      if (this.phase === 'ready') { this.t0 = at; this.moves = [{ m: move, t: 0 }]; this.phase = 'solving'; return null; }
      this.tracker!.onState(facelets, move); this.sync(); return null;
    }
    if (this.phase === 'solving') {
      this.moves.push({ m: move, t: at - this.t0 });
      if (isSolved(facelets) && this.moves.length >= MIN_MOVES) {
        this.phase = 'solved'; this.result = { ms: at - this.t0, moves: this.moves.slice(), scramble: this.tracker!.scramble }; return this.result;
      }
    }
    return null;
  }
  /** Ressincronização (FACELETS) ou divergência corrigida. */
  onFacelets(facelets: string) {
    if (this.phase === 'scrambling' || this.phase === 'ready') { this.tracker!.onState(facelets); this.sync(); }
    else if (this.phase === 'solving' && isSolved(facelets) && this.moves.length >= MIN_MOVES) { /* aguarda o próximo MOVE; não finaliza sem movimento */ }
  }
}
