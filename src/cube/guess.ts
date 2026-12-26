import type { TimedMove } from './training';
import { FACES, type Analysis } from './cfop';
import { ROTS, SEEN, rotation } from './rots';
/**
 * Previsão experimental de rotação, para cubos sem giroscópio. O cubo informa a cor da face girada, não como ele estava na mão; aqui se
 * procura a sequência de posições que torna os giros mais naturais (R e U são fáceis, B quase ninguém faz), pagando por cada rotação.
 * É o caminho de menor custo entre as 24 posições (Viterbi), e a confiança vem de quanto ele ganha dos outros (forward-backward).
 * É um palpite: serve só para mostrar, e não muda giros, tempos nem estatísticas.
 */
const EASE: Record<string, number> = { R: 0, U: 0, L: 0.35, D: 0.6, F: 0.7, B: 2.2 };
/** Custo de virar o cubo: y é comum no F2L; x e z, raros. */
const COST = (seq: string[]) => (!seq.length ? 0 : seq.length > 1 ? 4.5 : seq[0][0] === 'y' ? (seq[0] === 'y2' ? 1.9 : 1.4) : seq[0].endsWith('2') ? 3.5 : 3);
/** Sem tempo entre os giros, ninguém vira o cubo. */
const RUSH = (gap: number) => (gap < 120 ? 2.5 : gap < 250 ? 1 : 0);
/** Giro largo e giro de fatia: o cubo informa a face oposta (r chega como L) e o corpo vira junto. */
const WIDE: Record<string, string> = { L: 'x', "L'": "x'", R: "x'", "R'": 'x', B: 'z', "B'": "z'" };
const SLICE: Record<string, string> = { "L' R": "x'", "R L'": "x'", "L R'": 'x', "R' L": 'x' };
const SEQ = ROTS.map((_, a) => ROTS.map((_, b) => rotation(a, b))), MOVE = SEQ.map((x) => x.map(COST)), N = ROTS.length;
const BETA = 1.5;
/** Confiança mínima, de 0 a 1, na média dos giros depois da cruz. */
export const MIN_CONFIDENCE = 0.7;
export function guessOf(moves: TimedMove[], a: Analysis): { rots: number[]; confidence: number } | null {
  const n = moves.length, cross = a.stages[0]; if (!n || a.stages.length < 3) return null;
  const f = FACES.indexOf(a.cross), down = SEEN.map((s) => s[f] === 'D'), f2l = a.stages.filter((s) => s.key !== 'oll' && s.key !== 'pll').at(-1)!.to;
  const seen = (r: number, i: number) => SEEN[r][FACES.indexOf(moves[i].m[0])] + moves[i].m.slice(1);
  const emit = (r: number, i: number) => { const t = moves[i].t, m = seen(r, i); return EASE[m[0]] + (down[r] ? 0 : t <= cross.to ? 0.25 : t <= f2l ? 1.5 : 0.35); };
  /** Custo de passar da posição r (no giro i-1) para s (no giro i). */
  const step = (r: number, s: number, i: number) => {
    if (r === s) return 0; const gap = moves[i].t - moves[i - 1].t, seq = SEQ[r][s], c = MOVE[r][s] + RUSH(gap);
    if (seq.length !== 1 || moves[i - 1].t <= f2l) return c; // giros largos e de fatia: só na última camada, onde são comuns
    const m = seen(r, i - 1); if (i > 1 && SLICE[`${seen(r, i - 2)} ${m}`] === seq[0] && moves[i - 1].t - moves[i - 2].t < 120) return 0.2;
    return WIDE[m] === seq[0] ? Math.min(c, 0.9) : c;
  };
  const first = ROTS.map((_, r) => (down[r] ? 0 : 1.5) + emit(r, 0));
  // Uma passada guarda o melhor caminho e as somas para a confiança; a volta refaz o caminho.
  const best = [first], from: number[][] = [], fwd = [first.map((c) => -BETA * c)], trans: number[][][] = [];
  const lse = (xs: number[]) => { const m = Math.max(...xs); return m + Math.log(xs.reduce((s, x) => s + Math.exp(x - m), 0)); };
  for (let i = 1; i < n; i++) {
    const T = ROTS.map((_, r) => ROTS.map((_, s) => step(r, s, i))), E = ROTS.map((_, s) => emit(s, i)), b: number[] = [], w: number[] = [], g: number[] = []; trans.push(T);
    for (let s = 0; s < N; s++) { let k = 0, v = Infinity; const xs: number[] = []; for (let r = 0; r < N; r++) { const c = best[i - 1][r] + T[r][s]; if (c < v - 1e-9) { v = c; k = r; } xs.push(fwd[i - 1][r] - BETA * T[r][s]); } b.push(v + E[s]); w.push(k); g.push(lse(xs) - BETA * E[s]); }
    best.push(b); from.push(w); fwd.push(g);
  }
  const rots = new Array<number>(n); rots[n - 1] = best[n - 1].indexOf(Math.min(...best[n - 1])); for (let i = n - 1; i > 0; i--) rots[i - 1] = from[i - 1][rots[i]];
  let back = ROTS.map(() => 0), sum = 0, count = 0; const all = lse(fwd[n - 1]);
  for (let i = n - 1; i >= 0; i--) {
    if (moves[i].t > cross.to) { sum += Math.exp(fwd[i][rots[i]] + back[rots[i]] - all); count++; }
    if (i) back = ROTS.map((_, r) => lse(ROTS.map((_, s) => back[s] - BETA * (trans[i - 1][r][s] + emit(s, i)))));
  }
  return { rots, confidence: count ? sum / count : 0 };
}
/** As posições previstas, ou null quando não há confiança suficiente. */
export function guessRots(moves: TimedMove[], a: Analysis): number[] | null { const g = guessOf(moves, a); return g && g.confidence >= MIN_CONFIDENCE ? g.rots : null; }
