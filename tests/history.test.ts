import { describe, it, expect } from 'vitest';
import type { Session, Solve } from '../src/types';
import { NO_FILTER, addTag, filterSolves, isFiltering, usedTags } from '../src/lib/filter';
import { newRecords } from '../src/lib/records';
import { metric } from '../src/lib/result';
import { sessionCsv, sessionText } from '../src/lib/share';
import { isDuplicate } from '../src/lib/dedupe';
import { readScramble } from '../src/services/scrambles';
const at = (d: number, h = 12) => new Date(2026, 11, d, h).getTime(), m = metric('333');
const solve = (t: number, p: Partial<Solve> = {}): Solve => ({ id: 'i' + t, t, pen: 0, scr: '', c: '', ts: at(1), ...p });
const ses = (id: string, solves: Solve[], event = '333'): Session => ({ id, name: id, event, solves });
describe('filtro do histórico', () => {
  const list = [solve(10000, { c: 'Travou na cruz', ts: at(1, 0) }), solve(11000, { pen: 2, tags: ['Lockup'], ts: at(2, 23) }), solve(12000, { pen: 'DNF', scr: "R U R'", ts: at(3) })], f = (p: object) => filterSolves(list, { ...NO_FILTER, ...p }, m);
  it('texto sem acento nem maiúscula, no comentário, na tag, no scramble e no tempo', () => { expect(f({ q: 'TRAVÓU' })).toEqual([0]); expect(f({ q: 'lock' })).toEqual([1]); expect(f({ q: "u r'" })).toEqual([2]); expect(f({ q: '13.00' })).toEqual([1]); });
  it('penalidade, tag e datas inclusivas', () => { expect(f({ pen: 'ok' })).toEqual([0]); expect(f({ pen: 'DNF' })).toEqual([2]); expect(f({ tag: 'Lockup' })).toEqual([1]); expect(f({ from: '2026-12-01', to: '2026-12-02' })).toEqual([0, 1]); expect(f({ from: '2026-12-03' })).toEqual([2]); });
  it('vazio não filtra', () => { expect(isFiltering(NO_FILTER)).toBe(false); expect(isFiltering({ ...NO_FILTER, q: ' ' })).toBe(false); expect(f({})).toEqual([0, 1, 2]); });
  it('tags: sem repetir, sem espaço sobrando e com limite', () => { expect(addTag(['Pop'], ' pop ')).toEqual(['Pop']); expect(addTag(undefined, '  boa   solve ')).toEqual(['boa solve']); expect(addTag([], ' ')).toEqual([]); expect(addTag(Array.from({ length: 8 }, (_, i) => 't' + i), 'x').length).toBe(8); expect(usedTags(list)).toEqual(['Lockup']); });
});
describe('recorde pessoal', () => {
  const rec = (ss: Session[], id: string) => newRecords(ss, id, metric).map((r) => [r.label, r.value, r.prev]);
  it('o primeiro solve não é recorde; bater o anterior é; empate não', () => { const s = ses('a', [solve(10000), solve(9000), solve(9000, { id: 'e' })]); expect(rec([s], 'i10000')).toEqual([]); expect(rec([s], 'i9000')).toEqual([['Single', 9000, 10000]]); expect(rec([s], 'e')).toEqual([]); });
  it('conta as outras sessões da modalidade, e só dela', () => { const s = ses('a', [solve(10000), solve(9000)]); expect(rec([s, ses('b', [solve(8000)])], 'i9000')).toEqual([]); expect(rec([s, ses('b', [solve(8000)], '222')], 'i9000').length).toBe(1); });
  it('Ao5', () => expect(rec([ses('a', [1, 2, 3, 4, 5, 6].map((i) => solve(20000 - i * 1000)))], 'i14000')).toEqual([['Single', 14000, 15000], ['Ao5', 16000, 17000]]));
  it('DNF não é recorde, e um +2 conta com a penalidade', () => { expect(rec([ses('a', [solve(10000), solve(5000, { pen: 'DNF' })])], 'i5000')).toEqual([]); expect(rec([ses('a', [solve(10000), solve(9000, { pen: 2 })])], 'i9000')).toEqual([]); });
});
describe('exportar a sessão', () => {
  it('texto com as médias e os descartados entre parênteses', () => { const t = sessionText('Sessão 1', '3x3', [10, 11, 12, 13, 14].map((x) => solve(x * 1000)), m); expect(t).toContain('Ao5: 12.00 = (10.00) 11.00 12.00 13.00 (14.00)'); expect(t).toContain('Resultados: 10.00, 11.00'); expect(t).not.toContain('Ao12'); });
  it('CSV: aspas, linhas do scramble e fórmulas neutralizadas', () => {
    const t = sessionCsv([solve(12345, { pen: 2, c: '=1+1', scr: 'a "b"\nc', tags: ['x', 'y'] })], m); expect(t.startsWith('\ufeff')).toBe(true);
    expect(t.split('\r\n')[1]).toMatch(/^"1";"14.34\+";"12,345";"\+2";"a ""b""\nc";"'=1\+1";"x, y";"2026-12-01 12:00:00";/); expect(t.split('\r\n').at(-1)).toMatch(/^"Gerado pelo AgonTimer em /);
  });
});
describe('scramble fixo', () => {
  it('mesmo tempo no mesmo scramble só é repetição do aparelho na janela de 10 s', () => { const old = [solve(9000, { scr: 'R', src: 'gan-timer', ts: 0 })], c = { t: 9000, scr: 'R', src: 'gan-timer' }; expect(isDuplicate(old, c, 60000)).toBe(true); expect(isDuplicate(old, { ...c, repeat: true }, 60000)).toBe(false); expect(isDuplicate(old, { ...c, repeat: true }, 5000)).toBe(true); });
  it('aceita a notação de cada modalidade e recusa texto solto', async () => {
    expect(await readScramble('333', " R  U’ F2\nD ")).toBe("R U' F2 D"); expect(await readScramble('444', "Rw2 Uw' F")).toBe("Rw2 Uw' F"); expect(await readScramble('sq1', '(1, 0) / (3, 3) /')).toBe('(1, 0) / (3, 3) /');
    expect(await readScramble('minx', "R++ D-- U\nR-- D++ U'")).toBe("R++ D-- U\nR-- D++ U'"); expect(await readScramble('relay234', "2x2: R U\n3x3: F")).toBe('2x2: R U\n3x3: F');
    for (const x of ['', '  ', 'R U ) x', '12.34']) expect(await readScramble('333', x)).toBeNull();
  });
});
