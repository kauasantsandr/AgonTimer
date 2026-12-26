import type { Solve } from '../types';
import type { Metric } from './result';
import { INF } from './format';
import { AVG_CHOICES, avgDefs, cleanAvgs } from './averages';
import { aoSeries, type AvgDef } from './stats';
export interface Filter { /** texto no comentário, no scramble ou no resultado */ q: string; pen: 'all' | 'ok' | '2' | 'DNF'; /** datas locais AAAA-MM-DD, inclusivas */ from: string; to: string }
export const NO_FILTER: Filter = { q: '', pen: 'all', from: '', to: '' };
export const isFiltering = (f: Filter) => !!f.q.trim() || f.pen !== 'all' || !!f.from || !!f.to;
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Início do dia local, `add` dias depois. */
const day = (s: string, add = 0) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d + add).getTime(); };
/** Posições dos solves aceitos pelo filtro, na ordem da sessão. */
export function filterSolves(list: Solve[], f: Filter, m: Metric): number[] {
  const q = plain(f.q.trim()), lo = f.from ? day(f.from) : -Infinity, hi = f.to ? day(f.to, 1) : Infinity;
  return list.flatMap((s, i) => {
    if (f.pen !== 'all' && String(s.pen) !== (f.pen === 'ok' ? '0' : f.pen)) return [];
    if (s.ts < lo || s.ts >= hi) return [];
    return !q || plain([s.c, s.scr, m.solve(s)].join('\n')).includes(q) ? [i] : [];
  });
}
/** Ordem do histórico. `avgBest` e `avgWorst` usam a média de `n` que termina em cada solve. */
export type SortBy = 'new' | 'old' | 'best' | 'worst' | 'avgBest' | 'avgWorst';
export interface Sort { by: SortBy; n: number }
export const byAverage = (s: Sort) => s.by === 'avgBest' || s.by === 'avgWorst';
/** Médias que já existem na sessão, para escolher por qual ordenar: as de sempre e as que a pessoa usa, até o número de solves. */
export const sortDefs = (list: Solve[], m: Metric, used: AvgDef[] = []): AvgDef[] => (m.kind === 'time' ? avgDefs(m, cleanAvgs([...AVG_CHOICES, ...used.map((d) => d.n)])) : m.defs).filter((d) => d.n <= list.length);
/** Põe as posições na ordem pedida, de cima para baixo. DNF e solves ainda sem média ficam sempre no fim, e empates seguem do mais novo para o mais antigo. */
export function sortSolves(rows: number[], list: Solve[], m: Metric, sort: Sort, defs: AvgDef[]): number[] {
  const newest = rows.slice().sort((a, b) => b - a); if (sort.by === 'new') return newest; if (sort.by === 'old') return newest.reverse();
  const def = byAverage(sort) ? defs.find((d) => d.n === sort.n) ?? defs[0] : null; if (byAverage(sort) && !def) return newest;
  const v = def ? aoSeries(list, def.n, m.value, def.mean) : list.map(m.value), dir = sort.by === 'worst' || sort.by === 'avgWorst' ? -1 : 1, last = (x: number | null) => (x == null ? 2 : x === INF ? 1 : 0);
  return newest.sort((a, b) => last(v[a]) - last(v[b]) || (last(v[a]) ? 0 : (v[a]! - v[b]!) * dir));
}
