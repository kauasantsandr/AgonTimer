import { describe, expect, it } from 'vitest';
import type { Session, Solve } from '../src/types';
import { avgDefs, cleanHist, histDefs } from '../src/lib/averages';
import { ao, aoSeries, aoWindow, avgFacts, avgRuns, summary } from '../src/lib/stats';
import { metric } from '../src/lib/result';
import { newRecords } from '../src/lib/records';
import { footRows } from '../src/lib/foot';
import { averageText } from '../src/lib/share';
import { INF } from '../src/lib/format';
import { EVENTS } from '../src/services/scrambles';
let k = 0; const S = (t: number, pen: Solve['pen'] = 0, scr = ''): Solve => ({ id: 'a' + k++, t, pen, scr, c: '', ts: 1 }), labels = (xs: { label: string }[]) => xs.map((d) => d.label);
describe('Mo3 como média principal', () => {
  it('só no 6x6 e no 7x7 (e no FMC, que já era assim), e as outras médias continuam', () => {
    for (const e of EVENTS) expect(metric(e.id).defs[0]?.label, e.id).toBe(e.id === '333mbf' ? undefined : ['666', '777', '333fm'].includes(e.id) ? 'Mo3' : 'Ao5');
    expect(labels(avgDefs(metric('666'), undefined))).toEqual(['Mo3', 'Ao5', 'Ao12', 'Ao50', 'Ao100']); expect(labels(avgDefs(metric('777'), [12, 3]))).toEqual(['Mo3', 'Ao12']); expect(labels(avgDefs(metric('555'), [5, 12]))).toEqual(['Ao5', 'Ao12']); expect(avgDefs(metric('666'), [])).toEqual([]);
  });
  it('é média simples: um DNF basta para dar DNF', () => { const d = metric('777').defs[0], xs = [S(100000), S(110000, 2), S(120000)]; expect(ao(xs, d.n, undefined, d.mean)).toBe((100000 + 112000 + 120000) / 3); expect(ao([...xs, S(1, 'DNF')], d.n, undefined, d.mean)).toBe(INF); });
  it('vale no rodapé e nos recordes', () => {
    const s: Session = { id: 's', name: 's', event: '666', solves: [5, 4, 3, 2].map((x) => S(x * 60000)) }; expect(labels(footRows(undefined, s, [s], metric('666')))).toEqual(['Solves', 'Mo3', 'Ao5', 'Ao12', 'Ao100']);
    expect(labels(newRecords([s], s.solves[3].id, metric))).toEqual(['Single', 'Mo3']);
  });
});
describe('médias do histórico', () => {
  it('duas quaisquer, na ordem escolhida; valor inválido volta ao padrão', () => { expect(cleanHist([50, 100])).toEqual([50, 100]); expect(cleanHist([12, 5])).toEqual([12, 5]); for (const x of [undefined, [5], [5, 5], [5, 1], 'x', [5, 12, 50]]) expect(cleanHist(x)).toEqual([5, 12]); });
  it('por modalidade', () => { expect(labels(histDefs(metric('333'), [12, 50]))).toEqual(['Ao12', 'Ao50']); expect(labels(histDefs(metric('666'), [12, 50]))).toEqual(['Mo3', 'Ao12']); expect(labels(histDefs(metric('777'), [5, 3]))).toEqual(['Ao5', 'Mo3']); expect(labels(histDefs(metric('333fm'), [50, 100]))).toEqual(['Mo3', 'Ao5']); expect(histDefs(metric('333mbf'), undefined)).toEqual([]); });
  it('cada linha bate com a tabela da sessão e com a janela da média', () => {
    const xs = Array.from({ length: 40 }, (_, i) => S(9000 + ((i * 7919) % 5000), i % 11 === 3 ? 'DNF' : i % 7 === 2 ? 2 : 0)), st = summary(xs);
    for (const n of [5, 12]) { const col = aoSeries(xs, n); expect(col.at(-1)).toBe(st.avg[n].now); expect(aoWindow(xs, n, n - 2)).toBeNull(); for (let i = n - 1; i < 40; i++) { const w = aoWindow(xs, n, i)!; expect(w.from).toBe(i - n + 1); expect(w.value).toBe(col[i]); const e = ao(xs.slice(0, i + 1), n)!; if (e === INF) expect(col[i]).toBe(INF); else expect(col[i]).toBeCloseTo(e, 6); } }
  });
});
describe('janela da média', () => {
  const win = [S(3000), S(1000), S(2000), S(0, 'DNF'), S(4000)];
  it('melhor, pior, média simples e desvio', () => { const f = avgFacts(win); expect(f).toMatchObject({ best: 1000, worst: INF, mean: 2500 }); expect(f.sd).toBeCloseTo(Math.sqrt(2 / 3) * 1000); expect([...f.out].sort()).toEqual([1, 3]); expect(avgFacts([...win.slice(0, 4), S(0, 'DNF')]).sd).toBeNull(); expect(avgFacts(win.slice(0, 3), undefined, true)).toMatchObject({ mean: 2000, out: new Set() }); });
  it('barra: um pedaço por solve, e pedaços juntos só nas médias longas', () => {
    expect(avgRuns(avgFacts(win)).map((r) => [r.kind, r.out])).toEqual([['in', false], ['best', true], ['in', false], ['dnf', true], ['in', false]]); expect(avgRuns(avgFacts(Array.from({ length: 100 }, (_, i) => S(i + 1)))).length).toBe(100);
    const long = avgRuns(avgFacts(Array.from({ length: 1000 }, (_, i) => S(i + 1)))); expect(long.length).toBe(4); expect(long.reduce((n, r) => n + r.len, 0)).toBe(1000);
  });
  it('copiar usa o valor com descartes e penalidades', () => { const xs = [S(3000, 2), S(1000), S(2000), S(9000), S(4000)]; expect(averageText(xs, ao(xs, 5)!)).toContain('Ao5: 3.67\n\n1. 5.00+\n2. (1.00)\n3. 2.00\n4. (9.00)\n5. 4.00'); });
});
