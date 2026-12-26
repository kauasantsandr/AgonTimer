import { applyMove, isSolved } from './facelets';
import { ScrambleTracker } from './scrambleTracker';
import { merge } from './cfop';
import type { Tie } from './gyroTrack';
import { moveTimes, type Stamp } from '../lib/moveTimes';
export type Phase = 'idle' | 'scrambling' | 'ready' | 'solving' | 'solved';
export interface TimedMove { m: string; t: number }
/** ms null: solve real, mas sem horário confiável no início ou no fim; não pode ser gravado como tempo. */
export interface SolveResult { ms: number | null; moves: TimedMove[]; scramble: string }
const MIN_MOVES = 3;
const ONE = [...'URFDLB'].flatMap((f) => [f, f + "'", f + '2']);
/** Até 2 giros que levam de `a` a `b`. */
function bridge(a: string, b: string): string[] | null {
  for (const m of ONE) if (applyMove(a, m) === b) return [m];
  for (const m of ONE) { const s = applyMove(a, m)!; for (const n of ONE) if (n[0] !== m[0] && applyMove(s, n) === b) return [m, n]; }
  return null;
}
/**
 * Contexto do treino com Smart Cube. Um solve só é detectado se o scramble foi executado e validado
 * (idle → scrambling → ready → solving → solved). Estado "resolvido" fora de `solving` nunca conta.
 */
export class TrainingMachine {
  /** Smart Cube: em `ready`, um giro antes de `start()` é desvio do scramble, não início do solve. */
  gated = false;
  phase: Phase = 'idle'; tracker: ScrambleTracker | null = null; result: SolveResult | null = null; private raw: (Stamp & { m: string })[] = [];
  /** Giros desde a última vez que o cubo esteve resolvido; null quando não se sabe (base do caminho novo do scramble). */
  hist: string[] | null = null; private cur: string | null = null;
  /** quartos de volta recebidos */ get length() { return this.raw.length; }
  /** giros, com R2 = 1 */ get turns() { return merge(this.raw.map((x) => x.m)).length; }
  /** Estado conhecido do cubo, sem giro associado (1º estado da conexão ou ressincronização). Retorna os giros recuperados. */
  observe(f: string): string[] | null {
    const prev = this.cur; this.cur = f;
    if (isSolved(f)) { this.hist = []; return null; }
    if (prev === f) return [];
    const b = prev ? bridge(prev, f) : null; // até 2 giros perdidos: o histórico continua valendo
    if (b && this.hist) this.hist.push(...b); else this.hist = null;
    return b;
  }
  /** Cubo desconectado: o histórico deixa de valer. */
  forget() { this.reset(); this.hist = null; this.cur = null; }
  get moves(): TimedMove[] { const { at } = moveTimes(this.raw); return this.raw.map((x, i) => ({ m: x.m, t: at[i] })); }
  /** Giros com horário nos dois relógios, para pôr a orientação no tempo dos giros. */
  get ties(): Tie[] { const { at } = moveTimes(this.raw); return this.raw.flatMap((x, i) => (x.local == null ? [] : [{ local: x.local, t: at[i] }])); }
  reset() { this.phase = 'idle'; this.tracker = null; this.raw = []; this.result = null; }
  /** Carrega o scramble; o estado atual do cubo é o ponto de partida. */
  load(scramble: string, base: string | null) {
    this.reset(); if (!base || !scramble) return;
    if (this.cur !== base) this.observe(base);
    const t = new ScrambleTracker(scramble, base, this.hist != null); if (!t.supported) return;
    this.tracker = t; this.phase = 'scrambling'; this.sync();
  }
  private sync() { if (this.phase === 'scrambling' && this.tracker?.done) this.phase = 'ready'; else if (this.phase === 'ready' && !this.tracker?.done) this.phase = 'scrambling'; }
  /** `at` = horário do movimento (um número equivale ao relógio do cubo). Retorna o resultado uma única vez. */
  onMove(move: string, facelets: string, at: number | Stamp): SolveResult | null {
    const stamp: Stamp = typeof at === 'number' ? { cube: at, local: null } : at;
    this.cur = facelets; if (isSolved(facelets)) this.hist = []; else this.hist?.push(move);
    if (this.phase === 'scrambling' || this.phase === 'ready') {
      if (this.phase === 'ready' && !this.gated) { this.raw = [{ m: move, ...stamp }]; this.phase = 'solving'; return null; }
      this.tracker!.onState(facelets, move, this.hist != null); this.sync(); return null;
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
    const prev = this.cur;
    if (prev !== facelets) {
      const lost = this.observe(facelets);
      if (this.phase === 'scrambling' || this.phase === 'ready') {
        if (lost?.length && prev) { let s = prev; for (const m of lost) { s = applyMove(s, m)!; this.tracker!.onState(s, m, this.hist != null); } } // giros recuperados
        else this.tracker!.onState(facelets, undefined, this.hist != null);
        this.sync();
      }
    }
    if (this.phase === 'solving' && isSolved(facelets) && this.raw.length >= MIN_MOVES) {
      this.phase = 'solved'; this.result = { ms: null, moves: this.moves, scramble: this.tracker!.scramble }; return this.result;
    }
    return null;
  }
}
