import { SOLVED, STICKERS, applyMove, isSolved, type V3 } from './facelets';
import type { TimedMove } from './training';
/**
 * Análise CFOP de um solve gravado: fases (cruz, pares do F2L, OLL, PLL), nome dos casos de OLL e PLL, tempo de
 * reconhecimento e de execução e TPS. Pura: parte do estado inicial e dos giros com horário.
 * Tudo é relativo aos centros (a cor de cada face é a do seu centro), então rotações do cubo inteiro não atrapalham.
 */
export const FACES = 'URFDLB';
const OPP: Record<number, number> = { 0: 3, 1: 4, 2: 5, 3: 0, 4: 1, 5: 2 };
const NORMAL: V3[] = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rot = (a: V3, v: V3): V3 => { const c = crs(a, v), d = dot(a, v); return [a[0] * d - c[0] + 0, a[1] * d - c[1] + 0, a[2] * d - c[2] + 0]; };
const key = (p: V3, n: V3) => p.join(',') + '|' + n.join(',');
const INDEX = new Map(STICKERS.map((s, i) => [key(s.pos, s.normal), i]));
const faceOf = (i: number) => Math.floor(i / 9);
const center = (f: number) => f * 9 + 4;

/** Giro de camadas: eixo (normal da face) e camadas pela coordenada nesse eixo (1 = a face, 0 = meio, -1 = oposta). */
const PERMS = new Map<string, number[]>();
function perm(face: number, layers: number[]): number[] {
  const id = face + ':' + layers.join(','); let p = PERMS.get(id); if (p) return p;
  const a = NORMAL[face]; p = Array.from({ length: 54 }, (_, i) => i);
  STICKERS.forEach((s, i) => { if (layers.includes(dot(s.pos, a))) p![INDEX.get(key(rot(a, s.pos), rot(a, s.normal)))!] = i; });
  PERMS.set(id, p); return p;
}
const AXIS: Record<string, [number, number[]]> = { M: [4, [0]], E: [3, [0]], S: [2, [0]], x: [1, [1, 0, -1]], y: [0, [1, 0, -1]], z: [2, [1, 0, -1]] };
/** Aplica um giro qualquer: faces, largos (r ou Rw), fatias (M E S) e rotações (x y z). null se o token não existir. */
export function turn(state: string, token: string): string | null {
  const m = /^([URFDLBurfdlbMESxyz])(w)?(2|')?$/.exec(token); if (!m) return null;
  let [face, layers] = AXIS[m[1]] ?? [FACES.indexOf(m[1].toUpperCase()), m[2] || m[1] !== m[1].toUpperCase() ? [1, 0] : [1]];
  if (face < 0) return null;
  const p = perm(face, layers), n = m[3] === '2' ? 2 : m[3] === "'" ? 3 : 1;
  let s = state; for (let k = 0; k < n; k++) { const prev = s; s = p.map((src) => prev[src]).join(''); }
  return s;
}
export function run(state: string, alg: string): string { let s = state; for (const t of alg.split(/\s+/).filter(Boolean)) s = turn(s, t) ?? s; return s; }
export const invert = (alg: string) => alg.split(/\s+/).filter(Boolean).reverse().map((t) => (t.endsWith("'") ? t.slice(0, -1) : t.endsWith('2') ? t : t + "'")).join(' ');

// Peças, deduzidas da geometria: cada cubinho é o conjunto de facelets na mesma posição.
const CUBIES: number[][] = (() => { const g = new Map<string, number[]>(); STICKERS.forEach((s, i) => { const k = s.pos.join(','); g.set(k, [...(g.get(k) ?? []), i]); }); return [...g.values()].filter((x) => x.length > 1); })();
const ok = (s: string, i: number) => s[i] === s[center(faceOf(i))];
const pieceOk = (s: string, q: number[]) => q.every((i) => ok(s, i));
const touches = (q: number[], f: number) => q.some((i) => faceOf(i) === f);
export const crossDone = (s: string, f: number) => CUBIES.every((q) => q.length !== 2 || !touches(q, f) || pieceOk(s, q));
export const f2lDone = (s: string, f: number) => CUBIES.every((q) => touches(q, OPP[f]) || pieceOk(s, q));
export const ollDone = (s: string, f: number) => f2lDone(s, f) && Array.from({ length: 9 }, (_, k) => OPP[f] * 9 + k).every((i) => ok(s, i));
export function pairsDone(s: string, f: number): number {
  return CUBIES.filter((q) => {
    if (q.length !== 3 || !touches(q, f) || !pieceOk(s, q)) return false;
    const other = q.map(faceOf).filter((x) => x !== f).sort().join();
    const e = CUBIES.find((p) => p.length === 2 && p.map(faceOf).sort().join() === other);
    return !!e && pieceOk(s, e);
  }).length;
}

/** Algoritmos de referência (cruz embaixo, de frente para F). Servem para reconhecer o caso, não para ensinar. */
export const OLL: [string, string][] = [
  ['1', "R U2 R2 F R F' U2 R' F R F'"], ['2', "F R U R' U' F' f R U R' U' f'"], ['3', "f R U R' U' f' U' F R U R' U' F'"], ['4', "f R U R' U' f' U F R U R' U' F'"],
  ['5', "r' U2 R U R' U r"], ['6', "r U2 R' U' R U' r'"], ['7', "r U R' U R U2 r'"], ['8', "l' U' L U' L' U2 l"],
  ['9', "R U R' U' R' F R2 U R' U' F'"], ['10', "R U R' U R' F R F' R U2 R'"], ['11', "r U R' U R' F R F' R U2 r'"], ['12', "M' R' U' R U' R' U2 R U' M"],
  ['13', "F U R U' R2 F' R U R U' R'"], ['14', "R' F R U R' F' R F U' F'"], ['15', "l' U' l L' U' L U l' U l"], ['16', "r U r' R U R' U' r U' r'"],
  ['17', "R U R' U R' F R F' U2 R' F R F'"], ['18', "r U R' U R U2 r2 U' R U' R' U2 r"], ['19', "M U R U R' U' M' R' F R F'"], ['20', "r U R' U' M2 U R U' R' U' M'"],
  ['21', "R U2 R' U' R U R' U' R U' R'"], ['22', "R U2 R2 U' R2 U' R2 U2 R"], ['23', "R2 D' R U2 R' D R U2 R"], ['24', "r U R' U' r' F R F'"],
  ['25', "F' r U R' U' r' F R"], ['26', "R U2 R' U' R U' R'"], ['27', "R U R' U R U2 R'"], ['28', "r U R' U' r' R U R U' R'"],
  ['29', "R U R' U' R U' R' F' U' F R U R'"], ['30', "F R' F R2 U' R' U' R U R' F2"], ['31', "R' U' F U R U' R' F' R"], ['32', "L U F' U' L' U L F L'"],
  ['33', "R U R' U' R' F R F'"], ['34', "R U R2 U' R' F R U R U' F'"], ['35', "R U2 R2 F R F' R U2 R'"], ['36', "L' U' L U' L' U L U L F' L' F"],
  ['37', "F R' F' R U R U' R'"], ['38', "R U R' U R U' R' U' R' F R F'"], ['39', "L F' L' U' L U F U' L'"], ['40', "R' F R U R' U' F' U R"],
  ['41', "R U R' U R U2 R' F R U R' U' F'"], ['42', "R' U' R U' R' U2 R F R U R' U' F'"], ['43', "F' U' L' U L F"], ['44', "F U R U' R' F'"],
  ['45', "F R U R' U' F'"], ['46', "R' U' R' F R F' U R"], ['47', "R' U' R' F R F' R' F R F' U R"], ['48', "F R U R' U' R U R' U' F'"],
  ['49', "r U' r2 U r2 U r2 U' r"], ['50', "r' U r2 U' r2 U' r2 U r'"], ['51', "F U R U' R' U R U' R' F'"], ['52', "R U R' U R U' B U' B' R'"],
  ['53', "l' U2 L U L' U' L U L' U l"], ['54', "r U2 R' U' R U R' U' R U' r'"], ['55', "R' F R U R U' R2 F' R2 U' R' U R U R'"], ['56', "r' U' r U' R' U R U' R' U R r' U r"],
  ['57', "R U R' U' M' U R U' r'"],
];
export const PLL: [string, string][] = [
  ['Aa', "x R' U R' D2 R U' R' D2 R2 x'"], ['Ab', "x R2 D2 R U R' D2 R U' R x'"], ['E', "x' R U' R' D R U R' D' R U R' D R U' R' D' x"],
  ['F', "R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R"], ['Ga', "R2 U R' U R' U' R U' R2 U' D R' U R D'"], ['Gb', "R' U' R U D' R2 U R' U R U' R U' R2 D"],
  ['Gc', "R2 U' R U' R U R' U R2 U D' R U' R' D"], ['Gd', "R U R' U' D R2 U' R U' R' U R' U R2 D'"], ['H', 'M2 U M2 U2 M2 U M2'],
  ['Ja', "x R2 F R F' R U2 r' U r U2 x'"], ['Jb', "R U R' F' R U R' U' R' F R2 U' R'"], ['Na', "R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'"],
  ['Nb', "R' U R U' R' F' U' F R U R' F R' F' R U' R"], ['Ra', "R U' R' U' R U R D R' U' R D' R' U2 R'"], ['Rb', "R2 F R U R U' R' F' R U2 R' U2 R"],
  ['T', "R U R' U' R' F R2 U' R' U' R U R' F'"], ['Ua', 'M2 U M U2 M\' U M2'], ['Ub', "M2 U' M U2 M' U' M2"],
  ['V', "R' U R' U' y R' F' R2 U' R' U R' F R F"], ['Y', "F R U' R' U' R U R' F' R U R' U' R' F R F'"], ['Z', "M' U M2 U M2 U M' U2 M2"],
];
const AUF = ['', 'U', 'U2', "U'"];
/** Rotação que leva a face da cruz para baixo. */
export const HOLD = ['z2', 'z', "x'", '', "z'", 'x'];
export const solvedAfterAuf = (s: string) => isSolved(s) || [0, 1, 2, 3, 4, 5].some((f) => ['', '2', "'"].some((x) => isSolved(turn(s, FACES[f] + x)!)));
/** Letra de cada adesivo pela face em que o centro da mesma cor está: o mesmo caso dá o mesmo texto em qualquer cor de cruz. */
const normal = (s: string) => { const to: Record<string, string> = {}; for (let f = 0; f < 6; f++) to[s[center(f)]] = FACES[f]; return [...s].map((c) => to[c]).join(''); };
/** Só onde está a cor de cima: basta para a OLL. */
const topOnly = (s: string) => normal(s).replace(/[^U]/g, '-');
/** O estado que o algoritmo resolve, com a cruz embaixo. */
const solvedBy = (alg: string) => { const t = run(SOLVED, alg); return run([0, 1, 2, 3, 4, 5].map((f) => t[center(f)].repeat(9)).join(''), invert(alg)); };
/** Tabelas de casos, montadas no primeiro uso: comparar textos é muito mais rápido do que aplicar todos os algoritmos a cada solve. */
let ollMap: Map<string, string> | null = null, pllMap: Map<string, string> | null = null;
const add = (m: Map<string, string>, k: string, name: string) => { if (!m.has(k)) m.set(k, name); };
/** Caso de OLL de um estado com o F2L pronto e a cruz embaixo. 'skip': já orientado; null: não reconhecido. */
export function ollCase(s: string): string | null {
  if (ollDone(s, 3)) return 'skip';
  if (!ollMap) { ollMap = new Map(); for (const [name, alg] of OLL) for (const u of AUF) add(ollMap, topOnly(run(solvedBy(alg), u)), name); }
  return ollMap.get(topOnly(s)) ?? null;
}
/** Caso de PLL de um estado com a última camada orientada e a cruz embaixo. */
export function pllCase(s: string): string | null {
  if (solvedAfterAuf(s)) return 'skip';
  if (!pllMap) { pllMap = new Map(); for (const [name, alg] of PLL) { const c = [0, 1, 2, 3, 4, 5].map((f) => run(SOLVED, alg)[center(f)].repeat(9)).join(''); for (const v of AUF) for (const u of AUF) add(pllMap, normal(run(run(run(c, v), invert(alg)), u)), name); } }
  return pllMap.get(normal(s)) ?? null;
}

export type StageKey = 'cross' | 'p1' | 'p2' | 'p3' | 'p4' | 'oll' | 'pll';
export const STAGE_LABEL: Record<StageKey, string> = { cross: 'Cruz', p1: 'F2L 1', p2: 'F2L 2', p3: 'F2L 3', p4: 'F2L 4', oll: 'OLL', pll: 'PLL' };
export interface Stage {
  key: StageKey; /** giros juntados (R R = R2), com os nomes vistos com a cruz embaixo */ moves: string[];
  /** ms desde o 1º giro: fim da fase anterior e fim desta */ from: number; to: number;
  /** parado antes do 1º giro da fase */ recog: number; exec: number; tps: number; case?: string | null;
}
export interface Analysis { cross: string; hold: string; stages: Stage[]; moves: number; /** a solve chegou ao fim (cubo resolvido) */ complete: boolean }
/** Junta giros seguidos da mesma face: R R → R2, R R' some. */
export function merge(ms: string[]): string[] {
  const out: { f: string; n: number }[] = [];
  for (const m of ms) {
    const f = m.replace(/[2']/g, ''), n = m.endsWith('2') ? 2 : m.endsWith("'") ? 3 : 1, last = out.at(-1);
    if (last && last.f === f) { last.n = (last.n + n) % 4; if (!last.n) out.pop(); } else out.push({ f, n });
  }
  return out.map((o) => o.f + ['', '', '2', "'"][o.n]);
}
/** Nomes dos giros vistos depois da rotação `hold`. */
export function renamer(hold: string): (m: string) => string {
  const t = run(SOLVED, hold), to: Record<string, string> = {};
  for (let f = 0; f < 6; f++) to[t[center(f)]] = FACES[f];
  return (m) => to[m[0]] + m.slice(1);
}
/** Analisa o solve. `start`: estado antes do 1º giro. null se algum giro não for de face. */
export function analyze(start: string, moves: TimedMove[]): Analysis | null {
  const states = [start];
  for (const m of moves) { const n = applyMove(states.at(-1)!, m.m); if (!n) return null; states.push(n); }
  const N = moves.length, first = (from: number, ok: (s: string) => boolean) => { for (let k = from; k <= N; k++) if (ok(states[k])) return k; return Infinity; };
  // A cor da cruz é a que termina o F2L primeiro (desempate: a cruz que fica pronta antes).
  let best = { f: 3, cross: Infinity, f2l: Infinity };
  for (let f = 0; f < 6; f++) {
    const c = first(0, (s) => crossDone(s, f)), l = c === Infinity ? Infinity : first(c, (s) => f2lDone(s, f));
    if (l < best.f2l || (l === best.f2l && c < best.cross)) best = { f, cross: c, f2l: l };
  }
  const f = best.f, ends: number[] = [best.cross];
  for (let p = 1; p <= 3; p++) ends.push(Math.min(first(ends.at(-1)!, (s) => crossDone(s, f) && pairsDone(s, f) >= p), best.f2l));
  ends.push(best.f2l);
  const oll = best.f2l === Infinity ? Infinity : first(best.f2l, (s) => ollDone(s, f));
  ends.push(oll, oll === Infinity ? Infinity : first(oll, isSolved));
  const hold = HOLD[f], name = renamer(hold), at = (k: number) => (k > 0 ? moves[k - 1].t : 0), keys: StageKey[] = ['cross', 'p1', 'p2', 'p3', 'p4', 'oll', 'pll'];
  const stages: Stage[] = []; let prev = 0;
  for (let i = 0; i < keys.length && ends[i] !== Infinity; i++) {
    const end = ends[i], ms = merge(moves.slice(prev, end).map((m) => name(m.m))), from = at(prev), to = at(end);
    const recog = end > prev && prev > 0 ? moves[prev].t - from : 0, dur = to - from;
    const st: Stage = { key: keys[i], moves: ms, from, to, recog, exec: dur - recog, tps: dur > 0 ? ms.length / (dur / 1000) : 0 };
    if (keys[i] === 'oll') st.case = ollCase(run(states[prev], hold));
    if (keys[i] === 'pll') st.case = pllCase(run(states[prev], hold));
    stages.push(st); prev = end;
  }
  return { cross: FACES[f], hold, stages, moves: stages.reduce((n, s) => n + s.moves.length, 0), complete: stages.length === 7 };
}
/** Estado antes do solve: desfaz os giros a partir do estado final. */
export const startState = (final: string, moves: TimedMove[]) => run(final, invert(moves.map((m) => m.m).join(' ')));
