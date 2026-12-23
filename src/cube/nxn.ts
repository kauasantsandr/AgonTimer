import type { V3 } from './facelets';
/**
 * Cubo NxN em facelets, na mesma ordem do 3x3 (URFDLB, linha a linha): serve só para desenhar o estado após um scramble.
 * O 3x3 do Smart Cube continua em facelets.ts; para n = 3 os dois dão o mesmo resultado (tests/nxn.test.ts).
 */
export interface NSticker { pos: V3; normal: V3 }
const FACES = 'URFDLB', NORMAL: V3[] = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const rot = (a: V3, v: V3): V3 => { const d = dot(a, v); return [a[0] * d - (a[1] * v[2] - a[2] * v[1]) + 0, a[1] * d - (a[2] * v[0] - a[0] * v[2]) + 0, a[2] * d - (a[0] * v[1] - a[1] * v[0]) + 0]; };
const key = (s: NSticker) => s.pos.join() + '|' + s.normal.join();
const GEO = new Map<number, { stickers: NSticker[]; index: Map<string, number> }>(), PERMS = new Map<string, number[]>();
function geo(n: number) {
  let g = GEO.get(n); if (g) return g;
  const a = (n - 1) / 2, stickers: NSticker[] = [];
  for (let f = 0; f < 6; f++) for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const pos: V3 = ([[c - a, a, r - a], [a, a - r, a - c], [c - a, a - r, a], [c - a, -a, a - r], [-a, a - r, c - a], [a - c, a - r, -a]] as V3[])[f];
    stickers.push({ pos: pos.map((x) => x + 0) as V3, normal: NORMAL[f] });
  }
  g = { stickers, index: new Map(stickers.map((s, i) => [key(s), i])) }; GEO.set(n, g); return g;
}
export const stickersOf = (n: number) => geo(n).stickers;
export const sizeOf = (facelets: string) => Math.round(Math.sqrt(facelets.length / 6));
export const solvedN = (n: number) => [...FACES].map((f) => f.repeat(n * n)).join('');
/** Giro horário de uma face com `depth` camadas (n = o cubo inteiro). */
function perm(n: number, f: number, depth: number): number[] {
  const id = `${n}:${f}:${depth}`; let p = PERMS.get(id); if (p) return p;
  const { stickers, index } = geo(n), a = NORMAL[f], from = (n - 1) / 2 - depth + 0.5;
  p = stickers.map((_, i) => i);
  stickers.forEach((s, i) => { if (dot(s.pos, a) > from) p![index.get(key({ pos: rot(a, s.pos), normal: rot(a, s.normal) }))!] = i; });
  PERMS.set(id, p); return p;
}
const AXIS: Record<string, number> = { x: 1, y: 0, z: 2 };
/** Aplica um scramble da WCA: faces, largos (Rw, 3Rw, r) e rotações. null se houver outro tipo de giro. */
export function applyN(n: number, alg: string, start = solvedN(n)): string | null {
  let s = start;
  for (const t of alg.split(/\s+/).filter(Boolean)) {
    const m = /^(\d+)?([URFDLBurfdlbxyz])(w)?(2'?|')?$/.exec(t); if (!m) return null;
    const axis = AXIS[m[2]], wide = !!m[3] || (axis == null && m[2] !== m[2].toUpperCase());
    if (m[1] && !wide) return null;
    const depth = axis != null ? n : wide ? Number(m[1] ?? 2) : 1; if (depth > n) return null;
    const p = perm(n, axis ?? FACES.indexOf(m[2].toUpperCase()), depth), times = m[4]?.startsWith('2') ? 2 : m[4] ? 3 : 1;
    for (let k = 0; k < times; k++) { const prev = s; s = p.map((src) => prev[src]).join(''); }
  }
  return s;
}
