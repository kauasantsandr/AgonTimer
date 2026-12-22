import { describe, expect, it } from 'vitest';
import { fingerprint, syncMerge, syncText } from '../src/lib/sync';
import { readSync } from '../src/lib/backup';
import type { Data } from '../src/store/persistence';
import type { Session, Solve } from '../src/types';
const NOW = 5000, set = { theme: 'dark', insp: false, hold: 300, name: 'A', serverUrl: '' } as Data['set'];
const sv = (id: string, ts: number, x: Partial<Solve> = {}): Solve => ({ id, t: 10000, pen: 0, scr: 'R U', c: '', ts, ...x } as Solve);
const se = (id: string, solves: Solve[], x: Partial<Session> = {}): Session => ({ id, name: id, event: '333', solves, ...x });
const dev = (sessions: Session[], x: Partial<Data> = {}): Data => ({ sessions, cur: sessions[0].id, set, ...x } as Data);
let n = 0; const id = () => 'n' + n++;
/** Junta com o que o outro lado gravaria no Drive, passando pelo texto do arquivo. */
const pull = (d: Data, other: Data, known: string[] = d.sessions.map((s) => s.id)) => syncMerge(d, readSync(syncText(other)), new Set(known), id, NOW);
const ids = (d: Data, s = 0) => d.sessions[s].solves.map((x) => x.id);

describe('sincronização entre aparelhos', () => {
  it('a mesma sessão recebe os solves dos dois, em ordem de data', () => { const r = pull(dev([se('s1', [sv('a', 1), sv('c', 3)])]), dev([se('s1', [sv('b', 2)])])); expect(ids(r)).toEqual(['a', 'b', 'c']); });
  it('repetir não muda nada', () => { const a = pull(dev([se('s1', [sv('a', 1)])]), dev([se('s1', [sv('b', 2)])])); expect(fingerprint(pull(a, a))).toBe(fingerprint(a)); });
  it('vale a edição mais recente do solve, de qualquer lado', () => {
    const o = dev([se('s1', [sv('a', 1)])]), e = dev([se('s1', [sv('a', 1, { pen: 2, m: 50 })])]);
    for (const r of [pull(o, e), pull(e, o)]) expect(r.sessions[0].solves[0].pen).toBe(2);
  });
  it('solve excluído some no outro; desfazer (editado depois) traz de volta', () => {
    const o = dev([se('s1', [sv('a', 1), sv('b', 2)])]), x = dev([se('s1', [sv('b', 2)])], { gone: { a: 100 } });
    expect(ids(pull(o, x))).toEqual(['b']); expect(ids(pull(x, o))).toEqual(['b']);
    expect(ids(pull(x, dev([se('s1', [sv('a', 1, { m: 101 }), sv('b', 2)])])))).toEqual(['a', 'b']);
  });
  it('sessão excluída some só onde já era conhecida; a "s1" de um aparelho novo é preservada', () => {
    const x = dev([se('s2', [sv('z', 9)])], { del: ['s1'] });
    expect(pull(dev([se('s1', [sv('a', 1)])]), x, ['s1']).sessions.map((s) => s.id)).toEqual(['s2']);
    const r = pull(dev([se('s1', [sv('a', 1)])]), x, []); expect(r.sessions.flatMap((s) => s.solves.map((y) => y.id)).sort()).toEqual(['a', 'z']); expect(r.sessions.some((s) => s.id === r.cur)).toBe(true);
  });
  it('"s1" com modalidades diferentes não se mistura', () => { const r = pull(dev([se('s1', [sv('a', 1)], { event: '222' })]), dev([se('s1', [sv('b', 2)])]), []); expect(r.sessions.map((s) => [s.event, s.solves.length]).sort()).toEqual([['222', 1], ['333', 1]]); });
  it('nome mais recente vence; método e ajustes ficam os do aparelho', () => {
    const r = pull(dev([se('s1', [], { name: 'Velho', method: 'gan' as Session['method'] })]), dev([se('s1', [], { name: 'Novo', m: 5, method: 'keys' as Session['method'] })])); expect(r.sessions[0]).toMatchObject({ name: 'Novo', method: 'gan' }); expect(r.set).toBe(set);
  });
  it('arquivo estranho ou de versão mais nova é recusado', () => { for (const t of ['', '{}', '{"kind":"sync"}', JSON.stringify({ kind: 'sync', app: 'cubing', format: 2, sessions: [] })]) expect(() => readSync(t)).toThrow(); });
  it('três aparelhos, 300 sequências aleatórias: todos chegam ao mesmo resultado, sem perder solve não excluído', () => {
    let seed = 7; const rnd = (k: number) => (seed = (seed * 48271) % 2147483647) % k;
    for (let round = 0; round < 300; round++) {
      let clock = 1000, drive: Data | null = null; const made = new Set<string>(), killed = new Map<string, number>(), edited = new Map<string, number>();
      const d = [0, 1, 2].map(() => dev([se('s1', [])]));
      const sync = (i: number) => { if (drive) d[i] = pull(d[i], drive); drive = JSON.parse(JSON.stringify(d[i])); };
      for (let k = 0; k < 25; k++) {
        const i = rnd(3), s = d[i].sessions[0], x = s.solves[rnd(s.solves.length || 1)]; clock++;
        const put = (solves: Solve[], more: Partial<Data> = {}) => { d[i] = { ...d[i], ...more, sessions: [{ ...s, solves }] }; };
        const op = rnd(5);
        if (op < 2) { const nid = `r${round}k${k}`; made.add(nid); put([...s.solves, sv(nid, clock)]); }
        else if (op === 2 && x) { edited.set(x.id, clock); put(s.solves.map((y) => (y === x ? { ...y, pen: 2, m: clock } : y))); }
        else if (op === 3 && x) { killed.set(x.id, clock); put(s.solves.filter((y) => y !== x), { gone: { ...d[i].gone, [x.id]: clock } }); }
        else sync(i);
      }
      for (const i of [0, 1, 2, 0, 1, 2]) sync(i);
      const view = d.map((y) => JSON.stringify(y.sessions[0].solves)); expect(new Set(view).size).toBe(1);
      const left = new Set(ids(d[0])); for (const m of made) { if (!killed.has(m)) expect(left.has(m)).toBe(true); else if ((edited.get(m) ?? 0) < killed.get(m)!) expect(left.has(m)).toBe(false); }
    }
  });
});
