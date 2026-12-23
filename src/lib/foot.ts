import { tl } from './i18n';
import { ao, summary } from './stats';
import type { Metric } from './result';
import { AVG_CHOICES, AVG_MAX, AVG_MIN, avgDefs, avgLabel, cleanAvgs } from './averages';
import type { Session } from '../types';
/** Linhas do rodapé do Timer no celular (`Settings.foot`): números da sessão e médias ("a5" = Ao5), sempre na mesma ordem. */
export const FOOT_MAX = 5, FOOT_DEFAULT = ['solves', 'a5', 'a12', 'a100'];
export const FOOT_STATS: { id: string; label: string; about: string }[] = [
  { id: 'solves', label: 'Solves', about: tl`Solves da sessão` }, { id: 'all', label: 'Total', about: tl`Solves de todas as sessões` },
  { id: 'best', label: tl`Melhor`, about: tl`Melhor solve` }, { id: 'mean', label: tl`Média`, about: tl`Média da sessão` },
];
const size = (id: string) => (/^a\d+$/.test(id) ? +id.slice(1) : null), stat = (id: string) => FOOT_STATS.findIndex((x) => x.id === id);
const rank = (id: string) => size(id) ?? stat(id) - FOOT_STATS.length;
/** Só linhas conhecidas, sem repetir, em ordem e até o limite. Lista vazia é escolha: rodapé sem números. */
export function cleanFoot(xs: unknown): string[] {
  const ok = (x: unknown): x is string => { if (typeof x !== 'string') return false; const n = size(x); return n != null ? n >= AVG_MIN && n <= AVG_MAX && x === `a${n}` : stat(x) >= 0; };
  return [...new Set((Array.isArray(xs) ? xs : FOOT_DEFAULT).filter(ok))].slice(0, FOOT_MAX).sort((a, b) => rank(a) - rank(b));
}
/** Opções do seletor: os números, as médias de sempre e as que a pessoa já usa na sessão ou no rodapé. */
export function footChoices(avgs: number[] | undefined, now: string[]): { id: string; label: string; about?: string }[] {
  return [...FOOT_STATS, ...cleanAvgs([...AVG_CHOICES, ...cleanAvgs(avgs), ...now.flatMap((x) => size(x) ?? [])]).map((n) => ({ id: `a${n}`, label: avgLabel(n) }))];
}
/** Linhas prontas para mostrar. O FMC tem médias próprias, no lugar das escolhidas; o Multi-Blind não tem média. */
export function footRows(foot: unknown, session: Pick<Session, 'solves'>, sessions: Pick<Session, 'solves'>[], m: Metric): { id: string; label: string; text: string }[] {
  const ids = cleanFoot(foot), xs = session.solves, st = summary(xs, m.value, []), sizes = ids.flatMap((x) => size(x) ?? []);
  const text: Record<string, () => string> = { solves: () => String(xs.length), all: () => String(sessions.reduce((n, s) => n + s.solves.length, 0)), best: () => m.single(st.best), mean: () => m.avg(st.mean) };
  const stats = FOOT_STATS.filter((x) => ids.includes(x.id) && !(x.id === 'mean' && m.kind === 'mbf')).map((x) => ({ id: x.id, label: x.label, text: text[x.id]() }));
  const avgs = (sizes.length ? avgDefs(m, sizes) : []).map((d) => ({ id: `a${d.n}`, label: d.label, text: m.avg(ao(xs, d.n, m.value, d.mean)) }));
  return [...stats, ...avgs].slice(0, FOOT_MAX);
}
