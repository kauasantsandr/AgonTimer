import { describe, it, expect } from 'vitest';
import { BACKUP_KEY, KEY, openStore, type Data } from '../src/store/persistence';
import type { Solve } from '../src/types';
const DEF: Data = { sessions: [{ id: 's1', name: 'Sessão 1', event: '333', solves: [] }], cur: 's1', set: { theme: 'dark', insp: true, hold: 300, name: 'A', serverUrl: 'x' } };
const mem = (init: Record<string, string> = {}) => { const m = new Map(Object.entries(init)); return { full: false, getItem: (k: string) => m.get(k) ?? null, setItem(k: string, v: string) { if (this.full) throw new Error('quota'); m.set(k, v); }, m }; };
const solve = (id: string, ts = 1): Solve => ({ id, t: 1000, pen: 0, scr: '', c: '', ts });
type S = ReturnType<typeof openStore>;
const add = (s: S, x: Solve) => { s.own(x.id); s.commit((d) => ({ ...d, sessions: d.sessions.map((y) => (y.id === d.cur ? { ...y, solves: [...y.solves, x] } : y)) })); };
const remove = (s: S, id: string) => { s.disown(id); s.commit((d) => ({ ...d, sessions: d.sessions.map((y) => ({ ...y, solves: y.solves.filter((x) => x.id !== id) })) })); };
const saved = (m: ReturnType<typeof mem>) => (JSON.parse(m.getItem(KEY)!) as Data).sessions.flatMap((s) => s.solves.map((x) => x.id)).sort();
describe('persistência com duas abas', () => {
  it('gravações alternadas mantêm os solves das duas, mesmo sem evento storage', () => { const m = mem(), a = openStore(m, DEF), b = openStore(m, DEF); for (let i = 0; i < 20; i++) { add(a, solve('a' + i)); add(b, solve('b' + i)); } expect(saved(m).length).toBe(40); });
  it('gravação por cima (leitura atrasada da outra aba) é recuperada', () => {
    const m = mem(), a = openStore(m, DEF); const antigo = JSON.stringify(DEF); add(a, solve('a1', 2));
    const b = openStore(mem({ [KEY]: antigo }), DEF); add(b, solve('b1', 1)); m.setItem(KEY, JSON.stringify(b.get())); // b não viu a1
    a.sync(); expect(saved(m)).toEqual(['a1', 'b1']); expect(a.get().sessions[0].solves.map((x) => x.id)).toEqual(['b1', 'a1']); // em ordem de data
  });
  it('exclusão em outra aba não ressuscita o solve depois da janela', () => { let t = 0; const m = mem(), a = openStore(m, DEF, () => t), b = openStore(m, DEF, () => t); add(a, solve('x')); t = 6000; b.sync(); remove(b, 'x'); a.sync(); add(a, solve('y')); expect(saved(m)).toEqual(['y']); });
  it('edição e ajustes de uma aba não desfazem os da outra', () => {
    const m = mem(), a = openStore(m, DEF), b = openStore(m, DEF); add(a, solve('x')); b.commit((d) => ({ ...d, set: { ...d.set, theme: 'light' } })); a.commit((d) => ({ ...d, set: { ...d.set, hold: 500 } }));
    expect(saved(m)).toEqual(['x']); expect(a.get().set).toMatchObject({ theme: 'light', hold: 500 });
  });
  it('cada aba mantém a sua sessão selecionada', () => {
    const m = mem(), a = openStore(m, DEF), b = openStore(m, DEF); b.commit((d) => ({ ...d, sessions: [...d.sessions, { id: 's2', name: 'B', event: '222', solves: [] }], cur: 's2' }));
    a.sync(); expect(a.get().cur).toBe('s1'); expect(a.get().sessions.length).toBe(2); add(a, solve('a')); add(b, solve('b')); const d = JSON.parse(m.getItem(KEY)!) as Data; expect(d.sessions.map((s) => s.solves.map((x) => x.id))).toEqual([['a'], ['b']]);
  });
});
describe('sessões excluídas', () => {
  it('não voltam por outra aba que ainda as tem em memória, e os outros dados ficam', () => {
    const two: Data = { ...DEF, sessions: [...DEF.sessions, { id: 's2', name: 'B', event: '222', solves: [solve('z')] }] }; const m = mem({ [KEY]: JSON.stringify(two) }), a = openStore(m, DEF), b = openStore(m, DEF);
    b.commit((d) => ({ ...d, cur: 's2' })); a.commit((d) => ({ ...d, sessions: d.sessions.filter((s) => s.id !== 's2'), del: ['s2'] }));
    b.sync(); expect(b.get().cur).toBe('s1'); add(b, solve('n')); const d = JSON.parse(m.getItem(KEY)!) as Data; expect(d.sessions.map((s) => s.id)).toEqual(['s1']); expect(saved(m)).toEqual(['n']);
  });
});
describe('dados existentes', () => {
  it('lê o formato cubing.v2 atual sem alterá-lo', () => { const raw = JSON.stringify({ ...DEF, sessions: [{ ...DEF.sessions[0], solves: [solve('v')] }] }); const m = mem({ [KEY]: raw }); openStore(m, DEF); expect(m.getItem(KEY)).toBe(raw); });
  it('migra cubing.v1', () => { const m = mem({ 'cubing.v1': JSON.stringify({ sessions: [{ id: 1, name: 'V', solves: [{ t: 5, pen: 0, scr: '', ts: 1 }] }], cur: 1, set: {} }) }); expect(openStore(m, DEF).get().sessions[0]).toMatchObject({ id: 's1', name: 'V' }); expect(saved(m).length).toBe(1); });
  it('conteúdo ilegível é copiado antes de ser substituído', () => { for (const bad of ['{quebrado', '{"sessions":[]}', '{"sessions":[null]}']) { const m = mem({ [KEY]: bad }); const s = openStore(m, DEF); add(s, solve('n')); expect(m.getItem(BACKUP_KEY)).toBe(bad); expect(saved(m)).toEqual(['n']); } });
  it('falha de gravação não perde o solve: ele entra na próxima que funcionar', () => { let t = 0; const m = mem(), a = openStore(m, DEF, () => t); add(a, solve('1')); m.full = true; add(a, solve('2', 2)); t = 60000; add(a, solve('3', 3)); m.full = false; add(a, solve('4', 4)); expect(saved(m)).toEqual(['1', '2', '3', '4']); });
});
describe('leitura reaproveitada', () => {
  it('cada alteração parte exatamente do que está gravado, mesmo com campos vazios e outra aba gravando no meio', () => {
    const m = mem(), a = openStore(m, DEF), b = openStore(m, DEF); let r = 11; const rnd = (n: number) => (r = (r * 48271) % 2147483647) % n;
    const check = (d: Data) => { const raw = m.getItem(KEY); if (raw) expect(d.sessions).toStrictEqual((JSON.parse(raw) as Data).sessions); };
    for (let i = 0; i < 300; i++) (rnd(3) ? a : b).commit((d) => {
      check(d); const s = d.sessions[0], put = (x: Partial<typeof s>): Data => ({ ...d, sessions: [{ ...s, ...x }, ...d.sessions.slice(1)] });
      return [() => put({ solves: [...s.solves, { ...solve('x' + i, i), mv: undefined }] }), () => put({ set: { ...s.set, hold: rnd(2) ? undefined : 400 } }), () => put({ set: undefined }), () => put({ solves: s.solves.map((x, k) => (k ? x : { ...x, t: NaN })) }), () => ({ ...d, set: { ...d.set, look: undefined, hold: i } })][rnd(5)]();
    });
  });
  it('sessão que não mudou continua sendo o mesmo objeto', () => { const m = mem(), a = openStore(m, DEF); add(a, solve('x')); const s = a.get().sessions[0]; a.commit((d) => ({ ...d, set: { ...d.set, hold: 1 } })); a.commit((d) => ({ ...d, set: { ...d.set, hold: 2 } })); expect(a.get().sessions[0]).toBe(s); });
});
