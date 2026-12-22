import { describe, expect, it } from 'vitest';
import { clearSolves, restoreSolves, wipeStorage } from '../src/store/wipe';
import { syncMerge, syncText } from '../src/lib/sync';
import { readSync } from '../src/lib/backup';
import { KEY, openStore, type Data } from '../src/store/persistence';
import type { Session, Solve } from '../src/types';
const NOW = 5000, sv = (id: string, ts: number, x: Partial<Solve> = {}): Solve => ({ id, t: 9000, pen: 0, scr: 'R', c: '', ts, ...x }), se = (id: string, event: string, solves: Solve[]): Session => ({ id, name: id, event, solves });
const D: Data = { sessions: [se('s1', '333', [sv('a', 1), sv('b', 2, { m: 9000 })]), se('s2', '222', [sv('c', 3)])], cur: 's2', set: { theme: 'light', insp: false, hold: 300, name: 'A', serverUrl: '' } };
const ids = (d: Data) => d.sessions.map((s) => s.solves.map((x) => x.id)); let n = 0; const id = () => 'n' + n++;
const pull = (d: Data, o: Data) => syncMerge(d, readSync(syncText(o)), new Set(d.sessions.map((s) => s.id)), id, NOW + 10);
describe('excluir todos os solves', () => {
  it('esvazia todas as sessões e mantém sessões, ajustes e a sessão aberta', () => { const r = clearSolves(D, NOW); expect(ids(r)).toEqual([[], []]); expect(r.sessions.map((s) => s.name)).toEqual(['s1', 's2']); expect([r.cur, r.set]).toEqual([D.cur, D.set]); });
  it('vale no aparelho sincronizado, até para um solve editado com relógio adiantado', () => { const r = clearSolves(D, NOW); expect(ids(pull(D, r))).toEqual([[], []]); expect(ids(pull(r, D))).toEqual([[], []]); });
  it('desfazer traz tudo de volta, junto do que foi feito depois, e também no outro aparelho', () => {
    const c = clearSolves(D, NOW), later = { ...c, sessions: c.sessions.map((s) => (s.id === 's1' ? { ...s, solves: [sv('z', NOW + 1)] } : s)) }, r = restoreSolves(later, D.sessions, id, NOW + 5);
    expect(ids(r)).toEqual([['a', 'b', 'z'], ['c']]); expect(ids(pull(c, r))).toEqual([['a', 'b', 'z'], ['c']]);
  });
  it('desfazer não mistura modalidades se a sessão vazia mudou', () => { const c = clearSolves(D, NOW), r = restoreSolves({ ...c, sessions: c.sessions.map((s) => (s.id === 's1' ? { ...s, event: '444' } : s)) }, D.sessions, id); expect(r.sessions.map((s) => [s.event, s.solves.length])).toEqual([['444', 0], ['222', 1], ['333', 2]]); });
});
describe('resetar', () => {
  const mem = (o: Record<string, string>) => { const m = new Map(Object.entries(o)), out: string[] = []; return { m, out, get length() { return m.size; }, key: (i: number) => [...m.keys()][i] ?? null, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { out.push(k); m.delete(k); } }; };
  it('apaga só o que é do app, e os dados por último', () => { const s = mem({ [KEY]: '1', 'cubing.v1': '1', 'cubing.v2.ilegivel': '1', 'cubing.drive': '1', 'cubing.ganMac': '1', 'agontimer.p2': '1', outro: '1' }); wipeStorage(s); expect([...s.m.keys()]).toEqual(['outro']); expect(s.out.at(-1)).toBe(KEY); });
  it('uma aba fechada pelo reset não grava os dados de volta', () => { const s = mem({ [KEY]: JSON.stringify(D) }), a = openStore(s, D); a.close(); wipeStorage(s); a.commit((d) => ({ ...d, cur: 's1' })); a.sync(); expect(s.m.size).toBe(0); });
});
