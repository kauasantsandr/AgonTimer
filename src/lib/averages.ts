import type { AvgDef } from './stats';
import type { Metric } from './result';
/** Médias que a pessoa pode mostrar. O 3 é a média simples (Mo3); os outros descartam 5% de cada ponta. */
export const AVG_CHOICES = [3, 5, 12, 25, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
export const AVG_DEFAULT = [5, 12, 50, 100], AVG_MIN = 3, AVG_MAX = 10000;
export const avgLabel = (n: number) => (n === 3 ? 'Mo3' : `Ao${n}`);
export const cleanAvgs = (xs: unknown): number[] => [...new Set((Array.isArray(xs) ? xs : AVG_DEFAULT).filter((n): n is number => Number.isInteger(n) && n >= AVG_MIN && n <= AVG_MAX))].sort((a, b) => a - b);
/** Médias da tabela: as escolhidas, nas modalidades por tempo; o FMC e o Multi-Blind têm as próprias. */
export const avgDefs = (m: Metric, avgs: number[] | undefined): AvgDef[] => { if (m.kind !== 'time') return m.defs; const xs = cleanAvgs(avgs); return xs.length && mo3Main(m) && !xs.includes(3) ? [3, ...xs].map(avgDef) : xs.map(avgDef); };
export const avgDef = (n: number): AvgDef => ({ n, label: avgLabel(n), ...(n === 3 ? { mean: true } : {}) });
/** 6x6 e 7x7: a média principal é a Mo3, como na WCA. Ela entra na frente mesmo que a pessoa não a tenha escolhido. */
const mo3Main = (m: Metric) => m.kind === 'time' && !!m.defs[0]?.mean;
export const HIST_DEFAULT: [number, number] = [5, 12];
/** As duas médias do histórico (`Settings.histAvgs`), na ordem escolhida. */
export const cleanHist = (x: unknown): [number, number] => (Array.isArray(x) && x.length === 2 && x[0] !== x[1] && cleanAvgs(x).length === 2 ? [x[0], x[1]] : HIST_DEFAULT);
/** Colunas de média do histórico. No 6x6 e no 7x7, a Mo3 toma o lugar da primeira se não estiver entre elas; o FMC usa as próprias, e o Multi-Blind não tem média. */
export function histDefs(m: Metric, pair: unknown): AvgDef[] {
  if (m.kind !== 'time') return m.defs.slice(0, 2);
  const xs = cleanHist(pair); return (mo3Main(m) && !xs.includes(3) ? [3, xs[0]] : xs).map(avgDef);
}
