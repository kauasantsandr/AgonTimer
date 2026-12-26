import type { Session, SessionSettings, Settings } from '../types';
import { pbList, pbSoundOf } from './records';
import { metric } from './result';
/** Ajustes do timer que podem valer para todas as sessões (global) ou só para uma. */
export const SCOPED = ['hold', 'inspOn', 'inspS', 'inspAlert', 'upd', 'hide', 'sounds', 'pb', 'avgs', 'scrSize', 'phases', 'pbOf', 'pbFx', 'pbSound'] as const satisfies readonly (keyof Settings)[];
export type ScopedKey = (typeof SCOPED)[number];
export type Scope = 'global' | 'session';
/** Ajustes que valem na sessão: os globais, com as trocas dela por cima. */
export const effective = (set: Settings, own: SessionSettings | undefined): Settings => (own && Object.keys(own).length ? { ...set, ...own } : set);
export const scopeOf = (s: Pick<Session, 'set'>, key: ScopedKey): Scope => (s.set && key in s.set ? 'session' : 'global');
/** Muda onde o ajuste vale. Para a sessão, ela começa com o valor em uso; de volta ao global, a troca dela é esquecida. */
export function withScope(s: Session, set: Settings, key: ScopedKey, scope: Scope): Session {
  if (scope === scopeOf(s, key)) return s;
  if (scope === 'session') return { ...s, set: { ...s.set, [key]: (key === 'pbSound' ? pbSoundOf(set) : key === 'pbOf' ? pbList(set.pbOf, metric(s.event)) : set[key]) ?? DEFAULTS[key] } };
  const { [key]: _, ...rest } = s.set!; return Object.keys(rest).length ? { ...s, set: rest } : { ...s, set: undefined };
}
/** Valor de cada ajuste quando nada foi salvo. `hide` depende do ajuste antigo (ver hide.ts), por isso fica vazio: segue o padrão. */
export const DEFAULTS = { avgs: [5, 12, 50, 100] as number[], hold: 300, inspOn: false, inspS: 15, inspAlert: 'voice', upd: 'cs', hide: {}, sounds: false, pb: true, scrSize: 100, phases: 1, pbOf: [1, 5, 12] as number[], pbFx: 'off', pbSound: 'off' } as const satisfies Record<ScopedKey, unknown>;
/** Limites do tamanho do scramble, em %. */
export const SCR_SIZE = { min: 70, max: 180, step: 5 } as const;
/** Até a 1.2.0 o tamanho do scramble ficava em `look` e só valia no global. Quem já o tinha mudado continua com ele. */
export function liftScrSize<T extends { scrSize?: unknown; look?: unknown }>(set: T): T {
  const old = (set.look as { scrSize?: unknown } | undefined)?.scrSize; if (typeof old !== 'number' || !Number.isFinite(old)) return set;
  const { scrSize: _, ...look } = set.look as Record<string, unknown>; return { ...set, look, scrSize: set.scrSize ?? Math.min(SCR_SIZE.max, Math.max(SCR_SIZE.min, old)) };
}
/** Separa uma alteração entre a sessão (ajustes que ela tem próprios) e os globais. */
export function splitPatch(s: Pick<Session, 'set'>, p: SessionSettings): { own: SessionSettings; global: SessionSettings } {
  const own: Record<string, unknown> = {}, global: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p)) (scopeOf(s, k as ScopedKey) === 'session' ? own : global)[k] = v;
  return { own, global };
}
