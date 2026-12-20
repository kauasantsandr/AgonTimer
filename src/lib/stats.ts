import type { Solve } from '../types';
import { INF, val } from './format';
/** Average of N (WCA): remove 5% best and worst (min 1), DNF conta como pior; mais de um DNF após o corte => DNF. */
export function ao(solves: Solve[], n: number): number | null {
  if (solves.length < n) return null;
  const x = solves.slice(-n).map(val).sort((a, b) => a - b), k = Math.ceil(n * 0.05), m = x.slice(k, n - k);
  return m.includes(INF) ? INF : m.reduce((a, b) => a + b, 0) / m.length;
}
/** ao(N) terminando em cada solve (null antes de haver N). Janela ordenada deslizante: usa-se com históricos de milhares de solves. */
export function aoSeries(solves: Solve[], n: number): (number | null)[] {
  const v = solves.map(val), w: number[] = [], k = Math.ceil(n * 0.05);
  const at = (x: number) => { let lo = 0, hi = w.length; while (lo < hi) { const m = (lo + hi) >> 1; if (w[m] < x) lo = m + 1; else hi = m; } return lo; };
  return v.map((x, i) => {
    w.splice(at(x), 0, x); if (i >= n) w.splice(at(v[i - n]), 1);
    if (i < n - 1) return null;
    let sum = 0; for (let j = k; j < n - k; j++) sum += w[j];
    return sum / (n - 2 * k);
  });
}
const lowest = (xs: (number | null)[]) => xs.reduce<number | null>((b, x) => (x == null || (b != null && b <= x) ? b : x), null);
export const AVERAGES = [5, 12, 50, 100] as const;
export interface Summary { count: number; /** sem contar DNF */ ok: number; single: number | null; best: number | null; worst: number | null; /** média dos solves válidos */ mean: number | null; avg: Record<number, { now: number | null; best: number | null }> }
export function summary(solves: Solve[]): Summary {
  const ok = solves.map(val).filter((v) => v !== INF);
  return {
    count: solves.length, ok: ok.length, single: solves.length ? val(solves[solves.length - 1]) : null,
    best: lowest(ok), worst: ok.reduce<number | null>((b, x) => (b == null || x > b ? x : b), null), mean: ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null,
    avg: Object.fromEntries(AVERAGES.map((n) => { const s = aoSeries(solves, n); return [n, { now: s.at(-1) ?? null, best: lowest(s) }]; })),
  };
}
