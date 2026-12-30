/** Estado padronizado do cubo: 54 facelets (notação Kociemba, ordem U R F D L B). Independente de modelo/Bluetooth. */
export const SOLVED = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';
export type V3 = [number, number, number];
export interface Sticker { pos: V3; normal: V3 }
const FACES = 'URFDLB';
const NORMAL: Record<string, V3> = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] };
/** Posição 3D e normal de cada facelet, seguindo o layout Kociemba. */
export const STICKERS: Sticker[] = (() => {
  const out: Sticker[] = [];
  for (const f of FACES) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const pos: V3 = f === 'U' ? [c - 1, 1, r - 1] : f === 'R' ? [1, 1 - r, 1 - c] : f === 'F' ? [c - 1, 1 - r, 1]
      : f === 'D' ? [c - 1, -1, 1 - r] : f === 'L' ? [-1, 1 - r, c - 1] : [1 - c, 1 - r, -1];
    out.push({ pos, normal: NORMAL[f] });
  }
  return out;
})();
const key = (p: V3, n: V3) => p.join(',') + '|' + n.join(',');
const INDEX = new Map(STICKERS.map((s, i) => [key(s.pos, s.normal), i]));
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Rotação de 90° no sentido horário visto de fora da face com eixo a: v' = a(a·v) − a×v */
const rot = (a: V3, v: V3): V3 => { const c = cross(a, v), d = dot(a, v); return [a[0] * d - c[0] + 0, a[1] * d - c[1] + 0, a[2] * d - c[2] + 0].map((x) => x + 0) as V3; };
/** PERM[f][j] = índice de origem do facelet que passa a ocupar j após o movimento horário da face f. */
const PERM: Record<string, number[]> = {};
for (const f of 'URFDLB') {
  const a = NORMAL[f], p = Array.from({ length: 54 }, (_, i) => i);
  STICKERS.forEach((s, i) => {
    if (dot(s.pos, a) !== 1) return;
    const j = INDEX.get(key(rot(a, s.pos), rot(a, s.normal)))!;
    p[j] = i;
  });
  PERM[f] = p;
}
/** Aplica um movimento ("R", "U'", "F2"). Retorna null se o token não for movimento de face 3x3. */
export function applyMove(state: string, move: string): string | null {
  const m = /^([URFDLB])(2|')?$/.exec(move);
  if (!m) return null;
  const times = m[2] === '2' ? 2 : m[2] === "'" ? 3 : 1;
  let s = state.split('');
  for (let t = 0; t < times; t++) { const n = PERM[m[1]].map((src) => s[src]); s = n; }
  return s.join('');
}
/** Aplica uma sequência. Retorna null se algum token não for suportado (ex.: movimentos largos). */
export function applyAlg(state: string, alg: string): string | null {
  let s: string | null = state;
  for (const t of alg.split(/\s+/).filter(Boolean)) { s = applyMove(s!, t); if (!s) return null; }
  return s;
}
/** Para cada posição, o adesivo do cubo resolvido que está nela. null: alguma peça não existe ou se repete. */
function stickerIds(f: string): number[] | null {
  const at = new Map<string, number[]>(); STICKERS.forEach((s, i) => { const k = s.pos.join(); at.set(k, [...(at.get(k) ?? []), i]); });
  const slots = [...at.values()], colors = (s: string, slot: number[]) => slot.map((i) => s[i]).sort().join(''), home = new Map(slots.map((x) => [colors(SOLVED, x), x])), ids = Array<number>(54);
  for (const x of slots) { const h = home.get(colors(f, x)); if (!h) return null; for (const i of x) ids[i] = h.find((j) => SOLVED[j] === f[i])!; }
  return new Set(ids).size === 54 ? ids : null;
}
/** O estado `f` visto por quem considera `zero` o cubo resolvido: os mesmos giros, a partir de outro começo. */
export function rebase(f: string, zero: string): string | null {
  const a = stickerIds(f), z = stickerIds(zero); return a && z && a.map((id) => SOLVED[z.indexOf(id)]).join('');
}
export const isSolved = (f: string) => [0, 9, 18, 27, 36, 45].every((o) => f.slice(o, o + 9) === f[o + 4].repeat(9));

const TURNS = [...FACES].flatMap((f) => [f, f + "'", f + '2']);
/** O giro de face que leva `from` a `to`, ou null (nenhum giro único, ou estados iguais). Usado pelo 3D para animar. */
export function moveBetween(from: string, to: string): string | null {
  if (from === to || from.length !== 54 || to.length !== 54) return null;
  return TURNS.find((m) => applyMove(from, m) === to) ?? null;
}
/** Eixo (normal da face, para fora) e ângulo do giro: horário visto de fora é −90° em torno da normal, como em PERM. */
export function turnOf(move: string): { axis: V3; angle: number } | null {
  const m = /^([URFDLB])(2|')?$/.exec(move); if (!m) return null;
  return { axis: NORMAL[m[1]], angle: (m[2] === '2' ? -2 : m[2] === "'" ? 1 : -1) * (Math.PI / 2) };
}
