import type { Session } from '../types';
/** Relays: vários cubos numa solve só, um scramble por linha ("3x3: R U…"). O personalizado guarda na sessão quantos cubos de cada (`Session.relay`). */
export const RELAY_CUBES = ['222', '333', '444', '555', '666', '777'], RELAY_MAX = 10, RELAY_DEFAULT = '1,1,1,0,0,0';
/** Mini Guildford e Guildford, sem o 3x3 com os pés, que saiu das regras da WCA. */
const REST = ['333oh', 'clock', 'minx', 'pyram', 'skewb', 'sq1'];
export const GUILDFORD = [...RELAY_CUBES, ...REST], MINI_GUILDFORD = [...RELAY_CUBES.slice(0, 4), ...REST];
/** Nome de cada parte, que abre a linha do scramble. Não é traduzido: vai gravado nos solves. */
export const RELAY_LABEL: Record<string, string> = { '222': '2x2', '333': '3x3', '444': '4x4', '555': '5x5', '666': '6x6', '777': '7x7', '333oh': '3x3 OH', clock: 'Clock', minx: 'Megaminx', pyram: 'Pyraminx', skewb: 'Skewb', sq1: 'Square-1' };
/** Quantidades do 2x2 ao 7x7, separadas por vírgula; null se não forem válidas. */
export function cleanRelay(x: unknown): string | null {
  if (typeof x !== 'string' || !/^\d{1,2}(,\d{1,2}){5}$/.test(x)) return null;
  const n = x.split(',').map(Number); return n.some((v) => v > 0) && n.every((v) => v <= RELAY_MAX) ? n.join(',') : null;
}
export const relayCounts = (key: string) => key.split(',').map(Number);
/** Composição do relay personalizado; '' nas outras modalidades. */
export const relayOf = (s: Pick<Session, 'event' | 'relay'>) => (s.event === 'relay' ? cleanRelay(s.relay) ?? RELAY_DEFAULT : '');
export const relayLegs = (key: string) => relayCounts(key).flatMap((n, i) => Array<string>(n).fill(RELAY_CUBES[i]));
/** "2-3-4", ou "2x2 + 3x3 ×2" quando algum se repete. */
export function relayName(key: string): string {
  const on = relayCounts(key).map((n, i) => ({ n, size: i + 2 })).filter((x) => x.n);
  return on.length > 1 && on.every((x) => x.n === 1) ? on.map((x) => x.size).join('-') : on.map((x) => `${x.size}x${x.size}${x.n > 1 ? ` ×${x.n}` : ''}`).join(' + ');
}
/** Resultados comparáveis: mesma modalidade e, no relay personalizado, os mesmos cubos. */
export const sameEvent = (a: Pick<Session, 'event' | 'relay'>, b: Pick<Session, 'event' | 'relay'>) => a.event === b.event && relayOf(a) === relayOf(b);
/** Chave das metas (`Settings.goals`). */
export const goalKey = (s: Pick<Session, 'event' | 'relay'>) => (s.event === 'relay' ? `relay:${relayOf(s)}` : s.event);
/** Separa o nome do cubo dos movimentos de uma linha. */
export const splitLeg = (line: string) => { const m = /^([^:]+):\s*/.exec(line); return { name: m?.[1] ?? '', prefix: m?.[0] ?? '', alg: line.slice(m?.[0].length ?? 0) }; };
