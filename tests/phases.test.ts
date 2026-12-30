import { describe, expect, it } from 'vitest';
import { INITIAL, SPLIT_GUARD, step, type Config, type Core, type CoreEvent, type Result } from '../src/timer/core';
import { MAX_PHASES, cleanPhases, phaseRows, phaseText } from '../src/lib/phases';
import { backupText, readImport } from '../src/lib/backup';
import { sessionCsv, solveText } from '../src/lib/share';
import { metric } from '../src/lib/result';
import type { Solve } from '../src/types';
const C: Config = { insp: false, inspMs: 15000, hold: 300, source: 'keys', judge: false, blocked: false, scr: 'R', sid: 's', phases: 3 };
const press = (at: number): CoreEvent => ({ type: 'press', at }), release = (at: number): CoreEvent => ({ type: 'release', at }), gan = (phase: any, at: number, ms?: number): CoreEvent => ({ type: 'gan', phase, at, ms });
const run = (es: CoreEvent[], c: Partial<Config> = {}, s: Core = INITIAL) => { const rec: Result[] = []; for (const e of es) { const r = step(s, e, { ...C, ...c }); s = r.s; if (r.record) rec.push(r.record); } return { s, rec }; };
const S = (t: number, ph?: number[], pen: Solve['pen'] = 0): Solve => ({ id: 'a', t, pen, scr: 'R', c: '', ts: 1, ph });
describe('Multi-Phase no núcleo', () => {
  it('cada toque marca uma fase e o último para; o total não muda', () => { const { s, rec } = run([press(0), release(400), press(2400.7), release(2450), press(5400), press(9400)]); expect(rec).toEqual([{ ms: 9000, pen: 0, clock: 'manual', scr: 'R', sid: 's', splits: [2000, 5000] }]); expect(s.phase).toBe('done'); });
  it('sem fases, nada muda: um toque para e o registro não leva marcas', () => { for (const phases of [1, undefined]) expect(run([press(0), release(400), press(450)], { phases }).rec).toEqual([{ ms: 50, pen: 0, clock: 'manual', scr: 'R', sid: 's' }]); });
  it('uma batida com várias teclas marca uma vez só, e não para o tempo', () => { const { s, rec } = run([press(0), release(400), press(2400), press(2410), press(2400 + SPLIT_GUARD - 1), press(3000), press(3020)]); expect(rec).toEqual([]); expect(s.splits).toEqual([2000, 2600]); });
  it('a quantidade de fases é a do início', () => { const a = run([press(0), release(400)]).s; expect(run([press(2400), press(3400), press(4400)], { phases: 1 }, a).rec[0].splits).toEqual([2000, 3000]); });
  it('timer externo: o toque só marca, e o tempo é o do aparelho; marca além do tempo dele é descartada', () => {
    const G = { source: 'gan' as const }, a = run([gan('running', 1000), press(3000), press(5000), press(6000), press(7000)], G); expect(a.rec).toEqual([]); expect(a.s.splits).toEqual([2000, 4000]);
    expect(run([gan('stopped', 9000, 7990)], G, a.s).rec[0]).toMatchObject({ ms: 7990, clock: 'gan', splits: [2000, 4000] }); expect(run([gan('stopped', 9000, 3000)], G, a.s).rec[0].splits).toEqual([2000]); expect(run([gan('stopped', 9000, 7000)], G).rec[0].splits).toBeUndefined();
  });
  it('Smart Cube: com o teclado, as marcas esperam a conferência; medindo pelo cubo, não há fases', () => {
    const k = run([press(0), release(400), press(1400), press(2400), press(3400), { type: 'judged', at: 1, verdict: 'one' }], { judge: true }); expect(k.rec).toEqual([expect.objectContaining({ ms: 3000, pen: 0, splits: [1000, 2000] })]);
    const c = run([{ type: 'cube', at: 0, run: true }, press(1000), { type: 'cube', at: 5000, run: false, ms: 5000 }], { source: 'cube' }); expect(c.rec[0].splits).toBeUndefined(); expect(c.rec[0].ms).toBe(5000);
  });
  it('as marcas não passam para a tentativa seguinte', () => { const a = run([press(0), release(400), press(2400), press(3400), press(4400)]).s; expect(run([press(6000), release(6400), press(6900)], { phases: 1 }, a).rec[0].splits).toBeUndefined(); });
});
describe('fases gravadas', () => {
  it('duração e acumulado; a soma é o total', () => { const r = phaseRows(S(9000, [2000, 5000])); expect(r).toEqual([{ at: 2000, ms: 2000 }, { at: 5000, ms: 3000 }, { at: 9000, ms: 4000 }]); expect(phaseText(S(9000, [2000, 5000], 2))).toBe('2.00 · 3.00 · 4.00'); expect(phaseRows(S(9000))).toEqual([]); });
  it('tempo corrigido mexe só na última fase; abaixo da última marca, ela fica sem duração', () => { expect(phaseRows(S(8000, [2000, 5000])).at(-1)!.ms).toBe(3000); expect(phaseRows(S(4000, [2000, 5000])).map((x) => x.ms)).toEqual([2000, 3000, null]); });
  it('backup: volta igual, e marcas inválidas são deixadas de fora', () => {
    const back = (ph: unknown, set = {}) => readImport(backupText({ sessions: [{ id: 's1', name: 'a', event: '333', solves: [S(9000, ph as number[])], set: { phases: 4 } }], cur: 's1', set: { theme: 'dark', insp: false, hold: 300, name: '', serverUrl: '', ...set } } as any)) as any;
    expect(back([2000, 5000]).sessions[0].solves[0].ph).toEqual([2000, 5000]); for (const bad of [[5000, 2000], ['x'], [], [-1], Array.from({ length: MAX_PHASES }, (_, i) => i + 1)]) expect(back(bad).sessions[0].solves[0].ph).toBeUndefined();
    expect(back([1], { phases: 3 }).set.phases).toBe(3); expect(back([1], { phases: 99 }).set.phases).toBeUndefined(); expect(back([1]).sessions[0].extra.set).toEqual({ phases: 4 });
  });
  it('limites do ajuste', () => { expect([1, 4, MAX_PHASES, 0, 11, 2.5, 'x', undefined].map(cleanPhases)).toEqual([1, 4, MAX_PHASES, 1, 1, 1, 1, 1]); });
  it('texto e CSV', () => { const m = metric('333'); expect(solveText(S(9000, [2000]))).toContain('\nFases: 2.00 + 7.00'); expect(sessionCsv([S(9000, [2000])], m)).toContain('"2.00 · 7.00"'); expect(sessionCsv([S(9000)], m)).not.toContain('Fases'); });
});
