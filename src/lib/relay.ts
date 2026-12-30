import type { Session } from '../types';
/** Relays: vários cubos numa solve só, um scramble por linha ("3x3: R U…"). O personalizado guarda na sessão quantos cubos de cada (`Session.relay`). */
export const RELAY_CUBES = ['222', '333', '444', '555', '666', '777'], RELAY_MAX = 10, RELAY_DEFAULT = '1,1,1,0,0,0';
/** Cubos que o relay personalizado oferece. Novos só no fim: a posição de cada um está gravada em `Session.relay`. */
export const RELAY_CHOICES = [...RELAY_CUBES, '333oh', 'skewb', 'minx', 'sq1', 'pyram', 'fto'];
/** Mini Guildford e Guildford, sem o 3x3 com os pés, que saiu das regras da WCA. */
const REST = ['333oh', 'clock', 'minx', 'pyram', 'skewb', 'sq1'];
export const GUILDFORD = [...RELAY_CUBES, ...REST], MINI_GUILDFORD = [...RELAY_CUBES.slice(0, 4), ...REST];
/** Nome de cada parte, que abre a linha do scramble. Não é traduzido: vai gravado nos solves. */
export const RELAY_LABEL: Record<string, string> = { '222': '2x2', '333': '3x3', '444': '4x4', '555': '5x5', '666': '6x6', '777': '7x7', '333oh': '3x3 OH', clock: 'Clock', minx: 'Megaminx', pyram: 'Pyraminx', skewb: 'Skewb', sq1: 'Square-1', fto: 'FTO' };
/** Quantidades na ordem de RELAY_CHOICES, separadas por vírgula; null se não forem válidas. Sem side events são só as seis do 2x2 ao 7x7, como nas sessões antigas: os zeros do fim são cortados. */
export function cleanRelay(x: unknown): string | null {
  if (typeof x !== 'string' || !/^\d{1,2}(,\d{1,2}){5,11}$/.test(x)) return null;
  const n = x.split(',').map(Number); while (n.length > RELAY_CUBES.length && !n.at(-1)) n.pop(); return n.some((v) => v > 0) && n.every((v) => v <= RELAY_MAX) ? n.join(',') : null;
}
/** Uma quantidade por item de RELAY_CHOICES. */
export const relayCounts = (key: string) => { const n = key.split(',').map(Number); return RELAY_CHOICES.map((_, i) => n[i] ?? 0); };
/** Composição do relay personalizado; '' nas outras modalidades. */
export const relayOf = (s: Pick<Session, 'event' | 'relay'>) => (s.event === 'relay' ? cleanRelay(s.relay) ?? RELAY_DEFAULT : '');
export const relayLegs = (key: string) => relayCounts(key).flatMap((n, i) => Array<string>(n).fill(RELAY_CHOICES[i]));
/** "2-3-4", ou "2x2 + 3x3 ×2" quando algum se repete; os side events vêm depois: "2-3-4 + Skewb". */
export function relayName(key: string): string {
  const on = relayCounts(key).map((n, i) => ({ n, i, label: `${RELAY_LABEL[RELAY_CHOICES[i]]}${n > 1 ? ` ×${n}` : ''}` })).filter((x) => x.n), nxn = on.filter((x) => x.i < RELAY_CUBES.length), side = on.slice(nxn.length);
  return [...(nxn.length > 1 && nxn.every((x) => x.n === 1) ? [nxn.map((x) => x.i + 2).join('-')] : nxn.map((x) => x.label)), ...side.map((x) => x.label)].join(' + ');
}
/** Resultados comparáveis: mesma modalidade e, no relay personalizado, os mesmos cubos. */
export const sameEvent = (a: Pick<Session, 'event' | 'relay'>, b: Pick<Session, 'event' | 'relay'>) => a.event === b.event && relayOf(a) === relayOf(b);
/** Chave das metas (`Settings.goals`). */
export const goalKey = (s: Pick<Session, 'event' | 'relay'>) => (s.event === 'relay' ? `relay:${relayOf(s)}` : s.event);
/** Separa o nome do cubo dos movimentos de uma linha. */
export const splitLeg = (line: string) => { const m = /^([^:]+):\s*/.exec(line); return { name: m?.[1] ?? '', prefix: m?.[0] ?? '', alg: line.slice(m?.[0].length ?? 0) }; };
