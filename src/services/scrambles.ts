import { tl } from '../lib/i18n';
import { GUILDFORD, MINI_GUILDFORD, RELAY_DEFAULT, RELAY_LABEL, relayLegs, relayName, relayOf } from '../lib/relay';
import type { Session } from '../types';
import { ownScramble, type OwnScramble } from './ownScrambles';
export type EventGroup = 'wca' | 'extra' | 'train' | 'relay' | 'big';
/** Treino de última camada: F2L resolvido e a camada de cima sorteada. */
export type TrainSet = 'pll' | 'oll' | 'll' | 'zbll';
export interface EventDef {
  /** até 12 caracteres: é o limite que o servidor aceita numa sala */ id: string; label: string;
  /** aceita Smart Cube: só modalidades de cubo 3x3 */ cube: boolean; group: EventGroup;
  /** evento do cubing.js que gera o scramble (padrão: o próprio id); vários = relay, um scramble por linha */ gen?: string | string[];
  train?: TrainSet;
  /** scramble do próprio app (ownScrambles.ts); `size`: lado do cubo grande */ own?: OwnScramble; size?: number;
  /** saiu da lista: só aparece para quem já tem solves nela */ old?: boolean;
}
/**
 * WCA: as 17 do Regulamento de 01/04/2026 (art. 9b) e o FTO, oficial a partir de 02/01/2027.
 * Não oficiais e treinos de caso vêm depois; os ids existentes não mudam, porque estão nos dados salvos.
 */
export const EVENTS: EventDef[] = [
  { id: '333', label: '3x3', cube: true, group: 'wca' }, { id: '222', label: '2x2', cube: false, group: 'wca' }, { id: '444', label: '4x4', cube: false, group: 'wca' },
  { id: '555', label: '5x5', cube: false, group: 'wca' }, { id: '666', label: '6x6', cube: false, group: 'wca' }, { id: '777', label: '7x7', cube: false, group: 'wca' },
  { id: '333bf', label: '3x3 Blind', cube: true, group: 'wca' }, { id: '333fm', label: '3x3 Fewest Moves', cube: false, group: 'wca' }, { id: '333oh', label: '3x3 OH', cube: true, group: 'wca' },
  { id: 'clock', label: 'Clock', cube: false, group: 'wca' }, { id: 'minx', label: 'Megaminx', cube: false, group: 'wca' }, { id: 'pyram', label: 'Pyraminx', cube: false, group: 'wca' },
  { id: 'skewb', label: 'Skewb', cube: false, group: 'wca' }, { id: 'sq1', label: 'Square-1', cube: false, group: 'wca' }, { id: '444bf', label: '4x4 Blind', cube: false, group: 'wca' },
  { id: '555bf', label: '5x5 Blind', cube: false, group: 'wca' }, { id: '333mbf', label: '3x3 Multi-Blind', cube: false, group: 'wca' }, { id: 'fto', label: 'FTO', cube: false, group: 'wca' },
  { id: '222oh', label: '2x2 OH', cube: false, group: 'extra', gen: '222', old: true }, { id: '444oh', label: '4x4 OH', cube: false, group: 'extra', gen: '444', old: true },
  { id: 'kilominx', label: 'Kilominx', cube: false, group: 'extra' }, { id: 'mtetram', label: 'Master Pyraminx', cube: false, group: 'extra', gen: 'master_tetraminx' },
  { id: 'gigaminx', label: 'Gigaminx', cube: false, group: 'extra', own: 'giga' }, { id: 'ivy', label: 'Ivy Cube', cube: false, group: 'extra', own: 'ivy' },
  { id: 'redi', label: 'Redi Cube', cube: false, group: 'extra', gen: 'redi_cube' }, { id: 'babyfto', label: 'Baby FTO', cube: false, group: 'extra', gen: 'baby_fto' },
  { id: 'tr_pll', label: tl`Treino: PLL`, cube: true, group: 'train', train: 'pll' }, { id: 'tr_oll', label: tl`Treino: OLL`, cube: true, group: 'train', train: 'oll' },
  { id: 'tr_zbll', label: tl`Treino: ZBLL`, cube: true, group: 'train', train: 'zbll' }, { id: 'tr_ll', label: tl`Treino: última camada`, cube: true, group: 'train', train: 'll' },
  { id: 'guildford', label: 'Guildford', cube: false, group: 'relay', gen: GUILDFORD }, { id: 'miniguild', label: 'Mini Guildford', cube: false, group: 'relay', gen: MINI_GUILDFORD },
  { id: 'relay234', label: 'Relay 2-3-4', cube: false, group: 'relay', gen: ['222', '333', '444'] }, /* os cubos vêm da sessão: lib/relay.ts */ { id: 'relay', label: 'Relay', cube: false, group: 'relay', gen: relayLegs(RELAY_DEFAULT) },
  ...[8, 9, 10, 11, 12, 13].map((n): EventDef => ({ id: `${n}`.repeat(3), label: `${n}x${n}`, cube: false, group: 'big', own: 'big', size: n })),
];
export const GROUPS: { id: EventGroup; label: string }[] = [{ id: 'wca', label: 'WCA' }, { id: 'extra', label: tl`Não oficiais` }, { id: 'train', label: tl`Treino de casos (3x3)` }, { id: 'relay', label: 'Relays' }, { id: 'big', label: 'Big Cubes' }];
export interface Category { id: EventGroup; label: string; events: string[] }
/** Primeiro seletor do painel da sessão. Toda modalidade está em exatamente uma categoria, menos as que saíram da lista (`old`). */
export const CATEGORIES: Category[] = GROUPS.map((g) => ({ ...g, events: EVENTS.filter((e) => e.group === g.id && !e.old).map((e) => e.id) }));
export const categoryOf = (event: string): Category => CATEGORIES.find((c) => c.id === eventDef(event)?.group) ?? CATEGORIES[0];
export const eventDef = (id: string) => EVENTS.find((e) => e.id === id);
export const eventLabel = (id: string) => eventDef(id)?.label ?? id;
/** Nome da modalidade; no relay personalizado, com os cubos. */
export const sessionLabel = (s: Pick<Session, 'event' | 'relay'>) => (s.event === 'relay' ? `Relay ${relayName(relayOf(s))}` : eventLabel(s.event));
export const isRelay = (event: string) => Array.isArray(eventDef(event)?.gen);
export const usesSmartCube = (event: string) => !!eventDef(event)?.cube;
/** No Blind, a memorização faz parte do tempo: o cubo não pode ser a fonte do tempo (ele só começaria no 1º giro). */
export const cubeClockAllowed = (event: string) => event !== '333bf';
/** Multi-Blind: o app não gera scrambles no timer (a pessoa embaralha os seus cubos); só registra a tentativa. */
export const noScramble = (event: string) => event === '333mbf';
/** O import dinâmico mantém o cubing.js fora do pacote principal: o worker dele não pode carregar código que usa o DOM. */
export async function generateScramble(event: string, /** cubos do relay personalizado (lib/relay.ts) */ relay?: string): Promise<string> {
  const def = eventDef(event);
  if (def?.train) return (await import('./trainScrambles')).trainScramble(def.train);
  if (def?.own) return ownScramble(def.own, def.size);
  const { randomScrambleForEvent } = await import('cubing/scramble');
  const one = async (e: string) => (await randomScrambleForEvent(e)).toString();
  const gen = event === 'relay' && relay ? relayLegs(relay) : def?.gen ?? event;
  if (Array.isArray(gen)) { const out: string[] = []; for (const g of gen) out.push(`${RELAY_LABEL[g] ?? g}: ${(await one(eventDef(g)?.gen as string ?? g)).replace(/\s*\n\s*/g, ' ')}`); return out.join('\n'); }
  return one(gen);
}
/** Arruma um scramble digitado ou colado: devolve o texto limpo, ou null se a notação não for reconhecida. No relay, uma linha por cubo ("2x2: R U…"). */
export async function readScramble(event: string, raw: string): Promise<string | null> {
  const lines = raw.replace(/[\u2018\u2019\u2032`]/g, "'").split('\n').map((l) => l.trim().replace(/\s+/g, ' ')).filter(Boolean); if (!lines.length || raw.length > 20000) return null;
  const relay = isRelay(event), { Alg } = await import('cubing/alg');
  try { for (const l of lines) if (!Alg.fromString(relay ? l.replace(/^[^:]+:\s*/, '') : l).experimentalNumChildAlgNodes()) return null; } catch { return null; }
  return lines.join(relay || event === 'minx' || event === 'gigaminx' ? '\n' : ' ');
}
/** Giros que levam do estado alcançado por `history` (a partir do cubo resolvido) ao estado do `scramble`. Como o ONCUBE Timer: resolve "scramble desfeito, depois history". */
export async function routeTo(history: string, scramble: string): Promise<string[]> {
  const [{ experimentalSolve3x3x3IgnoringCenters }, { cube3x3x3 }, { Alg }] = await Promise.all([import('cubing/search'), import('cubing/puzzles'), import('cubing/alg')]);
  const p = (await cube3x3x3.kpuzzle()).defaultPattern().applyAlg(new Alg(scramble).invert()).applyAlg(history);
  return (await experimentalSolve3x3x3IgnoringCenters(p)).toString().split(/\s+/).filter(Boolean);
}
