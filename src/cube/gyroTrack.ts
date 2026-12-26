import type { Quat } from './gyro';
/**
 * Orientação do cubo ao longo de uma solve, medida pelo giroscópio. As amostras chegam com o relógio do navegador, e os giros são
 * gravados com o do cubo: `trackOf` passa as amostras para o tempo dos giros usando os que têm os dois horários, então cada
 * giro encontra a orientação daquele instante. O que se grava (`Solve.gy`) são só os pontos necessários para refazer a curva.
 */
export interface Pose { /** ms desde o 1º giro (negativo antes dele) */ t: number; q: Quat }
export interface Sample { /** relógio do navegador */ at: number; q: Quat }
/** Um giro com horário nos dois relógios. */
export interface Tie { local: number; t: number }
const dot = (a: Quat, b: Quat) => a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
/** Ângulo entre duas orientações, em radianos. */
export const angle = (a: Quat, b: Quat) => 2 * Math.acos(Math.min(1, Math.abs(dot(a, b))));
export const inverse = (q: Quat): Quat => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
/** Interpolação esférica pelo caminho mais curto. */
export function slerp(a: Quat, b: Quat, k: number): Quat {
  let d = dot(a, b); const s = d < 0 ? -1 : 1; d = Math.min(1, Math.abs(d));
  const o = Math.acos(d), n = Math.sin(o), p = n < 1e-5 ? 1 - k : Math.sin((1 - k) * o) / n, r = (n < 1e-5 ? k : Math.sin(k * o) / n) * s;
  const q = { x: a.x * p + b.x * r, y: a.y * p + b.y * r, z: a.z * p + b.z * r, w: a.w * p + b.w * r }, l = Math.hypot(q.x, q.y, q.z, q.w);
  return { x: q.x / l, y: q.y / l, z: q.z / l, w: q.w / l };
}
/** Quanto da orientação fica gravado antes do 1º giro e depois do último, em ms. */
export const LEAD = 1000, TAIL = 300;
export function trackOf(samples: Sample[], ties: Tie[], end: number): Pose[] {
  const c = ties.filter((x, i) => !i || x.local > ties[i - 1].local); if (!c.length) return [];
  let k = 0; const out: Pose[] = [];
  for (const { at, q } of samples) {
    while (k < c.length - 2 && at > c[k + 1].local) k++;
    const a = c[k], b = c[k + 1], t = !b || at <= a.local ? a.t + (at - a.local) : at >= b.local ? b.t + (at - b.local) : a.t + ((at - a.local) / (b.local - a.local)) * (b.t - a.t);
    if (t >= -LEAD && t <= end + TAIL && t >= (out.at(-1)?.t ?? -Infinity)) out.push({ t, q });
  }
  return out;
}
/** Tira os pontos que a interpolação refaz com erro de até `tol` radianos. O primeiro e o último sempre ficam. */
export function simplify(xs: Pose[], tol: number): Pose[] {
  if (xs.length < 3) return xs;
  const keep = new Uint8Array(xs.length), stack: [number, number][] = [[0, xs.length - 1]]; keep[0] = keep[xs.length - 1] = 1;
  while (stack.length) {
    const [a, b] = stack.pop()!, A = xs[a], B = xs[b], span = B.t - A.t || 1; let worst = tol, at = -1;
    for (let i = a + 1; i < b; i++) { const e = angle(xs[i].q, slerp(A.q, B.q, (xs[i].t - A.t) / span)); if (e > worst) { worst = e; at = i; } }
    if (at > 0) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return xs.filter((_, i) => keep[i]);
}
/** Erro aceito ao gravar (3°) e máximo de pontos: numa solve muito longa, a tolerância aumenta até caber. */
export const TOLERANCE = (3 * Math.PI) / 180, MAX_KEYS = 500;
// Cada ponto ocupa 7 caracteres: 2 com o tempo desde o anterior (em 10 ms) e 5 com a orientação (o maior componente é deduzido dos outros três).
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', CODE = new Map([...ABC].map((c, i) => [c, i])), UNIT = 10, MAX_STEP = 4095, HALF = 255;
const put = (n: number, len: number) => { let s = ''; for (let i = len - 1; i >= 0; i--) s += ABC[Math.floor(n / 64 ** i) % 64]; return s; };
const take = (s: string) => [...s].reduce((n, c) => n * 64 + CODE.get(c)!, 0);
function packQuat(q: Quat): string {
  const v = [q.x, q.y, q.z, q.w], big = v.reduce((b, x, i) => (Math.abs(x) > Math.abs(v[b]) ? i : b), 0), s = v[big] < 0 ? -1 : 1;
  return put(v.filter((_, i) => i !== big).reduce((n, x) => n * 512 + Math.max(0, Math.min(2 * HALF, Math.round(x * s * Math.SQRT2 * HALF) + HALF)), big), 5);
}
function unpackQuat(s: string): Quat {
  let n = take(s); const r: number[] = []; for (let i = 0; i < 3; i++) { r.unshift(((n % 512) - HALF) / HALF / Math.SQRT2); n = Math.floor(n / 512); }
  const v = [...r]; v.splice(n % 4, 0, Math.sqrt(Math.max(0, 1 - r.reduce((a, x) => a + x * x, 0)))); const l = Math.hypot(...v); return { x: v[0] / l, y: v[1] / l, z: v[2] / l, w: v[3] / l };
}
/** Texto gravado na solve; undefined se o cubo não mandou orientação suficiente. */
export function encodeTrack(track: Pose[]): string | undefined {
  if (track.length < 2) return undefined;
  let tol = TOLERANCE, keys = simplify(track, tol); while (keys.length > MAX_KEYS) keys = simplify(track, (tol *= 1.5));
  let last = 0, out = '';
  for (const { t, q } of keys) { let n = Math.max(last, Math.round((t + LEAD) / UNIT)); for (; n - last > MAX_STEP; last += MAX_STEP) out += put(MAX_STEP, 2) + packQuat(poseAt(track, (last + MAX_STEP) * UNIT - LEAD)); out += put(n - last, 2) + packQuat(q); last = n; }
  return out;
}
export const isTrack = (x: unknown): x is string => typeof x === 'string' && x.length >= 14 && x.length <= 7 * 2 * MAX_KEYS && x.length % 7 === 0 && /^[\w-]+$/.test(x);
export function decodeTrack(s: string | undefined): Pose[] {
  if (!isTrack(s)) return []; let n = 0;
  return Array.from({ length: s.length / 7 }, (_, i) => { n += take(s.slice(i * 7, i * 7 + 2)); return { t: n * UNIT - LEAD, q: unpackQuat(s.slice(i * 7 + 2, i * 7 + 7)) }; });
}
/** Orientação em um instante: entre dois pontos, a passagem suave de um para o outro; fora deles, o mais próximo. */
export function poseAt(track: Pose[], t: number): Quat {
  let a = 0, b = track.length - 1; if (t <= track[0].t) return track[0].q; if (t >= track[b].t) return track[b].q;
  while (b - a > 1) { const m = (a + b) >> 1; if (track[m].t <= t) a = m; else b = m; }
  return slerp(track[a].q, track[b].q, (t - track[a].t) / (track[b].t - track[a].t || 1));
}
