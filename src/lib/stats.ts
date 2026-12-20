import type { Solve } from '../types';
import { INF, val } from './format';
/** Average of N (WCA): remove 5% best and worst (min 1), DNF conta como pior; mais de um DNF após o corte => DNF. */
export function ao(solves: Solve[], n: number): number | null {
  if (solves.length < n) return null;
  const x = solves.slice(-n).map(val).sort((a, b) => a - b), k = Math.ceil(n * 0.05), m = x.slice(k, n - k);
  return m.includes(INF) ? INF : m.reduce((a, b) => a + b, 0) / m.length;
}
export const aoAt = (solves: Solve[], i: number, n: number) => (i + 1 < n ? null : ao(solves.slice(0, i + 1), n));
export function summary(solves: Solve[]) {
  const ok = solves.map(val).filter((v) => v !== INF);
  const last = solves.length ? val(solves[solves.length - 1]) : null;
  return {
    single: last, best: ok.length ? Math.min(...ok) : null, worst: ok.length ? Math.max(...ok) : null,
    mean: ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null,
    ao5: ao(solves, 5), ao12: ao(solves, 12), ao50: ao(solves, 50), ao100: ao(solves, 100),
  };
}
