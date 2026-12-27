import { FACES, type Analysis } from './cfop';
import { mul, type Quat } from './gyro';
import { angle, inverse, poseAt, type Pose } from './gyroTrack';
import { ROTS, SEEN, nearest } from './rots';
import type { TimedMove } from './training';
/**
 * Estabiliza a orientação medida pelo giroscópio, só para mostrar: o que foi gravado na solve não muda.
 * 1. Nivela: tira a inclinação constante (cubo torto ao calibrar, jeito de segurar) e a que muda devagar (deriva do sensor).
 * 2. Decide em qual das 24 posições o cubo estava a cada instante, olhando a solve inteira: um balanço rápido não vira rotação.
 * 3. Mostra essa posição, com passagens suaves e só um pouco do movimento real da mão.
 */
const DEG = Math.PI / 180, STEP = 40, MAX_POINTS = 20_000;
/** Custo de trocar de posição e quanto pesa, a cada 100 ms, estar a 25° da posição escolhida. */
const SWITCH = 6, UNIT = 25 * DEG;
/** Parte do movimento da mão que continua aparecendo. */
const HAND = 0.25;
/** Larguras das médias, em ms: nivelar aos poucos, tremor da mão e passagem entre posições. */
const LEVEL = 2500, SHAKE = 140, TURN = 80;
const ID: Quat = { x: 0, y: 0, z: 0, w: 1 };
const dot = (a: Quat, b: Quat) => a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
const same = (q: Quat, ref: Quat): Quat => (dot(q, ref) < 0 ? { x: -q.x, y: -q.y, z: -q.z, w: -q.w } : q);
const sum = (qs: Quat[], w: (i: number) => number, from = 0, to = qs.length): Quat => { let x = 0, y = 0, z = 0, v = 0; for (let i = from; i < to; i++) { const k = w(i), q = qs[i]; x += q.x * k; y += q.y * k; z += q.z * k; v += q.w * k; } return { x, y, z, w: v }; };
const unit = (q: Quat): Quat => { const l = Math.hypot(q.x, q.y, q.z, q.w); return l < 1e-6 ? ID : { x: q.x / l, y: q.y / l, z: q.z / l, w: q.w / l }; };
/** Média móvel gaussiana. Os sinais dos quaternions já têm de ser contínuos. */
function blur(qs: Quat[], sigma: number, weight: (i: number) => number = () => 1): Quat[] {
  const r = Math.ceil(sigma * 2.5), g = Array.from({ length: r + 1 }, (_, i) => Math.exp(-(i * i) / (2 * sigma * sigma)));
  return qs.map((_, c) => sum(qs, (i) => g[Math.abs(i - c)] * weight(i), Math.max(0, c - r), Math.min(qs.length, c + r + 1)));
}
/** Inclinação que falta corrigir em cada ponto, para a posição `rots[i]`; perto da identidade. */
const errors = (qs: Quat[], rots: number[]) => qs.map((q, i) => same(mul(ROTS[rots[i]].q, inverse(q)), ID));
/** A sequência de posições mais provável: perto do que foi medido e com o mínimo de trocas (Viterbi). */
function path(qs: Quat[], step: number): number[] {
  let cost = new Array<number>(24).fill(0); const back: number[][] = [];
  for (const q of qs) {
    const from = cost.reduce((b, c, i) => (c < cost[b] ? i : b), 0), jump = cost[from] + SWITCH, prev: number[] = [];
    cost = cost.map((c, r) => { prev.push(c <= jump ? r : from); return Math.min(c, jump) + (angle(ROTS[r].q, q) / UNIT) ** 2 * (step / 100); }); back.push(prev);
  }
  let r = cost.reduce((b, c, i) => (c < cost[b] ? i : b), 0); const out = new Array<number>(qs.length);
  for (let i = qs.length - 1; i >= 0; i--) { out[i] = r; r = back[i][r]; }
  return out;
}
/**
 * A última camada é feita com a cruz embaixo. Se o giroscópio diz que ela ficou de lado ou em cima quase o tempo todo, o cubo foi
 * calibrado em outra posição: devolve a rotação que o põe de pé. Em volta do eixo vertical não há como saber.
 */
function upright(rots: number[], a: Analysis): number {
  const ll = a.stages.filter((s) => s.key === 'oll' || s.key === 'pll').flatMap((s) => rots.slice(s.first, s.end)), cross = FACES.indexOf(a.cross); if (ll.length < 6) return 0;
  const n = new Map<string, number>(); for (const r of ll) n.set(SEEN[r][cross], (n.get(SEEN[r][cross]) ?? 0) + 1);
  const [side, k] = [...n].sort((x, y) => y[1] - x[1])[0]; if (side === 'D' || k < ll.length * 0.7) return 0;
  const f = FACES.indexOf(side); return ROTS.map((_, i) => i).filter((i) => SEEN[i][f] === 'D').sort((x, y) => angle(ROTS[x].q, ID) - angle(ROTS[y].q, ID) || x - y)[0];
}
export function steady(track: Pose[], moves: TimedMove[], a: Analysis): { rots: number[]; at(t: number): Quat } {
  const t0 = track[0].t, span = Math.max(track.at(-1)!.t, moves.at(-1)?.t ?? 0) - t0, step = Math.max(STEP, span / MAX_POINTS), size = Math.floor(span / step) + 2;
  let qs: Quat[] = []; for (let i = 0; i < size; i++) { const q = poseAt(track, t0 + i * step); qs.push(i ? same(q, qs[i - 1]) : q); }
  for (let k = 0; k < 6; k++) { const e = unit(sum(errors(qs, qs.map(nearest)), () => 1)); qs = qs.map((q) => mul(e, q)); if (angle(e, ID) < 0.1 * DEG) break; }
  let rots = path(qs, step);
  // Durante uma rotação o erro é o próprio movimento, não inclinação: esses instantes não contam.
  const err = errors(qs, rots), ok = err.map((e) => (angle(e, ID) < 30 * DEG ? 1 : 0)), slow = blur(err, LEVEL / step, (i) => ok[i]).map(unit);
  qs = qs.map((q, i) => mul(slow[i], q)); rots = path(qs, step);
  const near = (t: number) => Math.min(size - 1, Math.max(0, Math.round((t - t0) / step))), up = ROTS[upright(moves.map((m) => rots[near(m.t)]), a)].q;
  const hand = blur(qs, SHAKE / step).map(unit), held = blur(rots.map((r, i) => same(ROTS[r].q, qs[i])), TURN / step).map(unit); // o sinal vem do medido: a passagem gira para o mesmo lado da mão
  const poses: Pose[] = held.map((h, i) => ({ t: t0 + i * step, q: mul(up, unit(sum([h, same(hand[i], h)], (k) => (k ? HAND : 1 - HAND)))) }));
  return { rots: moves.map((m) => nearest(mul(up, ROTS[rots[near(m.t)]].q))), at: (t) => poseAt(poses, t) };
}
