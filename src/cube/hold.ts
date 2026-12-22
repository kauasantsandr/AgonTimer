import { FACES, HOLD, crossDone, pairsDone } from './cfop';
import type { Quat } from './gyro';
export interface Cross { face: string; /** o máximo de pares que ela já teve nesta solve */ pairs: number }
/**
 * Face onde a cruz está sendo montada, durante a solve; null enquanto não há cruz. A escolha fica presa: só muda se outra
 * face, com a cruz pronta, passar do máximo de pares da atual. Um algoritmo desmonta pares por alguns giros, e comparar
 * com os pares do momento viraria o cubo à toa.
 */
export function liveCross(state: string, prev: Cross | null): Cross | null {
  let best = prev && { ...prev, pairs: Math.max(prev.pairs, pairsDone(state, FACES.indexOf(prev.face))) };
  for (let f = 0; f < 6; f++) if (crossDone(state, f)) { const n = pairsDone(state, f); if (!best || n > best.pairs) best = { face: FACES[f], pairs: n }; }
  return best;
}
/** Rotação que leva a face da cruz para baixo: a mesma que a reconstrução usa (HOLD). */
export function holdQuat(face: string | null): Quat {
  const r = face ? HOLD[FACES.indexOf(face)] : ''; if (!r) return { x: 0, y: 0, z: 0, w: 1 };
  const a = (r.endsWith('2') ? -Math.PI : r.endsWith("'") ? Math.PI / 2 : -Math.PI / 2) / 2, s = Math.sin(a);
  return { x: r[0] === 'x' ? s : 0, y: 0, z: r[0] === 'z' ? s : 0, w: Math.cos(a) };
}
