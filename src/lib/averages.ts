import type { AvgDef } from './stats';
import type { Metric } from './result';
/** Médias que a pessoa pode mostrar. O 3 é a média simples (Mo3); os outros descartam 5% de cada ponta. */
export const AVG_CHOICES = [3, 5, 12, 25, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
export const AVG_DEFAULT = [5, 12, 50, 100], AVG_MIN = 3, AVG_MAX = 10000;
export const avgLabel = (n: number) => (n === 3 ? 'Mo3' : `Ao${n}`);
export const cleanAvgs = (xs: unknown): number[] => [...new Set((Array.isArray(xs) ? xs : AVG_DEFAULT).filter((n): n is number => Number.isInteger(n) && n >= AVG_MIN && n <= AVG_MAX))].sort((a, b) => a - b);
/** Médias da tabela: as escolhidas, nas modalidades por tempo; o FMC e o Multi-Blind têm as próprias. */
export const avgDefs = (m: Metric, avgs: number[] | undefined): AvgDef[] => (m.kind !== 'time' ? m.defs : cleanAvgs(avgs).map((n) => ({ n, label: avgLabel(n), ...(n === 3 ? { mean: true } : {}) })));
