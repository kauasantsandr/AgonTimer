import type { Solve } from '../types';
import { fmt } from './format';
/** Limite de fases de uma tentativa (Settings.phases). 1 = sem fases. */
export const MAX_PHASES = 10;
export const cleanPhases = (x: unknown): number => (typeof x === 'number' && Number.isInteger(x) && x >= 1 && x <= MAX_PHASES ? x : 1);
export interface PhaseRow { /** quanto a fase durou; null: o tempo total foi corrigido para menos que a última marca */ ms: number | null; /** tempo desde o início até o fim da fase */ at: number }
/**
 * Fases de um solve. `ph` guarda só as marcas do meio, acumuladas desde o início; a última fase vai da última marca até o tempo total,
 * então corrigir o tempo mexe só nela, e a soma continua igual ao total. O +2 vale para a solve, não para uma fase.
 */
export const phaseRows = ({ t, ph }: Pick<Solve, 't' | 'ph'>): PhaseRow[] => (!ph?.length ? [] : [...ph, t].map((at, i, all) => ({ at, ms: at - (all[i - 1] ?? 0) >= 0 ? at - (all[i - 1] ?? 0) : null })));

/** Duração de cada fase, em texto: "3.21 · 4.10 · 5.03". Vazio sem fases. */
export const phaseText = (s: Pick<Solve, 't' | 'ph'>, sep = ' · '): string => phaseRows(s).map((r) => (r.ms == null ? '–' : fmt(r.ms))).join(sep);
