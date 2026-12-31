/**
 * Scramble de 2x2 só com U, R e F, como nos da WCA: o cubing.js também usa L.
 * No 2x2 não há centros, então girar L é o mesmo que girar R e virar o cubo inteiro. Os giros seguintes são renomeados para essa
 * nova posição, e o estado final é o mesmo, visto de outro ângulo: o sorteio não muda.
 */
const TWIN: Record<string, string> = { L: 'R', D: 'U', B: 'F' };
/** Com o cubo inteiro virado no sentido de L, D ou B, qual face original está em cada posição. */
const FROM: Record<string, Record<string, string>> = { L: { U: 'B', B: 'D', D: 'F', F: 'U' }, D: { R: 'F', B: 'R', L: 'B', F: 'L' }, B: { L: 'U', D: 'L', R: 'D', U: 'R' } };
export function onlyURF(alg: string): string {
  const at: Record<string, string> = { U: 'U', R: 'R', F: 'F', D: 'D', L: 'L', B: 'B' }, out: [string, number][] = [];
  for (const t of alg.split(/\s+/).filter(Boolean)) {
    const m = /^([URFDLB])(2'?|')?$/.exec(t); if (!m) return alg; // giro que não é de face: fica como veio
    const n = !m[2] ? 1 : m[2] === "'" ? 3 : 2, f = at[m[1]], face = TWIN[f] ?? f;
    if (TWIN[f]) for (const k in at) for (let i = 0; i < n; i++) at[k] = FROM[f][at[k]] ?? at[k];
    const last = out.at(-1); if (last?.[0] === face) { last[1] = (last[1] + n) % 4; if (!last[1]) out.pop(); } else out.push([face, n]);
  }
  return out.map(([f, n]) => f + ['', '', '2', "'"][n]).join(' ');
}
