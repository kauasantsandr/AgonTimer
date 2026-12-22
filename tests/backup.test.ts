import { describe, it, expect } from 'vitest';
import { backupText, mergeImport, readImport, type Incoming } from '../src/lib/backup';
import type { Data } from '../src/store/persistence';
import type { Solve } from '../src/types';
const solve = (id: string, p: Partial<Solve> = {}): Solve => ({ id, t: 10000, pen: 0, scr: 'R U', c: '', ts: 1000, ...p });
const data = (solves: Solve[], p: Partial<Data> = {}): Data => ({ sessions: [{ id: 's1', name: 'Sessão 1', event: '333', solves }], cur: 's1', set: { theme: 'light', insp: true, hold: 300, name: 'A', serverUrl: 'http://mal' }, ...p });
let n = 0; const uid = () => 'n' + n++;
const all = (x: Incoming[]) => x.map((s) => ({ ...s, event: s.event ?? '333' }));
describe('backup do AgonTimer', () => {
  it('ida e volta sem perder nada', () => {
    const full = [solve('a', { mv: "R@0 U'@120", f0: 'U'.repeat(54), src: 'smart-cube', tags: ['Lockup'], c: 'x' }), solve('b', { fm: 25, sol: 'R U', pen: 'DNF' }), solve('c', { mb: [3, 4], pen: 2 })];
    const d = data(full); d.sessions[0].set = { hold: 550 }; d.sessions[0].method = 'gan';
    const f = readImport(backupText(d)); expect(f.sessions[0].solves).toEqual(full); expect(f.skipped).toBe(0);
    const r = mergeImport(data([]), all(f.sessions), uid); expect(r).toMatchObject({ sessions: 0, solves: 3 }); expect(r.data.sessions[0]).toMatchObject({ method: 'gan', set: { hold: 550 }, solves: full });
  });
  it('importar de novo não duplica, e nada do que existe muda', () => {
    const now = data([solve('a', { c: 'editado' })]), r = mergeImport(now, all(readImport(backupText(data([solve('a'), solve('b')]))).sessions), uid);
    expect(r.solves).toBe(1); expect(r.data.sessions[0].solves[0].c).toBe('editado'); expect(mergeImport(r.data, all(readImport(backupText(data([solve('a'), solve('b')]))).sessions), uid).data).toBe(r.data);
  });
  it('"s1" de outro navegador não se mistura com a "s1" daqui', () => {
    const f = readImport(backupText(data([solve('z')]))), r = mergeImport(data([solve('a')]), all(f.sessions), uid);
    expect(r.data.sessions.map((s) => s.solves.map((x) => x.id))).toEqual([['a'], ['z']]); expect(r.data.sessions[1].id).not.toBe('s1');
    const outra = mergeImport(data([]), [{ ...all(f.sessions)[0], event: '222' }], uid); expect(outra.data.sessions.map((s) => s.event)).toEqual(['333', '222']);
  });
  it('sessão excluída volta com id novo, senão outra aba a apagaria', () => { const r = mergeImport(data([], { del: ['velha'] }), [{ id: 'velha', name: 'V', event: '222', solves: [solve('v')] }], uid); expect(r.data.sessions[1].id).not.toBe('velha'); });
  it('ajustes: só os conhecidos e válidos, e nunca o servidor', () => {
    const f = readImport(JSON.stringify({ sessions: [{ id: 'a', name: 'A', event: '333', solves: [solve('a')] }], set: { theme: 'light', hold: 'x', serverUrl: 'http://mal', hide: { nav: 1 }, inspS: 9999, sounds: true, __proto__: 1, estranho: 1 } }));
    expect(f.set).toEqual({ theme: 'light', sounds: true });
  });
  it('solves com campos inválidos ficam de fora ou são corrigidos', () => {
    const f = readImport(JSON.stringify({ sessions: [{ id: 'a', name: 'A', event: 'nada', solves: [null, 3, { id: 'x' }, { id: 'y', t: -1 }, { id: 'z', t: 5, pen: 'oi', scr: 9, c: {}, ts: 'x', mb: [1], f0: '<b>', tags: [1, 'ok'] }] }] }));
    expect(f.skipped).toBe(4); expect(f.sessions[0]).toMatchObject({ event: null, hint: 'nada' }); expect(f.sessions[0].solves).toEqual([{ id: 'z', t: 5, pen: 0, scr: '', c: '', ts: 0, tags: ['ok'] }]);
  });
  it('recusa o que não é backup', () => { for (const x of ['', 'oi', '[]', '{}', 'null', '{"sessions":[]}']) expect(() => readImport(x)).toThrow(); });
});
describe('csTimer', () => {
  const file = JSON.stringify({
    session1: [[[0, 12345], 'R U R\'', 'bom', 1700000000], [[2000, 9870], 'F2', '', 1700000100], [[-1, 8000], 'D', '', 1700000200], [[0, 15000, 9000, 5000], 'L', '', 1700000300], ['ruim']],
    session2: [[[0, 3000], 'U', '', 1700000000]], session3: [[[0, 1000], '', '', 1700000000]], session4: [],
    properties: { sessionData: JSON.stringify({ 1: { name: 'Treino', opt: {}, rank: 2 }, 2: { name: 2, opt: { scrType: '222so' }, rank: 1 }, 3: { name: 'Roux', opt: { scrType: 'cmll' }, rank: 3 } }) },
  });
  it('tempos, penalidades, comentário, data, nomes, ordem e modalidades', () => {
    const f = readImport(file); expect(f).toMatchObject({ from: 'csTimer', skipped: 1 }); expect(f.set).toBeUndefined();
    expect(f.sessions.map((s) => [s.name, s.event, s.hint])).toEqual([['csTimer 2', '222', '222so'], ['Treino', '333', '333'], ['Roux', null, 'cmll']]);
    expect(f.sessions[1].solves.map(({ id: _, ...s }) => s)).toEqual([{ t: 12345, pen: 0, scr: "R U R'", c: 'bom', ts: 1700000000000 }, { t: 9870, pen: 2, scr: 'F2', c: '', ts: 1700000100000 }, { t: 8000, pen: 'DNF', scr: 'D', c: '', ts: 1700000200000 }, { t: 15000, pen: 0, scr: 'L', c: '', ts: 1700000300000 }]);
  });
  it('sessões guardadas como texto também são lidas, e reimportar não duplica', () => {
    const d = JSON.parse(file); d.session1 = JSON.stringify(d.session1); d.properties = JSON.stringify(d.properties); const f = readImport(JSON.stringify(d)); expect(f.sessions[1].solves.length).toBe(4);
    const one = mergeImport(data([]), all(f.sessions), uid); expect(one.solves).toBe(6); expect(mergeImport(one.data, all(readImport(file).sessions), uid).solves).toBe(0);
  });
  it('linhas idênticas são solves diferentes', () => { const row = [[0, 1000], '', '', 0], f = readImport(JSON.stringify({ session1: [row, row] })); expect(new Set(f.sessions[0].solves.map((s) => s.id)).size).toBe(2); });
});
describe('UkraTimer', () => {
  const sess = (id: string, scrambleType: string) => ({ sessionId: id, name: id, scrambleType });
  const txt = JSON.stringify({
    session1: [[[2000, 12345], 'R U', 'bom', 1700000000]], session2: [[[-1, 9000], 'U', '', 1700000001]], session3: [[[0, 8000], 'F', '', 1700000002]], session4: [[[0, 1500], 'L', '', 1700000003]],
    properties: { ukraTimerMeta: JSON.stringify({ version: 3, sessions: [sess('a', '333'), sess('b', 'fto'), sess('c', 'cmll'), sess('d', 'll')] }), sessionData: JSON.stringify({ 1: { name: 'a', opt: {}, rank: 1, ukraTimerSessionId: 'a' }, 2: { name: 'b', opt: {}, rank: 2, ukraTimerSessionId: 'b' }, 3: { name: 'c', opt: {}, rank: 3, ukraTimerSessionId: 'c' }, 4: { name: 'd', opt: { scrType: 'oll' }, rank: 4, ukraTimerSessionId: 'd' } }) },
  });
  it('lê o arquivo em formato csTimer sem trocar FTO e casos por 3x3', () => {
    const f = readImport(txt); expect(f.from).toBe('UkraTimer'); expect(f.sessions.map((s) => [s.event, s.hint])).toEqual([['333', '333'], ['fto', 'fto'], [null, 'cmll'], ['tr_oll', 'll']]);
    expect(f.sessions[0].solves[0]).toMatchObject({ t: 12345, pen: 2, c: 'bom', ts: 1700000000000 });
  });
});
describe('CubeDesk', () => {
  it('segundos viram ms; uma sessão com duas modalidades vira duas; treino fica de fora', () => {
    const f = readImport(JSON.stringify({ sessions: [{ id: 'k', name: 'Dia' }], solves: [
      { id: '1', time: 14.34, raw_time: 12.34, plus_two: true, dnf: false, cube_type: '333', scramble: 'R', session_id: 'k', ended_at: '1700000000000', notes: 'n' },
      { id: '2', time: -1, raw_time: 5, dnf: true, event_type: 'pyram', session_id: 'k', started_at: '2023-11-14T22:13:20.000Z' }, { id: '3', raw_time: 1, trainer_name: 'PLL' }, { id: '4', raw_time: 1, session_id: 'sumiu' }] }));
    expect(f.skipped).toBe(1); expect(f.sessions.map((s) => s.event)).toEqual(['333', 'pyram']);
    expect(f.sessions[0].solves[0]).toMatchObject({ t: 12340, pen: 2, c: 'n', ts: 1700000000000 }); expect(f.sessions[1].solves[0]).toMatchObject({ t: 5000, pen: 'DNF', ts: 1700000000000 });
  });
});
