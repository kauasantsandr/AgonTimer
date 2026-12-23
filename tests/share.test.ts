import { describe, it, expect } from 'vitest';
import { aoWindow, trimmed, summary } from '../src/lib/stats';
import { averageText, madeBy, solveText, reconShareText } from '../src/lib/share';
import type { Solve } from '../src/types';
const S = (t: number, pen: Solve['pen'] = 0, scr = ''): Solve => ({ id: '' + Math.random(), t, pen, scr, c: '', ts: 0 });
describe('detalhes da média', () => {
  const xs = [5000, 4000, 3000, 2000, 1000, 9000, 9000].map((t) => S(t));
  it('a atual são os últimos N', () => expect(aoWindow(xs, 5, 'now')).toEqual({ from: 2, value: summary(xs).avg[5].now }));
  it('a melhor é a janela de menor média, igual ao resumo', () => { const w = aoWindow(xs, 5, 'best')!; expect(w.from).toBe(0); expect(w.value).toBe(summary(xs).avg[5].best); });
  it('empate na melhor: fica a mais antiga', () => expect(aoWindow([1, 1, 1, 1, 1, 1].map((t) => S(t * 1000)), 5, 'best')!.from).toBe(0));
  it('antes de haver N solves, null', () => { expect(aoWindow(xs.slice(0, 4), 5, 'now')).toBeNull(); expect(aoWindow([], 5, 'best')).toBeNull(); });
  it('descarta o melhor e o pior; DNF é o pior', () => expect([...trimmed([S(3000), S(0, 'DNF'), S(1000), S(2000, 2), S(5000)])].sort()).toEqual([1, 2]));
  it('empates: o melhor mais antigo e o pior mais recente', () => expect([...trimmed([S(1000), S(1000), S(2000), S(3000), S(3000)])].sort()).toEqual([0, 4]));
  it('Ao12 descarta um de cada lado; Ao100, cinco', () => { expect(trimmed(Array.from({ length: 12 }, (_, i) => S(i))).size).toBe(2); expect(trimmed(Array.from({ length: 100 }, (_, i) => S(i))).size).toBe(10); });
});
describe('textos para copiar', () => {
  it('assinatura com a data na ordem de cada idioma', () => { const d = new Date(2026, 11, 3).getTime(); expect(madeBy(d)).toBe('Gerado pelo AgonTimer em 03/12/2026'); expect(madeBy(d, 'en-US')).toContain('12/03/2026'); expect(madeBy(d, 'es-ES')).toContain('03/12/2026'); });
  it('solve: tempo e scramble', () => { expect(solveText(S(12345, 2, "R U R'"))).toBe(`${madeBy()}\nsingle: 14.34+\n\n1. 14.34+   R U R'`); expect(solveText(S(0, 'DNF'))).toBe(`${madeBy()}\nsingle: DNF`); });
  it('com reconstrução', () => expect(reconShareText(S(9000, 0, 'R'), "R' // Cruz")).toBe(`${madeBy()}\nsingle: 9.00\n\n1. 9.00   R\n\nR' // Cruz`));
  it('média com descartados entre parênteses', () => {
    const win = [S(3000, 0, 'R'), S(1000, 0, 'U'), S(2000), S(0, 'DNF', 'F'), S(4000, 0, 'L')];
    expect(averageText(win, 3000)).toBe(madeBy() + '\nAo5: 3.00\n\n1. 3.00   R\n2. (1.00)   U\n3. 2.00\n4. (DNF)   F\n5. 4.00   L');
  });
});
