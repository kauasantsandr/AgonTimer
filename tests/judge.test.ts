import { describe, it, expect } from 'vitest';
import { finalState, validFacelets } from '../src/cube/judge';
import { SOLVED, applyAlg } from '../src/cube/facelets';
const st = (alg: string) => applyAlg(SOLVED, alg)!;
describe('estado final do Smart Cube', () => {
  it('resolvido', () => expect(finalState(SOLVED)).toBe('solved'));
  it('uma rotação de face, de 90° ou 180°, em qualquer face e sentido: a um giro', () => { for (const f of 'URFDLB') for (const m of [f, f + "'", f + '2']) expect(finalState(st(m))).toBe('one'); });
  it('duas faces ou embaralhado: DNF', () => { for (const a of ['R U', 'U2 D2', "U R'", 'R2 L2', "R U R' U'", 'F2 D L2 B']) expect(finalState(st(a))).toBe('far'); expect(finalState(st("R R'"))).toBe('solved'); });
  it('estado impossível nunca vira penalidade', () => {
    for (const f of ['', SOLVED.slice(1), 'X' + SOLVED.slice(1), SOLVED.replace('U', 'R'), SOLVED.slice(0, 4) + 'R' + SOLVED.slice(5)]) { expect(validFacelets(f)).toBe(false); expect(finalState(f)).toBe('invalid'); }
  });
});
