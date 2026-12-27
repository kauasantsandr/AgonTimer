import { describe, expect, it } from 'vitest';
import type { TimedMove } from '../src/cube/training';
import { FACES, analyze, startState } from '../src/cube/cfop';
import { SOLVED } from '../src/cube/facelets';
import { mul, type Quat } from '../src/cube/gyro';
import { angle, decodeTrack, encodeTrack, inverse, slerp, type Pose } from '../src/cube/gyroTrack';
import { ROTS, SEEN, rotation } from '../src/cube/rots';
import { fixedOrientation, orientationOf, seenMoves } from '../src/cube/orient';
const DEG = Math.PI / 180, turn = (axis: 'x' | 'y' | 'z', deg: number): Quat => { const a = (deg * DEG) / 2; return { x: 0, y: 0, z: 0, [axis]: Math.sin(a), w: Math.cos(a) }; };
const SOLVE = "F R2 B' L D2 F' L2 D B R' U R U R' U' R U R' y' U R U' R' U R U R' y' U' R U' R' U2 R U' R' y U L' U' L U' L' U L R U R' U R U2 R' U R U R' U' R' F R2 U' R' U' R U R' F'";
/** A solve como a pessoa a fez: os giros que o cubo informa e a posição real em cada um. */
function human(text: string) {
  let r = 0, t = 0; const moves: TimedMove[] = [], rots: number[] = [], names: string[] = [];
  for (const k of text.split(' ')) { if (/^[xyz]/.test(k)) { r = ROTS.findIndex((_, i) => rotation(r, i).join() === k); t += 250; continue; } moves.push({ m: FACES[SEEN[r].indexOf(k[0])] + k.slice(1), t }); rots.push(r); names.push(k); t += 170; }
  return { moves, rots, names, a: analyze(startState(SOLVED, moves), moves)! };
}
const h = human(SOLVE), end = h.moves.at(-1)!.t;
/** Orientação real, sem tremor, no instante t. */
const real = (t: number) => { let i = h.moves.findIndex((m) => m.t > t); if (i < 0) i = h.moves.length - 1; const to = h.moves[i].t - 60; return slerp(ROTS[h.rots[Math.max(0, i - 1)]].q, ROTS[h.rots[i]].q, t < 0 ? 1 : Math.min(1, Math.max(0, (t - (to - 200)) / 200))); };
/** O que o cubo gravaria. `cal`: como ele estava virado ao calibrar; a mão treme, balança e o sensor deriva. */
function gy(cal: Quat, o: { shake?: number; drift?: number } = {}) {
  const { shake = 9, drift = 0 } = o, out: Pose[] = [];
  for (let t = -1000; t <= end + 300; t += 20) { const wob = mul(turn('x', shake * Math.sin(t / 55) + 8 * Math.sin(t / 700)), turn('z', shake * 0.7 * Math.sin(t / 73 + 1))); out.push({ t, q: mul(inverse(cal), mul(turn('y', (drift * t) / end), mul(wob, real(t)))) }); }
  return encodeTrack(out)!;
}
const view = (g: string, smooth?: boolean) => orientationOf({ gy: g }, h.moves, h.a, false, smooth);
/** Tremor: quanto o cubo gira por quadro do GIF, em média, nos trechos sem rotação. */
const jitter = (at: (t: number) => Quat) => { let s = 0, n = 0; for (let t = 0; t < end; t += 50) if (angle(real(t - 400), real(t + 450)) < 0.01) { s += angle(at(t), at(t + 50)); n++; } return s / n / DEG; };
const tilt = (at: (t: number) => Quat) => { let s = 0, n = 0; for (let t = 0; t < end; t += 50) { s += angle(at(t), real(t)); n++; } return s / n / DEG; };
describe('giroscópio estabilizado', () => {
  it('o tremor da mão quase some', () => { const g = gy(turn('x', 0)); expect(jitter(view(g, false).at)).toBeGreaterThan(4); expect(jitter(view(g).at)).toBeLessThan(jitter(view(g, false).at) / 5); });
  it('calibrado torto: o cubo aparece reto e as rotações são as que a pessoa fez', () => {
    for (const cal of [turn('x', 28), turn('z', -30), mul(turn('y', 25), turn('x', 15))]) { const v = view(gy(cal)); expect(v.rots).toEqual(h.rots); expect(tilt(v.at)).toBeLessThan(6); expect(tilt(view(gy(cal), false).at)).toBeGreaterThan(20); }
  });
  it('a deriva do sensor ao longo da solve é compensada', () => { const v = view(gy(turn('x', 10), { drift: 50 })); expect(seenMoves(h.moves, v.rots)).toEqual(h.names); expect(tilt(v.at)).toBeLessThan(6); });
  it('um balanço rápido e grande não vira rotação', () => {
    const at = h.moves[20].t, g = encodeTrack(decodeTrack(gy(turn('x', 0), { shake: 3 })).flatMap((p) => (Math.abs(p.t - at) < 130 ? [] : [p])).concat([{ t: at - 60, q: mul(turn('x', 62), real(at - 60)) }, { t: at + 60, q: mul(turn('x', 62), real(at + 60)) }]).sort((x, y) => x.t - y.t))!;
    expect(view(g).rots).toEqual(h.rots); expect(view(g, false).rots).not.toEqual(h.rots);
  });
  it('calibrado com outra face em cima: a cruz volta para baixo na última camada', () => {
    const cross = FACES.indexOf(h.a.cross), last = h.a.stages.at(-1)!; expect(SEEN[h.rots[last.first]][cross]).toBe('D');
    for (const cal of [turn('x', 90), turn('z', 90), turn('x', 180)]) for (let i = last.first; i < last.end; i++) expect(SEEN[view(gy(cal)).rots[i]][cross]).toBe('D');
  });
  it('sem saltos, também nas rotações', () => { const v = view(gy(turn('x', 20))); for (let t = -1000; t < end + 500; t += 10) expect(angle(v.at(t), v.at(t + 10)) / DEG).toBeLessThan(12); });
  it('meia-volta e solve curta não quebram', () => { const x = human("R U y2 R U R'"), t: Pose[] = [{ t: -500, q: ROTS[0].q }, { t: 200, q: ROTS[0].q }, { t: 600, q: turn('y', 180) }, { t: 900, q: turn('y', 180) }], v = orientationOf({ gy: encodeTrack(t) }, x.moves, x.a ?? h.a, false); for (let s = -600; s < 1200; s += 25) { const q = v.at(s); expect(Math.hypot(q.x, q.y, q.z, q.w)).toBeCloseTo(1, 5); } });
  it('sem giroscópio no GIF: a cruz embaixo, parada', () => { const f = fixedOrientation(h.moves, h.a); expect(f.kind).toBe('fixed'); expect(new Set(f.rots).size).toBe(1); expect(f.at(0)).toEqual(f.at(end)); });
});
