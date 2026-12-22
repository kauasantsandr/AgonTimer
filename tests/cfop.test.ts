import { describe, expect, it } from 'vitest';
import { SOLVED, applyAlg } from '../src/cube/facelets';
import { OLL, PLL, analyze, f2lDone, invert, merge, ollCase, ollDone, pllCase, run, startState } from '../src/cube/cfop';
/** Estado que o algoritmo resolve, visto com a cruz embaixo (compensa a rotação líquida do algoritmo). */
function caseState(alg: string): string {
  const t = run(SOLVED, alg), centers = [4, 13, 22, 31, 40, 49].map((i) => t[i]);
  return run(centers.map((c) => c.repeat(9)).join(''), invert(alg));
}
describe('CFOP', () => {
  it('cada OLL preserva o F2L e é reconhecida pelo próprio nome', () => {
    for (const [name, alg] of OLL) {
      const s = caseState(alg);
      expect(f2lDone(s, 3), name).toBe(true); expect(ollDone(s, 3), name).toBe(false);
      expect(ollCase(s), name).toBe(name);
    }
  });
  it('cada PLL é reconhecida pelo próprio nome, com qualquer AUF antes', () => {
    for (const [name, alg] of PLL) for (const u of ['', 'U', 'U2', "U'"]) {
      const s = run(caseState(alg), u);
      expect(ollDone(s, 3), name).toBe(true); expect(pllCase(s), name + ' ' + u).toBe(name);
    }
  });
  it('junta giros e analisa um solve com OLL pulada e PLL T', () => {
    expect(merge(['R', 'R', 'U', "U'", 'F'])).toEqual(['R2', 'F']);
    const alg = "R U R' U' R' F R2 U' R' U' R U R' F'".split(' ');
    const moves = alg.map((m, i) => ({ m, t: i * 100 })), start = startState(SOLVED, moves);
    const a = analyze(start, moves)!;
    expect(a.complete).toBe(true); expect(a.cross).toBe('D');
    const oll = a.stages.find((s) => s.key === 'oll')!, pll = a.stages.find((s) => s.key === 'pll')!;
    expect(oll.case).toBe('skip'); expect(pll.case).toBe('T'); expect(pll.moves.length).toBe(14); expect(a.moves).toBe(14);
  });
  it('acha a cruz em outra cor e nomeia os giros com a cruz embaixo', () => {
    const scramble = "R U F' L2 B D2 R' U2 F", solve = invert(scramble).split(' ');
    const start = applyAlg(SOLVED, scramble)!, a = analyze(start, solve.map((m, i) => ({ m, t: i * 200 })))!;
    expect(a.complete).toBe(true); expect(a.stages.map((s) => s.key)).toEqual(['cross', 'p1', 'p2', 'p3', 'p4', 'oll', 'pll']);
    expect(a.stages.reduce((n, s) => n + s.to - s.from, 0)).toBe((solve.length - 1) * 200);
  });
});
describe('técnicas do F2L', () => {
  /** Solve inteiro (cruz, o trecho testado, OLL e PLL), um giro a cada 100 ms; `gap` é uma parada antes do giro `at` do trecho. */
  const PRE = "F R2 B' L D2 F' U L2 D B R'".split(' '), POST = "F R U R' U' F' R U R' U' R' F R2 U' R' U' R U R' F'".split(' ');
  const techs = (mid: string, at = -1, gap = 0) => {
    const alg = [...PRE, ...mid.split(' '), ...POST], a = analyze(applyAlg(SOLVED, invert(alg.join(' ')))!, alg.map((m, i) => ({ m, t: i * 100 + (at >= 0 && i >= PRE.length + at ? gap : 0) })))!;
    expect(a.complete).toBe(true); expect(a.cross).toBe('D'); return a.stages.flatMap((s) => (s.key === 'cross' ? [] : s.tech ?? []));
  };
  it('pseudo slotting: quina e meio de pares diferentes, com a camada de baixo girada', () => { for (const x of ["D R U R' D'", "D R U R' U2 R U' R' D'", "D' L' U' L D"]) expect(techs(x), x).toEqual(['pseudo']); });
  it('keyhole: uma peça só, com a camada de baixo girada', () => { for (const x of ["D' R U' R' D U R U' R' U' F' U F", "D R U' R' D' U R U' R' U' F' U F"]) expect(techs(x), x).toEqual(['keyhole']); });
  const SET = "U2 F' U2 F U' R U R' U R' U' R U' L' U L U' L' U' L U' B' U B U L U' L'";
  it('multi slotting: a inserção de um par deixa o próximo pronto, emendando nele', () => { expect(techs(SET)).toEqual(['multi']); expect(techs(SET, 8, 600)).toEqual([]); });
  it('xcross: conta os pares prontos quando a cruz termina', () => {
    const cross = (mid: string) => { const alg = [...PRE, ...mid.split(' ').filter(Boolean), ...POST]; return analyze(applyAlg(SOLVED, invert(alg.join(' ')))!, alg.map((m, i) => ({ m, t: i * 100 })))!.stages[0].tech; };
    const P = ["U R U' R'", "U' L' U L", "U B U' B'", "U' B' U B"];
    expect([4, 3, 2, 1, 0].map((n) => cross(P.slice(0, n).join(' ')))).toEqual([undefined, ['x1'], ['x2'], ['x3'], ['x4']]);
  });
  it('pares comuns não recebem nome', () => { for (const x of ["U R U' R' U' F' U F", "U R U' R' U' L' U L U B U' B'", "R U' R' U R U' R' U2 L' U L"]) expect(techs(x), x).toEqual([]); });
});
