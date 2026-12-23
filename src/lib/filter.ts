import { LOCALE, tl } from './i18n';
import type { Solve } from '../types';
import type { Metric } from './result';
export interface Filter { /** texto no comentário, no scramble, nas tags ou no resultado */ q: string; pen: 'all' | 'ok' | '2' | 'DNF'; tag: string; /** datas locais AAAA-MM-DD, inclusivas */ from: string; to: string }
export const NO_FILTER: Filter = { q: '', pen: 'all', tag: '', from: '', to: '' };
export const isFiltering = (f: Filter) => !!f.q.trim() || f.pen !== 'all' || !!f.tag || !!f.from || !!f.to;
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Início do dia local, `add` dias depois. */
const day = (s: string, add = 0) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d + add).getTime(); };
/** Posições dos solves aceitos pelo filtro, na ordem da sessão. */
export function filterSolves(list: Solve[], f: Filter, m: Metric): number[] {
  const q = plain(f.q.trim()), lo = f.from ? day(f.from) : -Infinity, hi = f.to ? day(f.to, 1) : Infinity;
  return list.flatMap((s, i) => {
    if (f.pen !== 'all' && String(s.pen) !== (f.pen === 'ok' ? '0' : f.pen)) return [];
    if (f.tag && !s.tags?.includes(f.tag)) return [];
    if (s.ts < lo || s.ts >= hi) return [];
    return !q || plain([s.c, s.scr, m.solve(s), ...(s.tags ?? [])].join('\n')).includes(q) ? [i] : [];
  });
}
/** Sugestões de tag; as já usadas na sessão vêm antes. */
export const TAGS = ['Lockup', tl`Skip de PLL`, tl`Skip de OLL`, tl`Travou no F2L`, 'Pop'];
export const TAG_MAX = 24;
export const usedTags = (list: Solve[]) => [...new Set(list.flatMap((s) => s.tags ?? []))].sort((a, b) => a.localeCompare(b, LOCALE));
/** Junta uma tag à lista: sem espaços sobrando, sem repetir (ignora maiúsculas) e até 8 por solve. */
export function addTag(tags: string[] | undefined, raw: string): string[] {
  const t = raw.trim().replace(/\s+/g, ' ').slice(0, TAG_MAX), now = tags ?? [];
  return !t || now.length >= 8 || now.some((x) => plain(x) === plain(t)) ? now : [...now, t];
}
