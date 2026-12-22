import { describe, expect, it } from 'vitest';
import { FACES, HOLD, invert, run } from '../src/cube/cfop';
import { holdQuat, liveCross } from '../src/cube/hold';
import { SOLVED, STICKERS } from '../src/cube/facelets';
import { gyro, mul } from '../src/cube/gyro';
const spin = (q: { x: number; y: number; z: number; w: number }, v: readonly number[]) => { const r = mul(mul(q, { x: v[0], y: v[1], z: v[2], w: 0 }), { x: -q.x, y: -q.y, z: -q.z, w: q.w }); return [r.x, r.y, r.z].map((n) => Math.round(n) + 0); };
describe('cruz ao vivo', () => {
  it('cada face da cruz vai para baixo, e o cubo todo gira como na reconstrução', () => {
    for (let f = 0; f < 6; f++) {
      const q = holdQuat(FACES[f]); expect(spin(q, STICKERS[f * 9 + 4].normal)).toEqual([0, -1, 0]);
      const held = run(SOLVED, HOLD[f]); // cor em cada centro depois da rotação
      for (let k = 0; k < 6; k++) { const to = spin(q, STICKERS[k * 9 + 4].normal), at = STICKERS.findIndex((s, i) => i % 9 === 4 && s.normal.join() === to.join()); expect(held[at]).toBe(SOLVED[k * 9 + 4]); }
    }
  });
  it('sem cruz não vira; com a cruz pronta, acha a face e não troca quando ela é desmontada por um algoritmo', () => {
    const scr = "R U F' L2 D B' R2 U' F D2 L B2", s = run(SOLVED, scr); expect(liveCross(s, null)).toBeNull();
    // Branco (U) resolvido, só a última camada (D) bagunçada: T-perm feita com o branco embaixo, vista daqui.
    const alg = "L D L' D' L' F L2 D' L' D' L D L' F'", ll = run(SOLVED, invert(alg)); expect(liveCross(ll, null)).toEqual({ face: 'U', pairs: 4 });
    let c = liveCross(ll, null), st = ll; for (const m of alg.split(' ')) { st = run(st, m); c = liveCross(st, c); expect(c?.face).toBe('U'); }
  });
  it('troca se outra cruz avança mais, em vez de ficar numa que apareceu por acaso', () => {
    const s = run(SOLVED, invert("R U R' U'")); // cruz embaixo (D), com 3 pares
    expect(liveCross(s, { face: 'U', pairs: 1 })?.face).toBe('D');
  });
  it('giroscópio: amostra inválida é ignorada, e a escala da amostra não importa', () => {
    gyro.clear(); gyro.push({ x: 0, y: 0, z: 0, w: 0 }); gyro.push({ x: NaN, y: 0, z: 0, w: 1 }); expect(gyro.get()).toBeNull();
    gyro.push({ x: 0, y: 0, z: 0, w: 2 }); gyro.push({ x: 0, y: 0, z: 1.4, w: 1.4 }); const q = gyro.get()!; expect(Math.hypot(q.x, q.y, q.z, q.w)).toBeCloseTo(1); expect(q.y).toBeCloseTo(Math.SQRT1_2); gyro.clear();
  });
});
