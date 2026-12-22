import type { Solve } from '../types';
import { INF } from './format';
import type { Value } from './stats';
/** Dia local no formato AAAA-MM-DD: a prática conta pelo relógio de quem usa, não em UTC. */
export function dayKey(ts: number): string { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
const startOfDay = (ts: number) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d; };
/** Segunda-feira da semana, à meia-noite local. */
export function weekStart(ts: number): Date { const d = startOfDay(ts); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }
export type Period = 'day' | 'week';
export interface PeriodPoint { key: string; start: number; count: number; ok: number; /** média dos válidos (sem DNF) */ mean: number | null; best: number | null }
/** Solves agrupados por dia ou semana, em ordem; só os períodos com solves. */
export function byPeriod(solves: Solve[], value: Value, period: Period): PeriodPoint[] {
  const m = new Map<string, PeriodPoint & { sum: number }>();
  for (const s of solves) {
    const start = period === 'day' ? startOfDay(s.ts) : weekStart(s.ts), key = dayKey(start.getTime()), v = value(s);
    const p = m.get(key) ?? { key, start: start.getTime(), count: 0, ok: 0, mean: null, best: null, sum: 0 };
    p.count++; if (v !== INF) { p.ok++; p.sum += v; p.best = p.best == null ? v : Math.min(p.best, v); }
    m.set(key, p);
  }
  return [...m.values()].sort((a, b) => a.start - b.start).map(({ sum, ...p }) => ({ ...p, mean: p.ok ? sum / p.ok : null }));
}
/** Média móvel dos últimos k valores presentes (os nulos não entram). Antes de haver k, null. */
export function movingAverage(xs: (number | null)[], k: number): (number | null)[] {
  const win: number[] = [];
  return xs.map((x) => { if (x != null) { win.push(x); if (win.length > k) win.shift(); } return x != null && win.length === k ? win.reduce((a, b) => a + b, 0) / k : null; });
}
/** Passo "redondo" (1, 2 ou 5 × 10^n) para cerca de `target` faixas. */
export function niceStep(span: number, target: number): number {
  const raw = span / Math.max(1, target), p = 10 ** Math.floor(Math.log10(raw || 1)), f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}
export interface Bin { from: number; to: number; count: number }
/** Histograma dos valores válidos (DNF fica de fora; conte-os à parte). Faixas de largura redonda, sem faixas vazias nas pontas. */
export function histogram(values: number[], target = 14): Bin[] {
  const ok = values.filter((v) => v !== INF && Number.isFinite(v)); if (!ok.length) return [];
  const lo = Math.min(...ok), hi = Math.max(...ok), step = niceStep(hi - lo, target), from = Math.floor(lo / step) * step;
  const n = Math.max(1, Math.floor((hi - from) / step) + 1), bins = Array.from({ length: n }, (_, i) => ({ from: from + i * step, to: from + (i + 1) * step, count: 0 }));
  for (const v of ok) bins[Math.min(n - 1, Math.floor((v - from) / step))].count++;
  return bins;
}
/** Solves por dia, somando todas as sessões. */
export function practiceDays(solves: Solve[]): Map<string, number> {
  const m = new Map<string, number>(); for (const s of solves) { const k = dayKey(s.ts); m.set(k, (m.get(k) ?? 0) + 1); } return m;
}
const prevDay = (key: string) => { const [y, mo, d] = key.split('-').map(Number); return dayKey(new Date(y, mo - 1, d - 1, 12).getTime()); };
/**
 * Sequência de dias seguidos com ao menos um solve. A atual conta até hoje, ou até ontem se hoje ainda não teve solve
 * (o dia não acabou). A melhor é a maior já feita.
 */
export function streaks(days: Set<string>, today: number): { current: number; best: number } {
  let best = 0;
  for (const k of days) if (!days.has(prevDay(k))) { let n = 1, x = k; for (;;) { const [y, mo, d] = x.split('-').map(Number), nx = dayKey(new Date(y, mo - 1, d + 1, 12).getTime()); if (!days.has(nx)) break; n++; x = nx; } best = Math.max(best, n); }
  let k = dayKey(today); if (!days.has(k)) k = prevDay(k);
  let current = 0; while (days.has(k)) { current++; k = prevDay(k); }
  return { current, best };
}
/** Meta: o primeiro solve em que a série atingiu o alvo (menor ou igual), ou null. */
export function firstReach(series: (number | null)[], target: number): number | null {
  const i = series.findIndex((v) => v != null && v <= target); return i < 0 ? null : i;
}
