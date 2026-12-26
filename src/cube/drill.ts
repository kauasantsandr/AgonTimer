import { SOLVED, applyMove } from './facelets';
import { HOLD, OLL, PLL, f2lDone, invert, merge, ollDone, run, solvedAfterAuf } from './cfop';
/**
 * Treino de algoritmos com o Smart Cube. O caso existe num cubo virtual: os giros do cubo de verdade são aplicados nele, então
 * não é preciso montar o caso nem começar com o cubo resolvido.
 */
export type DrillSet = 'oll' | 'pll';
export interface Case { /** "oll:21" */ id: string; set: DrillSet; name: string; alg: string }
export const CASES: Case[] = [...OLL.map(([name, alg]) => ({ id: 'oll:' + name, set: 'oll' as const, name, alg })), ...PLL.map(([name, alg]) => ({ id: 'pll:' + name, set: 'pll' as const, name, alg }))];
const FACES = 'URFDLB', center = (f: number) => f * 9 + 4;
/** O caso visto com a cruz embaixo (cor D), já descontada a rotação líquida do algoritmo. */
export function caseState(alg: string): string {
  const t = run(SOLVED, alg); return run([0, 1, 2, 3, 4, 5].map((f) => t[center(f)].repeat(9)).join(''), invert(alg));
}
/** Normaliza as cores pelos centros: a letra passa a ser a da face em que o centro está. */
export const byCenter = (s: string) => { const to: Record<string, string> = {}; for (let f = 0; f < 6; f++) to[s[center(f)]] = FACES[f]; return [...s].map((c) => to[c]).join(''); };
/** Estado inicial no referencial do cubo (centros fixos), com a cruz da cor `down` embaixo e um giro de U antes (`auf`). */
export function drillStart(alg: string, down: string, auf = ''): string {
  const s = byCenter(run(caseState(alg), auf)), hold = HOLD[FACES.indexOf(down)], held = run(SOLVED, hold);
  return run([...s].map((c) => held[center(FACES.indexOf(c))]).join(''), invert(hold));
}
export interface DrillResult { recog: number; exec: number; /** giros, com R2 = 1 */ moves: number }
export class Drill {
  cur: string; private t0: number; private first = 0; count = 0; private done: string[] = []; result: DrillResult | null = null;
  constructor(readonly kase: Case, readonly down: string, readonly start: string, now: number) { this.cur = start; this.t0 = now; }
  private get f() { return FACES.indexOf(this.down); }
  /** Como a pessoa vê o cubo: a cruz embaixo. */
  get view() { return run(this.cur, HOLD[this.f]); }
  /** F2L pronto, mas o caso não: provavelmente um algoritmo errado. */
  get off() { return !this.result && this.count >= 6 && this.cur !== this.start && f2lDone(this.cur, this.f); }
  /** Aplica um giro do cubo de verdade. `now`: quando ele chegou. */
  move(m: string, now: number): DrillResult | null {
    if (this.result) return null; const s = applyMove(this.cur, m); if (!s) return null;
    if (!this.count) this.first = now; this.count++; this.cur = s; this.done.push(m);
    if (s === this.start) { this.count = 0; this.done = []; return null; } // desfez tudo: o reconhecimento continua contando do início
    if (!ollDone(s, this.f) || (this.kase.set === 'pll' && !solvedAfterAuf(s))) return null;
    return (this.result = { recog: Math.max(0, this.first - this.t0), exec: Math.max(0, now - this.first), moves: merge(this.done).length });
  }
  retry(now: number) { this.cur = this.start; this.count = 0; this.done = []; this.t0 = now; this.result = null; }
}
/** Histórico de um caso: [vezes, soma do reconhecimento, soma da execução, melhor total], em ms. */
export type DrillLog = Record<string, [number, number, number, number]>;
export function logDrill(log: DrillLog | undefined, id: string, r: DrillResult): DrillLog {
  const x = log?.[id] ?? [0, 0, 0, Infinity], total = Math.round(r.recog + r.exec);
  return { ...log, [id]: [x[0] + 1, Math.round(x[1] + r.recog), Math.round(x[2] + r.exec), Math.min(x[3], total)] };
}
export const drillMean = (x: DrillLog[string] | undefined) => (x?.[0] ? (x[1] + x[2]) / x[0] : null);
/** Sorteia o próximo caso sem repetir o último. Os nunca feitos e os lentos saem mais. */
export function pickCase(pool: Case[], log: DrillLog | undefined, last?: string, r: () => number = Math.random): Case {
  const list = pool.length > 1 ? pool.filter((c) => c.id !== last) : pool, means = list.map((c) => drillMean(log?.[c.id])), known = means.filter((x): x is number => x != null);
  const avg = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 1, w = means.map((x) => (x == null ? 2 : Math.min(4, Math.max(0.3, (x / avg) ** 2))));
  let k = r() * w.reduce((a, b) => a + b, 0); return list[Math.max(0, w.findIndex((x) => (k -= x) < 0))];
}
