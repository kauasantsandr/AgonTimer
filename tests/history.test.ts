import { describe, it, expect } from 'vitest';
import type { Session, Solve } from '../src/types';
import { NO_FILTER, filterSolves, sortDefs, sortSolves, type SortBy } from '../src/lib/filter';
import { newRecords, pbSolves } from '../src/lib/records';
import { metric } from '../src/lib/result';
import { ao } from '../src/lib/stats';
import { sessionCsv, sessionText } from '../src/lib/share';
import { isDuplicate } from '../src/lib/dedupe';
const at = (d: number, h = 12) => new Date(2026, 11, d, h).getTime(), m = metric('333');
const solve = (t: number, p: Partial<Solve> = {}): Solve => ({ id: 'i' + t, t, pen: 0, scr: '', c: '', ts: at(1), ...p });
const ses = (id: string, solves: Solve[], event = '333'): Session => ({ id, name: id, event, solves });
describe('filtro do histórico', () => {
  const list = [solve(10000, { c: 'Travou na cruz', ts: at(1, 0) }), solve(11000, { pen: 2, c: 'lockup', ts: at(2, 23) }), solve(12000, { pen: 'DNF', scr: "R U R'", ts: at(3) })], f = (p: object) => filterSolves(list, { ...NO_FILTER, ...p }, m);
  it('texto sem acento nem maiúscula, no comentário, no scramble e no tempo', () => { expect(f({ q: 'TRAVÓU' })).toEqual([0]); expect(f({ q: 'lock' })).toEqual([1]); expect(f({ q: "u r'" })).toEqual([2]); expect(f({ q: '13.00' })).toEqual([1]); });
  it('penalidade e datas inclusivas', () => { expect(f({ pen: 'ok' })).toEqual([0]); expect(f({ pen: 'DNF' })).toEqual([2]); expect(f({ from: '2026-12-01', to: '2026-12-02' })).toEqual([0, 1]); expect(f({ from: '2026-12-03' })).toEqual([2]); });
  it('vazio não filtra', () => { expect(f({})).toEqual([0, 1, 2]); });
});
describe('ordem do histórico', () => {
  const xs = [solve(12000), solve(9000), solve(1000, { pen: 'DNF' }), solve(9500, { pen: 2 }), solve(15000), solve(8000), solve(8000, { id: 'z' })], all = xs.map((_, i) => i), defs = sortDefs(xs, m), o = (by: SortBy, n = 5, rows = all) => sortSolves(rows, xs, m, { by, n }, defs);
  it('por data e por tempo, com penalidade; DNF sempre no fim e empate do mais novo para o mais antigo', () => { expect(o('new')).toEqual([6, 5, 4, 3, 2, 1, 0]); expect(o('old')).toEqual(all); expect(o('best')).toEqual([6, 5, 1, 3, 0, 4, 2]); expect(o('worst')).toEqual([4, 0, 3, 1, 6, 5, 2]); });
  it('por média: usa a escolhida, e quem ainda não tem média vai para o fim', () => { // Mo3 por posição: DNF em 2, 3 e 4
    const a5 = [4, 5, 6].map((i) => ao(xs.slice(0, i + 1), 5)!); expect(o('avgBest').slice(0, 3)).toEqual([4, 5, 6].sort((a, b) => a5[a - 4] - a5[b - 4] || b - a)); expect(o('avgBest').slice(3)).toEqual([3, 2, 1, 0]);
    expect(o('avgWorst', 3).slice(-2)).toEqual([1, 0]); expect(o('avgBest', 3).slice(0, 2)).toEqual([6, 5]); });
  it('só oferece médias que já existem na sessão', () => { expect(defs.map((d) => d.label)).toEqual(['Mo3', 'Ao5']); expect(sortDefs([], m)).toEqual([]); expect(o('avgBest', 1000)).toEqual(o('avgBest', 3)); expect(sortDefs(xs, metric('333mbf'))).toEqual([]); });
  it('vale junto com o filtro', () => { const rows = filterSolves(xs, { ...NO_FILTER, pen: 'ok' }, m); expect(o('best', 5, rows)).toEqual([6, 5, 1, 0, 4]); });
});
describe('recorde pessoal', () => {
  const rec = (ss: Session[], id: string) => newRecords(ss, id, metric).map((r) => [r.label, r.value, r.prev]);
  it('o primeiro solve não é recorde; bater o anterior é; empate não', () => { const s = ses('a', [solve(10000), solve(9000), solve(9000, { id: 'e' })]); expect(rec([s], 'i10000')).toEqual([]); expect(rec([s], 'i9000')).toEqual([['Single', 9000, 10000]]); expect(rec([s], 'e')).toEqual([]); });
  it('conta as outras sessões da modalidade, e só dela', () => { const s = ses('a', [solve(10000), solve(9000)]); expect(rec([s, ses('b', [solve(8000)])], 'i9000')).toEqual([]); expect(rec([s, ses('b', [solve(8000)], '222')], 'i9000').length).toBe(1); });
  it('Ao5', () => expect(rec([ses('a', [1, 2, 3, 4, 5, 6].map((i) => solve(20000 - i * 1000)))], 'i14000')).toEqual([['Single', 14000, 15000], ['Ao5', 16000, 17000]]));
  it('só avisam os recordes escolhidos', () => {
    const s = ses('a', [1, 2, 3, 4, 5, 6].map((i) => solve(20000 - i * 1000))), of = (xs: number[], x = s) => newRecords([x], 'i14000', metric, xs).map((r) => r.label);
    expect(of([5, 100])).toEqual(['Ao5']); expect(of([1])).toEqual(['Single']); expect(of([1, 3, 5])).toEqual(['Single', 'Mo3', 'Ao5']); expect(of([100])).toEqual([]); expect(of([])).toEqual([]);
    expect(newRecords([ses('a', s.solves, '666')], 'i14000', metric).map((r) => r.label)).toEqual(['Single', 'Mo3', 'Ao5']); // sem escolha, as principais da modalidade
  });
  it('DNF não é recorde, e um +2 conta com a penalidade', () => { expect(rec([ses('a', [solve(10000), solve(5000, { pen: 'DNF' })])], 'i5000')).toEqual([]); expect(rec([ses('a', [solve(10000), solve(9000, { pen: 2 })])], 'i9000')).toEqual([]); });
});
describe('exportar a sessão', () => {
  it('texto com as médias e os descartados entre parênteses', () => { const t = sessionText('Sessão 1', '3x3', [10, 11, 12, 13, 14].map((x) => solve(x * 1000)), m); expect(t).toContain('Ao5: 12.00 = (10.00) 11.00 12.00 13.00 (14.00)'); expect(t).toContain('Resultados: 10.00, 11.00'); expect(t).not.toContain('Ao12'); });
  it('CSV: aspas, linhas do scramble e fórmulas neutralizadas', () => {
    const t = sessionCsv([solve(12345, { pen: 2, c: '=1+1', scr: 'a "b"\nc', tags: ['x', 'y'] })], m); expect(sessionCsv([solve(1)], m).split('\r\n')[0]).not.toContain('Tags'); expect(t.startsWith('\ufeff')).toBe(true);
    expect(t.split('\r\n')[1]).toMatch(/^"1";"14.34\+";"12,345";"\+2";"a ""b""\nc";"'=1\+1";"x, y";"2026-12-01 12:00:00";/); expect(t.split('\r\n').at(-1)).toMatch(/^"Gerado pelo AgonTimer em /);
  });
});
describe('scramble fixo', () => {
  it('mesmo tempo no mesmo scramble só é repetição do aparelho na janela de 10 s', () => { const old = [solve(9000, { scr: 'R', src: 'gan-timer', ts: 0 })], c = { t: 9000, scr: 'R', src: 'gan-timer' }; expect(isDuplicate(old, c, 60000)).toBe(true); expect(isDuplicate(old, { ...c, repeat: true }, 60000)).toBe(false); expect(isDuplicate(old, { ...c, repeat: true }, 5000)).toBe(true); });
});
describe('recordes na lista de solves', () => {
  const s = (id: string, t: number, ts: number, pen: 0 | 2 | 'DNF' = 0) => ({ id, t, pen, scr: '', c: '', ts }), of = (id: string, event: string, ...solves: ReturnType<typeof s>[]): Session => ({ id, name: id, event, solves }), value = metric('333').value;
  it('marca cada recorde da época; o primeiro solve, empate e DNF não contam, e a penalidade conta', () => { const a = of('a', '333', s('1', 9000, 1), s('2', 100, 2, 'DNF'), s('3', 8000, 3), s('4', 8000, 4), s('5', 7000, 5, 2), s('6', 7500, 6)); expect([...pbSolves([a], a, value)]).toEqual(['3', '6']); });
  it('conta as outras sessões da modalidade, em ordem de data, e ignora outras modalidades', () => { const a = of('a', '333', s('1', 9000, 1), s('2', 8000, 5)), b = of('b', '333', s('3', 7000, 3)), c = of('c', '222', s('4', 1000, 2)); const x = pbSolves([a, b, c], a, value); expect(x.has('2')).toBe(false); expect(x.has('3')).toBe(true); });
});
