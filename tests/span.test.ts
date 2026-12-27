import { expect, it } from 'vitest';
import type { Solve } from '../src/types';
import { spanDays } from '../src/components/SpanNav';
import { NO_FILTER, filterSolves } from '../src/lib/filter';
import { metric } from '../src/lib/result';
import { summary } from '../src/lib/stats';
import { backupText, readImport } from '../src/lib/backup';
const at = (d: number, h: number) => new Date(2026, 11, d, h).getTime(), now = at(26, 15), m = metric('333'); // sábado
const list = [[21, 0], [25, 23], [26, 0], [26, 14]].map(([d, h], i): Solve => ({ id: 's' + i, t: (i + 1) * 1000, pen: 0, scr: '', c: '', ts: at(d, h) }));
const pick = (by: 'all' | 'day' | 'week' | 'month' | 'custom', back = 0, p = {}) => filterSolves(list, { ...NO_FILTER, ...spanDays({ by, ...p }, back, now) }, m);
it('painel por período: dia local, semana de segunda a domingo, mês e datas escolhidas', () => {
  expect(pick('all')).toEqual([0, 1, 2, 3]); expect(pick('day')).toEqual([2, 3]); expect(pick('day', 1)).toEqual([1]); expect(pick('day', 2)).toEqual([]);
  expect(pick('week')).toEqual([0, 1, 2, 3]); expect(pick('week', 1)).toEqual([]); expect(pick('month')).toHaveLength(4); expect(pick('month', 1)).toEqual([]);
  expect(pick('custom')).toHaveLength(4); expect(pick('custom', 0, { from: '2026-12-25', to: '2026-12-25' })).toEqual([1]);
});
it('a tabela conta só os solves do período', () => { const st = summary(pick('day').map((i) => list[i]), m.value, m.defs); expect(st.count).toBe(2); expect(st.best).toBe(3000); });
it('período e opções do giroscópio vão no backup; valor inválido fica de fora', () => {
  const back = (set: object) => (readImport(backupText({ sessions: [{ id: 's', name: 'a', event: '333', solves: list }], cur: 's', set: { theme: 'dark', insp: false, hold: 300, name: '', serverUrl: '', ...set } } as any)) as any).set;
  expect(back({ histSpan: { by: 'day' }, gyroSmooth: false, gifGyro: false })).toMatchObject({ histSpan: { by: 'day' }, gyroSmooth: false, gifGyro: false });
  expect(back({ histSpan: { by: 'ano' }, gifGyro: 'x' })).not.toHaveProperty('histSpan');
});
