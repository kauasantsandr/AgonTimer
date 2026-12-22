import type { TrainSet } from './scrambles';
/** Peças da camada de cima no 3x3 do cubing.js: arestas 0 a 3 e quinas 0 a 3 (as que o giro U move). */
const U = [0, 1, 2, 3];
const shuffle = (r: () => number) => { const a = U.slice(); for (let i = 3; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const parity = (p: number[]) => { let n = 0; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) n++; return n % 2; };
/** Orientações sorteadas de 4 peças com soma múltipla de `mod`, como no cubo real. */
const twist = (r: () => number, mod: number) => { const o = [0, 1, 2].map(() => Math.floor(r() * mod)); o.push((mod - (o.reduce((a, b) => a + b, 0) % mod)) % mod); return o; };
export interface LastLayer { ep: number[]; eo: number[]; cp: number[]; co: number[] }
/**
 * Sorteia um estado da última camada válido para o conjunto:
 * PLL: tudo orientado, permutação sorteada · OLL: orientação sorteada, sem estar toda orientada · ZBLL: arestas orientadas, quinas não · LL: qualquer um.
 * Nunca devolve o cubo resolvido. As permutações de arestas e quinas têm a mesma paridade, senão o estado não existe.
 */
export function randomLastLayer(set: TrainSet, r: () => number = Math.random): LastLayer {
  for (;;) {
    const ep = shuffle(r), cp = shuffle(r); if (parity(ep) !== parity(cp)) continue;
    const eo = set === 'pll' || set === 'zbll' ? [0, 0, 0, 0] : twist(r, 2), co = set === 'pll' ? [0, 0, 0, 0] : twist(r, 3);
    const oriented = eo.every((x) => !x) && co.every((x) => !x);
    if (set === 'oll' && oriented) continue;
    if (set === 'zbll' && co.every((x) => !x)) continue;
    if (oriented && ep.every((x, i) => x === i) && cp.every((x, i) => x === i)) continue;
    return { ep, eo, cp, co };
  }
}
/** Scramble que leva o cubo resolvido a um caso do conjunto: o inverso da solução do estado sorteado. */
export async function trainScramble(set: TrainSet): Promise<string> {
  const [{ experimentalSolve3x3x3IgnoringCenters }, { cube3x3x3 }, { KPattern }] = await Promise.all([import('cubing/search'), import('cubing/puzzles'), import('cubing/kpuzzle')]);
  const kp = await cube3x3x3.kpuzzle(), base = kp.defaultPattern().patternData, ll = randomLastLayer(set);
  const data = structuredClone(base);
  for (const i of U) { data.EDGES.pieces[i] = ll.ep[i]; data.EDGES.orientation[i] = ll.eo[i]; data.CORNERS.pieces[i] = ll.cp[i]; data.CORNERS.orientation[i] = ll.co[i]; }
  // O inverso de X2 sai como X2'; o Smart Cube e o resto do app esperam X2.
  return (await experimentalSolve3x3x3IgnoringCenters(new KPattern(kp, data))).invert().toString().replace(/2'/g, '2');
}
