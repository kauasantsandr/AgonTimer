import { ivyScramble } from '../cube/ivy';
/** Modalidades que o cubing.js não embaralha, e o 6x6, que ele embaralha com giros do 7x7. Os cubos grandes e o Gigaminx usam giros sorteados, como o 5x5 ao 7x7 e o Megaminx da WCA; o Ivy, estado sorteado. */
export type OwnScramble = 'big' | 'giga' | 'ivy';
/** Inteiro uniforme de 0 a n − 1. */
const rnd = (n: number) => { const x = new Uint32Array(1), top = 2 ** 32 - (2 ** 32 % n); do crypto.getRandomValues(x); while (x[0] >= top); return x[0] % n; };
const PAIRS = ['UD', 'RL', 'FB'];
/** 20 giros a mais por tamanho, como na WCA (60 no 5x5, 80 no 6x6, 100 no 7x7). Nunca repete uma camada antes de mudar de eixo. */
export function bigScramble(n: number): string {
  const out: string[] = [], half = Math.floor(n / 2); let axis = -1, used = new Set<string>();
  while (out.length < 20 * (n - 2)) {
    const a = rnd(3), side = rnd(2), depth = 1 + rnd(half);
    if (side && depth * 2 === n) continue; // metade do cubo pelos dois lados é o mesmo giro, a menos de uma rotação
    if (a !== axis) { axis = a; used = new Set(); }
    const m = `${depth > 2 ? depth : ''}${PAIRS[a][side]}${depth > 1 ? 'w' : ''}`; if (used.has(m)) continue;
    used.add(m); out.push(m + ['', "'", '2'][rnd(3)]);
  }
  return out.join(' ');
}
/** Como o do Megaminx, com R/D (uma camada parada) e r/d (duas paradas). */
export const gigaScramble = () => Array.from({ length: 10 }, () => { const l = Array.from({ length: 10 }, (_, i) => (i % 2 ? 'Dd' : 'Rr')[rnd(2)] + ['++', '--'][rnd(2)]); return [...l, rnd(2) ? 'U' : "U'"].join(' '); }).join('\n');
export const ownScramble = (kind: OwnScramble, size = 0) => (kind === 'big' ? bigScramble(size) : kind === 'giga' ? gigaScramble() : ivyScramble(rnd));
/** Notação acima → a do cubing.js, que não conhece R++ no Gigaminx. Girar tudo menos o lado L é girar o quebra-cabeça e desfazer L. */
const GIGA: Record<string, [string, number]> = { R: ['L', 1], r: ['L', 2], D: ['U', 1], d: ['U', 2] };
export const gigaAlg = (scramble: string) => scramble.split(/\s+/).filter(Boolean).map((t) => { const m = /^([RrDd])(\+\+|--)$/.exec(t); if (!m) return t; const [f, layers] = GIGA[m[1]], on = m[2] === '++'; return [`${f}v2${on ? "'" : ''}`, `${f}2${on ? '' : "'"}`, layers > 1 && `2${f}2${on ? '' : "'"}`].filter(Boolean).join(' '); }).join(' ');
