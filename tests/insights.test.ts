import { describe, it, expect } from 'vitest';
import type { Solve } from '../src/types';
import { val } from '../src/lib/format';
import { byPeriod, movingAverage, niceStep, histogram, practiceDays, streaks, dayKey, weekStart, firstReach } from '../src/lib/insights';
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();
const S = (t: number, ts: number, pen: Solve['pen'] = 0): Solve => ({ id: '' + Math.random(), t, pen, scr: '', c: '', ts });
describe('evolução por período', () => {
  const xs = [S(10000, at(2026, 12, 14, 9)), S(12000, at(2026, 12, 14, 23)), S(0, at(2026, 12, 15), 'DNF'), S(9000, at(2026, 12, 21))];
  it('por dia: média sem DNF, contagem com DNF, dia local', () => {
    const p = byPeriod(xs, val, 'day'); expect(p.map((x) => x.key)).toEqual(['2026-12-14', '2026-12-15', '2026-12-21']);
    expect(p[0]).toMatchObject({ count: 2, ok: 2, mean: 11000, best: 10000 }); expect(p[1]).toMatchObject({ count: 1, ok: 0, mean: null });
  });
  it('por semana: começa na segunda-feira', () => {
    expect(dayKey(weekStart(at(2026, 12, 20)).getTime())).toBe('2026-12-14'); // domingo pertence à semana da segunda anterior
    expect(byPeriod(xs, val, 'week').map((x) => [x.key, x.count])).toEqual([['2026-12-14', 3], ['2026-12-21', 1]]);
  });
  it('média móvel ignora buracos', () => expect(movingAverage([1, null, 3, 5, null], 2)).toEqual([null, null, 2, 4, null]));
});
describe('distribuição', () => {
  it('passos redondos', () => { expect(niceStep(10, 10)).toBe(1); expect(niceStep(7, 14)).toBe(0.5); expect(niceStep(3000, 14)).toBe(500); });
  it('faixas cobrem todos os valores, DNF fora', () => {
    const b = histogram([9100, 9900, 10400, 12999, Infinity], 4);
    expect(b.reduce((a, x) => a + x.count, 0)).toBe(4); expect(b[0].from).toBeLessThanOrEqual(9100); expect(b.at(-1)!.to).toBeGreaterThan(12999);
    expect(histogram([Infinity])).toEqual([]); expect(histogram([5000, 5000])).toEqual([{ from: 5000, to: 5001, count: 2 }]);
  });
});
describe('prática', () => {
  const days = new Set(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-10', '2026-12-19', '2026-12-20']);
  it('sequência atual conta até ontem se hoje ainda não teve solve', () => { expect(streaks(days, at(2026, 12, 21))).toEqual({ current: 2, best: 3 }); expect(streaks(days, at(2026, 12, 20))).toEqual({ current: 2, best: 3 }); });
  it('sem solve ontem nem hoje, a atual é zero', () => expect(streaks(days, at(2026, 12, 23)).current).toBe(0));
  it('vira o mês e o ano', () => expect(streaks(new Set(['2026-12-31', '2027-01-01']), at(2027, 1, 1)).current).toBe(2));
  it('solves por dia somam sessões', () => expect([...practiceDays([S(1, at(2026, 12, 1)), S(1, at(2026, 12, 1, 22)), S(1, at(2026, 12, 2))])]).toEqual([['2026-12-01', 2], ['2026-12-02', 1]]));
});
describe('meta', () => {
  it('primeira vez que bateu o alvo', () => { expect(firstReach([null, 16, 15.2, 14.9, 14], 15)).toBe(3); expect(firstReach([16, 17], 15)).toBeNull(); });
});
