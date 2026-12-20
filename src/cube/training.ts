import { isSolved } from './facelets';
import { ScrambleTracker } from './scrambleTracker';
import { moveTimes, type Stamp } from '../lib/moveTimes';
export type Phase = 'idle' | 'scrambling' | 'ready' | 'solving' | 'solved';
export interface TimedMove { m: string; t: number }
/** ms null: solve real, mas sem horário confiável no início ou no fim; não pode ser gravado como tempo. */
export interface SolveResult { ms: number | null; moves: TimedMove[]; scramble: string }
const MIN_MOVES = 3;
/**
 * Contexto do treino com Smart Cube. Um solve só é detectado se o scramble foi executado e validado
 * (idle → scrambling → ready → solving → solved). Estado "resolvido" fora de `solving` nunca conta.
 */
export class TrainingMachine {
  /** Cubo Smart: em `ready`, um giro antes de `start()` é desvio do scramble, não início do solve. */
  gated = false;
  phase: Phase = 'idle'; tracker: ScrambleTracker | null = null; result: SolveResult | null = null; private raw: (Stamp & { m: string })[] = [];
  get length() { return this.raw.length; }
  get moves(): TimedMove[] { const { at } = moveTimes(this.raw); return this.raw.map((x, i) => ({ m: x.m, t: at[i] })); }
  reset() { this.phase = 'idle'; this.tracker = null; this.raw = []; this.result = null; }
  /** Carrega o scramble; o estado atual do cubo é o ponto de partida. */
  load(scramble: string, base: string | null) {
    this.reset(); if (!base || !scramble) return;
    const t = new ScrambleTracker(scramble, base); if (!t.supported) return;
    this.tracker = t; this.phase = 'scrambling'; this.sync();
  }
  private sync() { if (this.phase === 'scrambling' && this.tracker?.done) this.phase = 'ready'; else if (this.phase === 'ready' && !this.tracker?.done) this.phase = 'scrambling'; }
  /** `at` = horário do movimento (um número equivale ao relógio do cubo). Retorna o resultado uma única vez. */
  onMove(move: string, facelets: string, at: number | Stamp): SolveResult | null {
    const stamp: Stamp = typeof at === 'number' ? { cube: at, local: null } : at;
    if (this.phase === 'scrambling' || this.phase === 'ready') {
      if (this.phase === 'ready' && !this.gated) { this.raw = [{ m: move, ...stamp }]; this.phase = 'solving'; return null; }
      this.tracker!.onState(facelets, move); this.sync(); return null;
    }
    if (this.phase === 'solving') {
      this.raw.push({ m: move, ...stamp });
      if (isSolved(facelets) && this.raw.length >= MIN_MOVES) {
        this.phase = 'solved'; this.result = { ms: moveTimes(this.raw).ms, moves: this.moves, scramble: this.tracker!.scramble }; return this.result;
      }
    }
    return null;
  }
  /** O timer iniciou com o scramble conferido: os giros seguintes são do solve. */
  start(): boolean { if (this.phase !== 'ready') return false; this.phase = 'solving'; this.raw = []; return true; }
  /** Desfaz `start()` se nenhum giro aconteceu; com giros, retorna false e o scramble precisa ser refeito. */
  unstart(): boolean { if (this.phase !== 'solving' || this.raw.length) return this.phase !== 'solving'; this.phase = 'ready'; return true; }
  /** Ressincronização (FACELETS) ou divergência corrigida. Se o último movimento se perdeu, conclui o solve sem tempo: o instante é desconhecido. */
  onFacelets(facelets: string): SolveResult | null {
    if (this.phase === 'scrambling' || this.phase === 'ready') { this.tracker!.onState(facelets); this.sync(); }
    else if (this.phase === 'solving' && isSolved(facelets) && this.raw.length >= MIN_MOVES) {
      this.phase = 'solved'; this.result = { ms: null, moves: this.moves, scramble: this.tracker!.scramble }; return this.result;
    }
    return null;
  }
}
