import type { Solve } from '../types';
import { fmtAvg, fmtSolve } from './format';
import { trimmed } from './stats';
/** Texto para colar em qualquer lugar: tempo e scramble. */
export const solveText = (s: Solve) => (s.scr ? `${fmtSolve(s)}   ${s.scr}` : fmtSolve(s));
/** Tempo, scramble e a reconstrução do Smart Cube. */
export const reconShareText = (s: Solve, recon: string) => `${solveText(s)}\n\n${recon}`;
/** Média no estilo do csTimer: valor e cada solve com o scramble; os descartados ficam entre parênteses. */
export function averageText(win: Solve[], value: number): string {
  const out = trimmed(win);
  return [`Ao${win.length}: ${fmtAvg(value)}`, '', ...win.map((s, i) => `${i + 1}. ${out.has(i) ? `(${fmtSolve(s)})` : fmtSolve(s)}${s.scr ? '   ' + s.scr : ''}`)].join('\n');
}
