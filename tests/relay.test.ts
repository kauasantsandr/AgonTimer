import { describe, expect, it } from 'vitest';
import { GUILDFORD, MINI_GUILDFORD, cleanRelay, goalKey, relayLegs, relayName, relayOf, sameEvent, splitLeg } from '../src/lib/relay';
import { generateScramble, sessionLabel } from '../src/services/scrambles';
import { readScramble } from '../src/services/readScramble';
import { drawParts } from '../src/components/ScrambleDraw';
import { scramblePieces } from '../src/cube/scramblePieces';
import { backupText, mergeImport, readImport, readSync, type Incoming } from '../src/lib/backup';
import { syncMerge, syncText } from '../src/lib/sync';
import { newRecords } from '../src/lib/records';
import { metric } from '../src/lib/result';
import type { Data } from '../src/store/persistence';
import type { Session, Solve } from '../src/types';
const sv = (id: string, t = 9000, ts = 1, scr = ''): Solve => ({ id, t, pen: 0, scr, c: '', ts }), rel = (id: string, relay: string, solves: Solve[]): Session => ({ id, name: id, event: 'relay', relay, solves });
const data = (...sessions: Session[]): Data => ({ sessions, cur: sessions[0].id, set: { theme: 'dark', insp: false, hold: 300, name: 'A', serverUrl: '' } });
describe('cubos do relay', () => {
  it('aceita só quantidades válidas, com ao menos um cubo', () => { expect(cleanRelay('1,2,0,0,0,10')).toBe('1,2,0,0,0,10'); for (const x of ['0,0,0,0,0,0', '1,1,1', '11,0,0,0,0,0', '1,1,1,0,0,0,0,0,0,0,0,0,1', '-1,1,0,0,0,0', null, 5]) expect(cleanRelay(x), String(x)).toBeNull(); });
  it('nome e ordem dos cubos', () => { expect(relayName('1,1,1,0,0,0')).toBe('2-3-4'); expect(relayName('1,2,0,0,0,0')).toBe('2x2 + 3x3 ×2'); expect(relayName('0,0,0,0,0,1')).toBe('7x7'); expect(relayLegs('1,2,0,0,0,1')).toEqual(['222', '333', '333', '777']); expect(sessionLabel(rel('a', '1,1,0,0,0,0', []))).toBe('Relay 2-3'); });
  it('side events entram depois dos cubos, e as chaves antigas continuam iguais', () => {
    const k = '1,1,1,0,0,0,1,1,0,0,0,2'; expect(cleanRelay(k)).toBe(k); expect(relayLegs(k)).toEqual(['222', '333', '444', '333oh', 'skewb', 'fto', 'fto']); expect(relayName(k)).toBe('2-3-4 + 3x3 OH + Skewb + FTO ×2'); expect(relayName('0,0,0,0,0,0,0,0,1')).toBe('Megaminx');
    expect(cleanRelay('1,1,1,0,0,0,0,0,0,0,0,0')).toBe('1,1,1,0,0,0'); expect(cleanRelay(k + ',1')).toBeNull(); expect(sameEvent(rel('a', '1,1,1,0,0,0', []), rel('b', '1,1,1,0,0,0,0,0', []))).toBe(true);
  });
  it('Guildford tem 12 cubos e o Mini, 10, sem 6x6 e 7x7', () => { expect(GUILDFORD).toHaveLength(12); expect(MINI_GUILDFORD).toEqual(GUILDFORD.filter((x) => x !== '666' && x !== '777')); });
  it('só compara relays com os mesmos cubos; sem cubos gravados, vale 2-3-4', () => {
    const a = rel('a', '1,1,0,0,0,0', []), b = rel('b', '1,1,1,0,0,0', []); expect(sameEvent(a, b)).toBe(false); expect(sameEvent(b, { event: 'relay' })).toBe(true); expect(relayOf({ event: '333' })).toBe(''); expect(goalKey(a)).not.toBe(goalKey(b)); expect(goalKey({ event: '333' })).toBe('333');
  });
  it('recorde de um relay não conta o de outro', () => { const s = (relay: string) => [rel('a', '1,1,0,0,0,0', [sv('x', 5000)]), rel('b', relay, [sv('y', 4000)])]; expect(newRecords(s('1,1,0,0,0,0'), 'y', metric)).toHaveLength(1); expect(newRecords(s('1,1,1,0,0,0'), 'y', metric)).toEqual([]); });
});
describe('scramble do relay', () => {
  it('uma linha por cubo, na ordem, com as repetições', async () => { expect((await generateScramble('relay', '1,2,0,0,0,0')).split('\n').map((l) => splitLeg(l).name)).toEqual(['2x2', '3x3', '3x3']); }, 60000);
  it('Mini Guildford: cada cubo numa linha só, com o desenho certo e a notação aceita', async () => {
    const s = await generateScramble('miniguild'), parts = drawParts('miniguild', s);
    expect(parts.map((p) => p.puzzle)).toEqual(['2x2x2', '3x3x3', '4x4x4', '5x5x5', '3x3x3', 'clock', 'megaminx', 'pyraminx', 'skewb', 'square1']); expect(parts.every((p) => p.alg.length > 5)).toBe(true); expect(await readScramble('miniguild', s)).toEqual({ scr: s });
  }, 120000);
  it('side events: scramble, desenho e leitura de cada um', async () => {
    const k = '0,0,0,0,0,0,1,1,1,1,1,1', s = await generateScramble('relay', k); expect(drawParts('relay', s).map((p) => p.puzzle)).toEqual(['3x3x3', 'skewb', 'megaminx', 'square1', 'pyraminx', 'fto']); expect(await readScramble('relay', s, { relay: k })).toEqual({ scr: s });
  }, 120000);
  it('nome com espaço não vira movimento', () => { expect(scramblePieces('miniguild', '3x3 OH: R U')).toEqual([{ text: '3x3 OH: ' }, { text: 'R', upTo: '3x3 OH: R' }, { text: ' ' }, { text: 'U', upTo: '3x3 OH: R U' }]); });
});
describe('relay nos dados', () => {
  it('o backup guarda os cubos e o scramble longo inteiro', () => { const scr = 'R '.repeat(6000).trim(), s = readImport(backupText(data(rel('a', '1,2,0,0,0,0', [sv('x', 9000, 1, scr)])))).sessions[0]; expect(s.extra?.relay).toBe('1,2,0,0,0,0'); expect(s.solves[0].scr).toBe(scr); });
  it('importar não junta relays de cubos diferentes', () => {
    const mine = data(rel('s1', '1,1,0,0,0,0', [sv('x')])), inc = [{ id: 's1', name: 'n', event: 'relay', solves: [sv('x'), sv('y')], extra: { relay: '1,1,1,0,0,0' } }] as (Incoming & { event: string })[]; let n = 0;
    expect(mergeImport(mine, inc, () => 'n' + n++).data.sessions.map((s) => [s.relay, s.solves.length])).toEqual([['1,1,0,0,0,0', 1], ['1,1,1,0,0,0', 1]]);
  });
  it('sincronizar: a sessão vazia segue os cubos do outro aparelho; com solves dos dois lados, são duas', () => {
    let n = 0; const id = () => 'n' + n++, merge = (a: Data, b: Data) => syncMerge(a, readSync(syncText(b)), new Set(['s1']), id, 10).sessions.map((s) => s.relay).sort();
    const a = data(rel('s1', '1,1,0,0,0,0', [])), b = data(rel('s1', '1,1,1,0,0,0', [sv('y')])), c = data(rel('s1', '1,1,0,0,0,0', [sv('x')]));
    expect(merge(a, b)).toEqual(['1,1,1,0,0,0']); expect(merge(b, a)).toEqual(['1,1,1,0,0,0']); expect(merge(c, b)).toEqual(['1,1,0,0,0,0', '1,1,1,0,0,0']);
  });
});
