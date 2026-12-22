import { describe, it, expect } from 'vitest';
import type { Solve } from '../src/types';
import { metric, mbfValue, mbfDecode, mbfDnf, mbfPoints, kindOf } from '../src/lib/result';
import { summary, ao } from '../src/lib/stats';
import { parseSolution, solves } from '../src/services/fmc';
const S = (p: Partial<Solve>): Solve => ({ id: '' + Math.random(), t: 0, pen: 0, scr: '', c: '', ts: 0, ...p });
describe('tipo de resultado', () => {
  it('FMC em movimentos, Multi-Blind em pontos, o resto em tempo', () => { expect([kindOf('333fm'), kindOf('333mbf'), kindOf('333'), kindOf('tr_pll')]).toEqual(['fm', 'mbf', 'time', 'time']); });
});
describe('Fewest Moves', () => {
  const m = metric('333fm');
  it('o valor é o número de movimentos; DNF e sem resultado = Infinity', () => {
    expect(m.value(S({ fm: 28, t: 3_600_000 }))).toBe(28); expect(m.value(S({ fm: 28, pen: 'DNF' }))).toBe(Infinity); expect(m.value(S({ t: 5000 }))).toBe(Infinity);
    expect([m.solve(S({ fm: 31 })), m.solve(S({ pen: 'DNF', fm: 30 })), m.avg(85 / 3), m.avg(30)]).toEqual(['31', 'DNF', '28.33', '30']);
  });
  it('Mo3 é a média simples; com um DNF, DNF', () => {
    const xs = [S({ fm: 30 }), S({ fm: 25 }), S({ fm: 30 })]; expect(summary(xs, m.value, m.defs).avg[3].now).toBeCloseTo(85 / 3, 6);
    expect(ao([...xs, S({ pen: 'DNF' })], 3, m.value, true)).toBe(Infinity);
  });
  it('lê a solução: rotação não conta, r = Rw, fatia é recusada, comentários e parênteses saem', () => {
    expect(parseSolution("R U2 (F') x r // bloco\nD2' Lw")).toEqual({ ok: true, moves: ['R', 'U2', "F'", 'x', 'Rw', 'D2', 'Lw'], count: 6 });
    expect(parseSolution('R M U')).toEqual({ ok: false, bad: 'M' });
  });
  it('confere se resolve, mesmo terminando com o cubo virado', async () => {
    const p = (t: string) => (parseSolution(t) as { moves: string[] }).moves;
    expect(await solves("R U F", p("F' U' R'"))).toBe(true);
    expect(await solves("R U F", p("F' U'"))).toBe(false);
    expect(await solves("R", p("Lw' x"))).toBe(true); // Lw' = R' com rotação: o cubo termina resolvido de outro jeito
  }, 30000);
});
describe('Multi-Blind', () => {
  const m = metric('333mbf');
  it('pontos e DNF pela regra da WCA', () => {
    expect([mbfPoints(8, 10), mbfPoints(3, 7)]).toEqual([6, -1]);
    expect([mbfDnf(1, 1), mbfDnf(1, 2), mbfDnf(2, 2), mbfDnf(2, 4), mbfDnf(2, 5)]).toEqual([true, true, false, false, true]);
  });
  it('ordena por pontos, depois tempo, depois menos cubos perdidos', () => {
    const a = mbfValue(S({ mb: [8, 10], t: 3_000_000 })), b = mbfValue(S({ mb: [7, 8], t: 1_000_000 })), c = mbfValue(S({ mb: [6, 6], t: 1_000_000 }));
    expect(b).toBeLessThan(a); expect(c).toBeLessThan(a); // 8/10, 7/8 e 6/6 valem 6 pontos: vence o mais rápido
    expect(mbfValue(S({ mb: [6, 6], t: 1_000_000 }))).toBeLessThan(b); // mesmo tempo: menos cubos perdidos
    expect(mbfValue(S({ mb: [9, 10], t: 3_500_000 }))).toBeLessThan(b); // mais pontos vence, mesmo mais lento
  });
  it('o valor volta a resolvidos/tentados e tempo', () => {
    const v = mbfValue(S({ mb: [8, 10], t: 3_123_450 })); expect(mbfDecode(v)).toEqual({ ok: 8, tried: 10, t: 3_123_450 });
    expect(m.single(v)).toBe('8/10 52:03.45');
    expect(mbfDecode(mbfValue(S({ mb: [140, 150], t: 86_400_000 })))).toEqual({ ok: 140, tried: 150, t: 86_400_000 }); // 100+ cubos
    expect(Number.isSafeInteger(mbfValue(S({ mb: [999, 999], t: 99_999_999 })))).toBe(true); expect(m.solve(S({ mb: [1, 2], t: 9000 }))).toBe('DNF'); expect(m.defs).toEqual([]);
  });
});
