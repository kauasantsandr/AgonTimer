import { SOLVED, STICKERS, applyMove } from './facelets';
import { HOLD, renamer } from './cfop';
/**
 * Cruz ótima: a menor sequência de giros de face (R2 conta 1) que monta a cruz de uma cor. Busca exata, a partir de uma
 * tabela com a distância de todas as posições das 4 arestas. A tabela de cada cor é criada no primeiro uso.
 */
const FACES = 'URFDLB', MOVES = [...FACES].flatMap((f) => [f, f + '2', f + "'"]);
/** Facelets de aresta (24), e o outro facelet da mesma aresta. */
const EDGE = STICKERS.flatMap((s, i) => (s.pos.filter((x) => x === 0).length === 1 ? [i] : []));
const AT = new Map(EDGE.map((i, k) => [i, k]));
const MATE = EDGE.map((i) => EDGE.find((j) => j !== i && STICKERS[j].pos.join() === STICKERS[i].pos.join())!);
/** Para onde cada facelet de aresta vai em cada giro. */
const GO: Uint8Array[] = (() => {
  const ids = STICKERS.map((_, i) => String.fromCharCode(200 + i)).join('');
  return MOVES.map((m) => { const t = applyMove(ids, m)!; const out = new Uint8Array(24); EDGE.forEach((i, k) => { out[k] = AT.get(t.indexOf(ids[i]))!; }); return out; });
})();
const code = (p: number[]) => p[0] + 24 * (p[1] + 24 * (p[2] + 24 * p[3]));
/** Onde estão os 4 adesivos da cor da cruz, pela cor vizinha. */
function places(state: string, f: number): number[] {
  const color = FACES[f], sides = [...FACES].filter((_, i) => i !== f && i !== (f + 3) % 6);
  return sides.map((g) => EDGE.findIndex((i, k) => state[i] === color && state[MATE[k]] === g));
}
const TABLES = new Map<number, Uint8Array>();
function table(f: number): Uint8Array {
  let d = TABLES.get(f); if (d) return d;
  d = new Uint8Array(24 ** 4).fill(255); const s0 = code(places(SOLVED, f)); d[s0] = 0;
  for (let list = [s0], depth = 1; list.length; depth++) {
    const next: number[] = [];
    for (const s of list) { const a = s % 24, b = ((s / 24) | 0) % 24, c = ((s / 576) | 0) % 24, e = (s / 13824) | 0; for (const g of GO) { const t = g[a] + 24 * (g[b] + 24 * (g[c] + 24 * g[e])); if (d[t] === 255) { d[t] = depth; next.push(t); } } }
    list = next;
  }
  TABLES.set(f, d); return d;
}
export interface CrossBest { /** cor da cruz */ color: string; length: number; /** rotação para a cruz ficar embaixo */ hold: string; /** giros vistos depois dessa rotação */ moves: string[]; /** os mesmos giros, sem girar o cubo */ raw: string[] }
/** Uma cruz ótima de cada cor pedida (padrão: todas), a mais curta primeiro. */
export function bestCross(state: string, colors = FACES): CrossBest[] {
  return [...colors].map((color) => {
    const f = FACES.indexOf(color), d = table(f); let p = places(state, f); const raw: string[] = [];
    if (p.includes(-1)) return null; // estado que não é de um cubo
    const length = d[code(p)];
    while (d[code(p)] > 0) { const k = GO.findIndex((g) => d[code(p.map((x) => g[x]))] === d[code(p)] - 1); raw.push(MOVES[k]); p = p.map((x) => GO[k][x]); }
    return { color, length, hold: HOLD[f], raw, moves: raw.map(renamer(HOLD[f])) };
  }).filter((x): x is CrossBest => !!x).sort((a, b) => a.length - b.length);
}
