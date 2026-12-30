import type { Session, Settings } from '../types';
import { avgDef } from './averages';
import { INF } from './format';
import { sameEvent } from './relay';
import { ao, aoSeries } from './stats';
import type { Metric } from './result';
export interface NewRecord { label: string; value: number; prev: number; single: boolean }
const least = (xs: (number | null)[]) => xs.reduce<number>((b, x) => (x != null && x < b ? x : b), INF);
/** Recordes que avisam: 1 = single, n = média de n. Sem escolha: o single e as duas primeiras médias (Ao5 e Ao12; no FMC, no 6x6 e no 7x7, Mo3 e Ao5). */
export const pbList = (of: number[] | undefined, m: Metric): number[] => of ?? [1, ...m.defs.slice(0, 2).map((d) => d.n)];
/** Som do recorde. Quem nunca escolheu continua como antes: toca junto com os sons do timer. */
export const pbSoundOf = (set: Pick<Settings, 'pbSound' | 'sounds'>) => set.pbSound ?? (set.sounds ? 'classic' : 'off');
/**
 * Solves de `home` que eram o recorde (single) quando foram feitos, contando todas as sessões da modalidade em ordem de data.
 * Como no aviso, o primeiro resultado de todos não é "recorde batido".
 */
export function pbSolves(sessions: Session[], home: Session, value: Metric['value']): Set<string> {
  const same = sessions.filter((s) => sameEvent(s, home) && s.solves.length), all = same.length > 1 ? same.flatMap((s) => s.solves).sort((a, b) => a.ts - b.ts) : home.solves, out = new Set<string>();
  let best = INF; for (const s of all) { const v = value(s); if (v >= best) continue; if (best !== INF) out.add(s.id); best = v; }
  return out;
}
/**
 * Recordes pessoais batidos por um solve, entre os escolhidos em `of` (ver pbList).
 * Compara com tudo o que veio antes na modalidade, em todas as sessões. O primeiro resultado de todos não é "recorde batido".
 */
export function newRecords(sessions: Session[], id: string, metricOf: (event: string) => Metric, of?: number[]): NewRecord[] {
  const home = sessions.find((s) => s.solves.some((x) => x.id === id)); if (!home) return [];
  const m = metricOf(home.event), i = home.solves.findIndex((x) => x.id === id), before = home.solves.slice(0, i), upTo = home.solves.slice(0, i + 1);
  const lists = [before, ...sessions.filter((s) => sameEvent(s, home) && s !== home).map((s) => s.solves)];
  const out: NewRecord[] = [], check = (label: string, value: number | null, prev: number, single: boolean) => { if (value != null && value < prev && prev !== INF) out.push({ label, value, prev, single }); };
  const want = pbList(of, m); if (want.includes(1)) check('Single', m.value(upTo[i]), least(lists.flatMap((l) => l.map(m.value))), true);
  for (const d of m.defs.length ? want.filter((n) => n > 1).map(avgDef) : []) check(d.label, ao(upTo, d.n, m.value, d.mean), least(lists.flatMap((l) => aoSeries(l, d.n, m.value, d.mean))), false);
  return out;
}
