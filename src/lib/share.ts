import type { Solve } from '../types';
import { metric, type Metric } from './result';
import { trimmed, type AvgDef } from './stats';
const TIME = metric('333');
/** Texto para colar em qualquer lugar: resultado e scramble; no FMC, também a solução. */
export const solveText = (s: Solve, m: Metric = TIME) => [s.scr ? `${m.solve(s)}   ${s.scr}` : m.solve(s), s.sol && `\nSolução: ${s.sol}`].filter(Boolean).join('\n');
/** Tempo, scramble e a reconstrução do Smart Cube. */
export const reconShareText = (s: Solve, recon: string) => `${solveText(s)}\n\n${recon}`;
/** Média no estilo do csTimer: valor e cada solve com o scramble; os descartados ficam entre parênteses. */
export function averageText(win: Solve[], value: number, m: Metric = TIME, def: AvgDef = { n: win.length, label: `Ao${win.length}` }): string {
  const out = trimmed(win, m.value, def.mean);
  return [`${def.label}: ${m.avg(value)}`, '', ...win.map((s, i) => `${i + 1}. ${out.has(i) ? `(${m.solve(s)})` : m.solve(s)}${s.scr ? '   ' + s.scr : ''}`)].join('\n');
}
