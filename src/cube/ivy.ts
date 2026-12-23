import type { V3 } from './facelets';
import { stickersOf } from './nxn';
/**
 * Ivy Cube: 6 folhas (centros) e 4 quinas que giram 120°. Quinas de frente para a pessoa (UFR, que não gira): R à direita (UBR), L à esquerda (UFL), D embaixo (DFR) e B atrás (DBL). As letras são as do csTimer; a posição de cada uma no desenho é escolha nossa.
 * Estado em 18 letras: por face (URFDLB), as duas quinas que giram, na ordem linha a linha, e a folha.
 */
export const IVY_SOLVED = [...'URFDLB'].map((f) => f.repeat(3)).join('');
const AXES: Record<string, V3> = { R: [1, 1, -1], L: [-1, 1, 1], D: [1, -1, 1], B: [-1, -1, -1] }, MOVES = Object.keys(AXES);
const same = (a: V3, b: V3) => a.every((x, i) => x === b[i]), dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Horário visto de fora, em torno da diagonal `a` (vértice ±1). */
const turn = (a: V3, v: V3): V3 => { const d = dot(a, v), c = [a[1] * v[2] - a[2] * v[1], a[2] * v[0] - a[0] * v[2], a[0] * v[1] - a[1] * v[0]]; return v.map((x, i) => (d * a[i] - c[i] - x) / 2) as V3; };
/** Posição de cada adesivo. Quinas: o vértice; folhas: null. `at`: onde a quina fica na face (0 a 3, linha a linha). */
export const IVY_FACES = Array.from({ length: 6 }, (_, f) => {
  const st = stickersOf(2).slice(f * 4, f * 4 + 4), normal = st[0].normal, at = [0, 1, 2, 3].filter((i) => MOVES.some((m) => same(AXES[m], st[i].pos.map((x) => x * 2) as V3)));
  return { normal, at: at as [number, number], corners: at.map((i) => st[i].pos.map((x) => x * 2) as V3) };
});
const SPOTS = IVY_FACES.flatMap(({ normal, corners }) => [{ normal, corner: corners[0] as V3 | null }, { normal, corner: corners[1] as V3 | null }, { normal, corner: null }]);
const PERM = Object.fromEntries(MOVES.map((m) => {
  const a = AXES[m], p = SPOTS.map((_, i) => i);
  SPOTS.forEach((s, i) => { if (dot(s.normal, a) < 0 || (s.corner && !same(s.corner, a))) return; const n = turn(a, s.normal); p[SPOTS.findIndex((x) => same(x.normal, n) && (s.corner ? !!x.corner && same(x.corner, a) : !x.corner))] = i; });
  return [m, p];
}));
/** Aplica "R L' D B"; null se houver outro giro. */
export function applyIvy(alg: string, start = IVY_SOLVED): string | null {
  let s = start;
  for (const t of alg.split(/\s+/).filter(Boolean)) { const m = /^([RLDB])(')?$/.exec(t); if (!m) return null; for (let k = m[2] ? 2 : 1; k; k--) { const prev = s; s = PERM[m[1]].map((i) => prev[i]).join(''); } }
  return s;
}
/** Distância de todo estado até o resolvido: são só 29160. */
let table: Map<string, number> | null = null;
export function ivyTable(): Map<string, number> {
  if (table) return table; const d = new Map([[IVY_SOLVED, 0]]); let edge = [IVY_SOLVED];
  for (let n = 1; edge.length; n++) { const next: string[] = []; for (const s of edge) for (const m of MOVES) for (const t of [m, m + "'"]) { const x = applyIvy(t, s)!; if (!d.has(x)) { d.set(x, n); next.push(x); } } edge = next; }
  return (table = d);
}
/** Scramble de estado sorteado: qualquer estado a 2 giros ou mais, com pelo menos 6 giros para não entregar os casos fáceis. `rnd(n)`: inteiro de 0 a n − 1. */
export function ivyScramble(rnd: (n: number) => number): string {
  const d = ivyTable(), all = [...d.keys()]; let s: string; do s = all[rnd(all.length)]; while (d.get(s)! < 2);
  const go = (x: string, left: number, last: string): string[] | null => {
    if (d.get(x)! > left) return null; if (!left) return [];
    for (const m of MOVES) if (m !== last) for (const [t, inv] of [[m, m + "'"], [m + "'", m]]) { const r = go(applyIvy(t, x)!, left - 1, m); if (r) return [...r, inv]; } // o scramble é a solução ao contrário
    return null;
  };
  for (let n = Math.max(6, d.get(s)!); ; n++) { const r = go(s, n, ''); if (r) return r.join(' '); }
}
