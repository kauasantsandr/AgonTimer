import { describe, expect, it } from 'vitest';
import type { Solve } from '../src/types';
import type { TimedMove } from '../src/cube/training';
import { FACES, HOLD, analyze, merge, renamer, run, startState, stepNames } from '../src/cube/cfop';
import { SOLVED, applyMove } from '../src/cube/facelets';
import { gyro, mul, type Quat } from '../src/cube/gyro';
import { LEAD, MAX_KEYS, TOLERANCE, angle, decodeTrack, encodeTrack, isTrack, poseAt, slerp, trackOf, type Pose, type Sample } from '../src/cube/gyroTrack';
import { ROTS, SEEN, nearest, rotation } from '../src/cube/rots';
import { orientationOf, seenAlg, seenMoves } from '../src/cube/orient';
import { MIN_CONFIDENCE, guessOf } from '../src/cube/guess';
import { holdQuat } from '../src/cube/hold';
import { TrainingMachine } from '../src/cube/training';
import { backupText, readImport } from '../src/lib/backup';
let seed = 11; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, DEG = Math.PI / 180;
const turnBy = (axis: 'x' | 'y' | 'z', deg: number): Quat => { const a = (deg * DEG) / 2; return { x: 0, y: 0, z: 0, [axis]: Math.sin(a), w: Math.cos(a) }; };
/** Uma solve como a pessoa a faz, com rotações no meio: devolve os giros que o cubo informaria e a posição em cada um. */
function human(text: string, gap = 180) {
  let r = 0, t = 0; const moves: TimedMove[] = [], rots: number[] = [], names: string[] = [];
  for (const k of text.split(/\s+/)) {
    if (/^[xyz]/.test(k)) { r = ROTS.findIndex((_, i) => rotation(r, i).join() === k); t += 200; continue; }
    moves.push({ m: FACES[SEEN[r].indexOf(k[0])] + k.slice(1), t }); rots.push(r); names.push(k); t += gap;
  }
  const start = startState(SOLVED, moves); return { moves, rots, names, start, a: analyze(start, moves)! };
}
const CROSS = "F R2 B' L D2 F' L2 D B R'", T = "R U R' U' R' F R2 U' R' U' R U R' F'", SUNE = "R U R' U R U2 R'";
const F2L = "U R U R' U' R U R' y' U R U' R' U R U R' y' U' R U' R' U2 R U' R' y U L' U' L U' L' U L";
const SOLVE = `${CROSS} ${F2L} ${SUNE} U ${T}`;
describe('24 posições', () => {
  it('todas diferentes, alcançadas em até duas rotações, com o mesmo efeito do motor de giros', () => {
    expect(ROTS.length).toBe(24); expect(new Set(SEEN.map((s) => s.join(''))).size).toBe(24);
    ROTS.forEach(({ seq }, r) => { expect(seq.length).toBeLessThanOrEqual(2); const s = run(SOLVED, seq.join(' ')); for (let f = 0; f < 6; f++) expect(s[FACES.indexOf(SEEN[r][f]) * 9 + 4], seq.join(' ')).toBe(FACES[f]); });
  });
  it('de uma para a outra, a sequência leva mesmo até ela', () => { for (let a = 0; a < 24; a++) for (let b = 0; b < 24; b++) expect(run(SOLVED, [...ROTS[a].seq, ...rotation(a, b)].join(' '))).toBe(run(SOLVED, ROTS[b].seq.join(' '))); });
  it('a posição convencional nomeia os giros como antes', () => { for (let f = 0; f < 6; f++) { const r = nearest(holdQuat(FACES[f])), name = renamer(HOLD[f]); for (const m of ['U', "R'", 'F2', 'D', 'L', 'B']) expect(SEEN[r][FACES.indexOf(m[0])] + m.slice(1)).toBe(name(m)); } });
});
/** Amostras do giroscópio: a mão inclina o cubo e treme; cada rotação dura até o giro seguinte. */
function sampled(h: ReturnType<typeof human>, o: { drift?: number; hz?: number; tilt?: number } = {}): Sample[] {
  const end = h.moves.at(-1)!.t, out: Sample[] = [], { drift = 1, hz = 50, tilt = 18 } = o;
  for (let t = -1500; t < end + 1000; t += 1000 / hz) {
    let i = h.moves.findIndex((m) => m.t > t); if (i < 0) i = h.moves.length; const a = ROTS[h.rots[Math.max(0, i - 1)]].q, b = ROTS[h.rots[Math.min(i, h.moves.length - 1)]].q;
    const to = h.moves[Math.min(i, h.moves.length - 1)].t - 60, k = t < 0 ? 1 : Math.min(1, Math.max(0, (t - (to - 180)) / 180));
    out.push({ at: 5000 + t * drift, q: mul(turnBy('x', tilt + 3 * Math.sin(t / 300)), slerp(a, b, k)) });
  }
  return out;
}
const S = (x: Partial<Solve> = {}): Solve => ({ id: 'g', t: 20000, pen: 0, scr: '', c: '', ts: 1, src: 'smart-cube', ...x });
describe('giroscópio na solve', () => {
  const h = human(SOLVE), ties = h.moves.map((m) => ({ local: 5000 + m.t * 1.002, t: m.t })), end = h.moves.at(-1)!.t, raw = trackOf(sampled(h, { drift: 1.002 }), ties, end), gy = encodeTrack(raw)!;
  it('passa as amostras para o tempo dos giros, mesmo com os relógios em ritmos diferentes', () => { expect(raw[0].t).toBeGreaterThanOrEqual(-LEAD); expect(raw.at(-1)!.t).toBeLessThanOrEqual(end + 301); const i = h.moves.length - 1; expect(angle(poseAt(raw, h.moves[i].t), mul(turnBy('x', 18 + 3 * Math.sin(end / 300)), ROTS[h.rots[i]].q))).toBeLessThan(2 * DEG); });
  it('grava a solve inteira, em ordem, com erro pequeno e pouco espaço', () => {
    const back = decodeTrack(gy); expect(back.length).toBeLessThan(raw.length / 3); expect(back.every((p, i) => !i || p.t >= back[i - 1].t)).toBe(true);
    for (const p of raw) expect(angle(poseAt(back, p.t), p.q)).toBeLessThan(TOLERANCE + 3 * DEG);
  });
  it('orientação qualquer e intervalo longo voltam iguais; muitos pontos cabem no limite', () => {
    const q = () => { const v = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], l = Math.hypot(...v); return { x: v[0] / l, y: v[1] / l, z: v[2] / l, w: v[3] / l }; };
    const xs: Pose[] = [{ t: -1000, q: q() }, { t: 0, q: q() }, { t: 200_000, q: q() }, { t: 200_500, q: q() }], b = decodeTrack(encodeTrack(xs)); for (const x of xs) expect(angle(poseAt(b, x.t), x.q)).toBeLessThan(1 * DEG); expect(angle(poseAt(b, 100_000), poseAt(xs, 100_000))).toBeLessThan(2 * DEG);
    const many = encodeTrack(Array.from({ length: 6000 }, (_, i) => ({ t: i * 20, q: q() })))!; expect(isTrack(many)).toBe(true); expect(many.length).toBeLessThanOrEqual(7 * 2 * MAX_KEYS);
  });
  it('sem amostras, ou sem horário local nos giros, nada é gravado', () => { expect(encodeTrack(trackOf([], ties, end))).toBeUndefined(); expect(trackOf(sampled(h), [], end)).toEqual([]); expect(decodeTrack(undefined)).toEqual([]); expect(decodeTrack('lixo!')).toEqual([]); });
  it('cada giro encontra a sua orientação: os nomes e as rotações são os que a pessoa fez', () => {
    for (const guess of [false, true]) { const o = orientationOf({ gy }, h.moves, h.a, guess); expect(o.kind).toBe('gyro'); expect(o.rots).toEqual(h.rots); expect(seenMoves(h.moves, o.rots)).toEqual(h.names); expect(seenAlg(h.moves, o.rots, 0, h.moves.length).join(' ')).toBe(SOLVE); }
  });
  it('entre dois giros a orientação muda aos poucos, sem saltos', () => { const o = orientationOf({ gy }, h.moves, h.a, false); for (let t = -900; t < end; t += 16) expect(angle(o.at(t), o.at(t + 16))).toBeLessThan(15 * DEG); });
  it('do cubo até a solve: amostras e giros recebidos pela conexão', () => {
    const x = human("R U R' y' R U R'"), t = new TrainingMachine(), state = startState(SOLVED, x.moves), scr = "R U R' U'"; t.gated = true;
    gyro.clear(); gyro.push({ x: 0, y: 0, z: 0, w: 1 }, 0); // calibra
    t.load(scr, SOLVED); let s = SOLVED; for (const m of scr.split(' ')) { s = applyMove(s, m)!; t.onMove(m, s, 1); } expect(t.start()).toBe(true); s = state;
    const gan = (q: Quat) => ({ x: q.x, y: -q.z, z: q.y, w: q.w }); // eixos do 3D → eixos do GAN
    let k = 0; for (const { at, q } of sampled(x, { tilt: 0 })) { gyro.push(gan(q), at); while (k < x.moves.length && 5000 + x.moves[k].t <= at) { const m = x.moves[k++]; s = applyMove(s, m.m)!; t.onMove(m.m, s, { cube: 900 + m.t, local: 5000 + m.t }); } }
    const text = encodeTrack(trackOf(gyro.samples(), t.ties, t.moves.at(-1)!.t)); gyro.clear(); expect(gyro.samples()).toEqual([]);
    expect(seenMoves(t.moves, orientationOf({ gy: text }, t.moves, h.a, false).rots)).toEqual(x.names);
  });
  it('vai e volta no backup; texto inválido é deixado de fora e o solve fica', () => {
    const back = (x: Partial<Solve>) => readImport(backupText({ sessions: [{ id: 's', name: 'a', event: '333', solves: [S(x)] }], cur: 's', set: { theme: 'dark', insp: false, hold: 300, name: '', serverUrl: '', guessRot: true } } as any)) as any;
    expect(back({ gy }).sessions[0].solves[0].gy).toBe(gy); for (const bad of ['', 'abc', gy + '!', 'A'.repeat(7 * 2 * MAX_KEYS + 7)]) expect(back({ gy: bad }).sessions[0].solves[0]).not.toHaveProperty('gy'); expect(back({}).set.guessRot).toBe(true);
  });
});
describe('sem giroscópio', () => {
  const h = human(SOLVE), before = JSON.stringify(h.moves);
  it('previsão desligada: convencional, com a cruz embaixo', () => { const o = orientationOf({}, h.moves, h.a, false); expect(o.kind).toBe('fixed'); expect(new Set(o.rots).size).toBe(1); expect(seenMoves(h.moves, o.rots)).toEqual(h.moves.map((m) => renamer(h.a.hold)(m.m))); expect(o.at(0)).toEqual(holdQuat(h.a.cross)); });
  it('o exemplo do pedido: a convencional mostra B, e a previsão, o R U R\' que a pessoa fez', () => {
    const o = orientationOf({}, h.moves, h.a, true); expect(o.kind).toBe('guess'); expect(seenMoves(h.moves, orientationOf({}, h.moves, h.a, false).rots).some((m, i) => i >= 10 && m[0] === 'B')).toBe(true);
    const got = seenMoves(h.moves, o.rots).slice(10), want = h.names.slice(10), hit = got.filter((m, i) => m === want[i]).length / want.length; expect(hit).toBeGreaterThan(0.85);
  });
  it('não muda os giros gravados nem a contagem', () => { orientationOf({}, h.moves, h.a, true); expect(JSON.stringify(h.moves)).toBe(before); expect(analyze(h.start, h.moves)).toEqual(h.a); });
  it('outra cor de cruz e giros largos na OLL', () => {
    const w = human(`x2 ${CROSS} ${F2L} ${SUNE} U ${T}`), o = orientationOf({}, w.moves, w.a, true); expect(w.a.cross).toBe('U'); expect(o.kind).toBe('guess'); expect(o.rots.slice(12).every((r) => SEEN[r][0] === 'D')).toBe(true);
  });
  it('sem confiança suficiente, usa a convencional', () => {
    const faces = 'URFDLB'; let low = 0; for (let k = 0; k < 12; k++) { const ms: TimedMove[] = []; let p = ''; for (let i = 0; i < 40; i++) { let f = p; while (f === p) f = faces[Math.floor(rnd() * 6)]; p = f; ms.push({ m: f + ['', "'"][Math.floor(rnd() * 2)], t: i * 60 }); } const a = analyze(startState(SOLVED, ms), ms)!, g = guessOf(ms, a); const o = orientationOf({}, ms, a, true); if (!g || g.confidence < MIN_CONFIDENCE) { low++; expect(o.kind).toBe('fixed'); } else expect(o.kind).toBe('guess'); }
    expect(low).toBeGreaterThan(0); const few = human("R U R'"); expect(guessOf(few.moves.slice(0, 0), few.a)).toBeNull();
  });
  it('a rotação prevista termina antes do giro seguinte', () => { const o = orientationOf({}, h.moves, h.a, true); h.moves.forEach((m, i) => expect(angle(o.at(m.t), ROTS[o.rots[i]].q)).toBeLessThan(1 * DEG)); });
});
it('passos do replay: o segundo quarto aparece como meio giro', () => { expect(stepNames(['R', 'R', 'U', "L'", "L'", 'F', "F'"])).toEqual(['R', 'R2', 'U', "L'", 'L2', 'F', "F'"]); expect(merge(['R', 'R', 'U'])).toEqual(['R2', 'U']); });
