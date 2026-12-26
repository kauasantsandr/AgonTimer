import { STICKERS } from './facelets';
import { FACES } from './cfop';
import { mul, type Quat } from './gyro';
import { angle, inverse } from './gyroTrack';
const axisQuat = (token: string): Quat => { const a = (token.endsWith('2') ? -Math.PI : token.endsWith("'") ? Math.PI / 2 : -Math.PI / 2) / 2, s = Math.sin(a); return { x: token[0] === 'x' ? s : 0, y: token[0] === 'y' ? s : 0, z: token[0] === 'z' ? s : 0, w: Math.cos(a) }; };
/** As 24 posições do cubo inteiro, a partir de "branco em cima, verde na frente", com a menor sequência de rotações que leva a cada uma. */
export const ROTS: { q: Quat; seq: string[] }[] = (() => {
  const out: { q: Quat; seq: string[] }[] = [{ q: { x: 0, y: 0, z: 0, w: 1 }, seq: [] }], T = ['x', 'y', 'z'].flatMap((a) => [a, a + "'", a + '2']);
  for (let i = 0; i < out.length; i++) for (const t of T) { const q = mul(axisQuat(t), out[i].q); if (!out.some((r) => angle(r.q, q) < 0.1)) out.push({ q, seq: [...out[i].seq, t] }); }
  return out;
})();
export const nearest = (q: Quat): number => { let b = 0; for (let i = 1; i < ROTS.length; i++) if (angle(ROTS[i].q, q) < angle(ROTS[b].q, q)) b = i; return b; };
/** SEEN[r][f]: a face em que a pessoa vê a face `f` do cubo na posição `r`. */
export const SEEN: string[][] = ROTS.map(({ q }) => [...FACES].map((_, f) => { const n = STICKERS[f * 9 + 4].normal, v = mul(mul(q, { x: n[0], y: n[1], z: n[2], w: 0 }), inverse(q)); return FACES[STICKERS.findIndex((s, i) => i % 9 === 4 && Math.hypot(s.normal[0] - v.x, s.normal[1] - v.y, s.normal[2] - v.z) < 0.1) / 9 | 0]; }));
/** Rotações (como a pessoa as faz) que levam da posição `a` à `b`. */
const PATH: string[][][] = ROTS.map((a) => ROTS.map((b) => ROTS[nearest(mul(b.q, inverse(a.q)))].seq));
export const rotation = (a: number, b: number): string[] => PATH[a][b];
