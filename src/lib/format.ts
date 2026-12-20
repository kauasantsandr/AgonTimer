import type { Solve } from '../types';
export const INF = Infinity;
/** Valor efetivo do solve em ms (Infinity para DNF). */
export const val = (s: Pick<Solve, 't' | 'pen'>) => (s.pen === 'DNF' ? INF : s.t + (s.pen === 2 ? 2000 : 0));
export function fmt(v: number | null): string {
  if (v == null) return '–';
  if (v === INF) return 'DNF';
  const cs = Math.floor(v / 10) % 100, s = Math.floor(v / 1000) % 60, m = Math.floor(v / 60000);
  return (m ? `${m}:${String(s).padStart(2, '0')}` : `${s}`) + '.' + String(cs).padStart(2, '0');
}
/** Médias são arredondadas ao centésimo (WCA); tempos individuais são truncados, como em fmt. */
export const fmtAvg = (v: number | null) => fmt(v == null || v === INF ? v : Math.round(v / 10) * 10);
export const fmtSolve = (s: Solve) => (s.pen === 'DNF' ? 'DNF' : fmt(val(s)) + (s.pen === 2 ? '+' : ''));
