import type { Solve } from '../types';
/** Duplicado = mesma origem+tempo+scramble, ou mesma origem+tempo nos últimos 10 s (evento repetido do dispositivo).
 *  Tempo digitado nunca é evento repetido: dois iguais seguidos são dois solves.
 *  Com scramble fixo (`repeat`), o scramble se repete de propósito: também vale só a janela de 10 s.
 *  Scramble vazio não identifica o solve: sem scramble vale só a janela de 10 s. */
export function isDuplicate(solves: Solve[], c: { t: number; scr: string; src?: string; repeat?: boolean }, now = Date.now()): boolean {
  const src = c.src ?? 'timer';
  if (src === 'manual') return false;
  return solves.some((s) => (s.src ?? 'timer') === src && s.t === c.t && ((!c.repeat && c.scr !== '' && s.scr === c.scr) || now - s.ts < 10000));
}
