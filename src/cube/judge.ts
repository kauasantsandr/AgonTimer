import { applyMove, isSolved } from './facelets';
/** Estado final do cubo: resolvido, a uma rotação de face (90° ou 180°) de resolvido, mais longe, ou impossível. */
export type FinalState = 'solved' | 'one' | 'far' | 'invalid';
const ONE_TURN = [...'URFDLB'].flatMap((f) => [f, f + "'", f + '2']);
const CENTERS = [4, 13, 22, 31, 40, 49];
/** 54 facelets, nove de cada cor, com os centros no lugar (o modelo não tem rotações do cubo inteiro). */
export function validFacelets(f: string): boolean {
  if (f.length !== 54 || CENTERS.some((i, k) => f[i] !== 'URFDLB'[k])) return false;
  const n: Record<string, number> = {}; for (const x of f) n[x] = (n[x] ?? 0) + 1;
  return [...'URFDLB'].every((x) => n[x] === 9);
}
/** Meia volta (180°) também conta como uma rotação: +2, decisão do usuário. */
export function finalState(f: string): FinalState {
  if (!validFacelets(f)) return 'invalid';
  if (isSolved(f)) return 'solved';
  return ONE_TURN.some((m) => isSolved(applyMove(f, m)!)) ? 'one' : 'far';
}
