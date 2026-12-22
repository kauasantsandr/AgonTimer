import { describe, it, expect } from 'vitest';
import { cube3x3x3 } from 'cubing/puzzles';
import { EVENTS, GROUPS, generateScramble, noScramble } from '../src/services/scrambles';
import { randomLastLayer, trainScramble } from '../src/services/trainScrambles';
import { applyAlg, SOLVED } from '../src/cube/facelets';
describe('modalidades', () => {
  it('ids únicos, com até 12 caracteres (limite do servidor), e todo grupo existe', () => {
    expect(new Set(EVENTS.map((e) => e.id)).size).toBe(EVENTS.length);
    for (const e of EVENTS) { expect(e.id.length, e.id).toBeLessThanOrEqual(12); expect(GROUPS.some((g) => g.id === e.group)).toBe(true); }
  });
  it('relay: um scramble por linha, na ordem 2x2, 3x3, 4x4', async () => {
    const l = (await generateScramble('relay234')).split('\n'); expect(l.map((x) => x.split(':')[0])).toEqual(['2x2', '3x3', '4x4']);
  }, 30000);
  it('Multi-Blind: o timer não traz scramble', () => { expect(noScramble('333mbf')).toBe(true); expect(noScramble('333bf')).toBe(false); });
});
describe('treino de casos', () => {
  const seq = (xs: number[]) => { let i = 0; return () => xs[i++ % xs.length]; };
  it('sorteios válidos: paridades iguais e soma das orientações correta', () => {
    for (const set of ['pll', 'oll', 'zbll', 'll'] as const) for (let k = 0; k < 300; k++) {
      const x = randomLastLayer(set);
      expect(x.eo.reduce((a, b) => a + b) % 2).toBe(0); expect(x.co.reduce((a, b) => a + b) % 3).toBe(0);
      if (set === 'pll') expect([...x.eo, ...x.co].every((v) => v === 0)).toBe(true);
      if (set === 'zbll') { expect(x.eo.every((v) => v === 0)).toBe(true); expect(x.co.some((v) => v)).toBe(true); }
      if (set === 'oll') expect([...x.eo, ...x.co].some((v) => v)).toBe(true);
    }
  });
  it('nunca sorteia o cubo resolvido', () => { const x = randomLastLayer('pll', seq([0.99, 0.99, 0.99, 0.5, 0.2, 0.7, 0.1])); expect(x.ep.some((v, i) => v !== i) || x.cp.some((v, i) => v !== i)).toBe(true); });
  it('o scramble deixa o F2L resolvido e a camada de cima no caso pedido', async () => {
    const kp = await cube3x3x3.kpuzzle();
    for (const set of ['pll', 'oll', 'zbll', 'll'] as const) for (let k = 0; k < 3; k++) {
      const scr = await trainScramble(set), d = kp.defaultPattern().applyAlg(scr).patternData;
      for (let i = 4; i < 12; i++) { expect(d.EDGES.pieces[i]).toBe(i); expect(d.EDGES.orientation[i]).toBe(0); }
      for (let i = 4; i < 8; i++) { expect(d.CORNERS.pieces[i]).toBe(i); expect(d.CORNERS.orientation[i]).toBe(0); }
      if (set === 'pll') expect([...d.EDGES.orientation, ...d.CORNERS.orientation].every((v) => v === 0)).toBe(true);
      expect(applyAlg(SOLVED, scr), `${set}: ${scr}`).not.toBeNull(); // o Smart Cube segue o scramble: só giros de face
    }
  }, 60000);
});
import { drawParts } from '../src/components/ScrambleDraw';
describe('desenho do scramble', () => {
  it('relay: um desenho por parte; Megaminx: todas as linhas; treino e OH: o quebra-cabeça certo', () => {
    expect(drawParts('relay234', "2x2: R U\n3x3: F\n4x4: Rw U")).toEqual([{ puzzle: '2x2x2', alg: 'R U' }, { puzzle: '3x3x3', alg: 'F' }, { puzzle: '4x4x4', alg: 'Rw U' }]);
    expect(drawParts('minx', "R++ D-- U'\nR-- D++ U")).toEqual([{ puzzle: 'megaminx', alg: "R++ D-- U' R-- D++ U" }]); // o Megaminx tem 7 linhas: todas valem
    expect(drawParts('tr_pll', 'R U')[0].puzzle).toBe('3x3x3'); expect(drawParts('444oh', 'R')[0].puzzle).toBe('4x4x4'); expect(drawParts('mtetram', 'R')[0].puzzle).toBe('master_tetraminx'); expect(drawParts('fto', 'R')[0].puzzle).toBe('fto');
  });
});
