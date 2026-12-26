import { tl } from './i18n';
import type { Solve } from '../types';
import type { TimedMove } from '../cube/training';
import { SOLVED, applyAlg } from '../cube/facelets';
import { analyze, etpsOf, mergeTimed, perSecond, startState, type Analysis, type StageKey } from '../cube/cfop';
import { decodeMoves } from './moves';
/** Números do Smart Cube ao longo da sessão: fases do CFOP, casos mais lentos e pausas. Funções puras sobre os giros gravados. */
/** Estado antes do 1º giro. Solves antigos não o guardam: resolvido sem penalidade = giros desfeitos a partir do cubo resolvido. */
export const startOf = (s: Solve, moves: TimedMove[]) => s.f0 ?? (s.pen === 0 ? startState(SOLVED, moves) : applyAlg(SOLVED, s.scr) ?? SOLVED);
export interface SmartSolve { solve: Solve; moves: TimedMove[]; a: Analysis }
/** Os giros não mudam depois de gravados, mas uma edição cria outro objeto: a análise fica guardada pelos dados de que depende. */
const cache = new Map<string, SmartSolve | null>();
export function smartSolve(s: Solve): SmartSolve | null {
  if (!s.mv) return null; const key = `${s.id}|${s.mv.length}|${s.pen}`; let x = cache.get(key);
  if (x === undefined) { const moves = decodeMoves(s.mv), a = moves.length ? analyze(startOf(s, moves), moves) : null; x = a && { solve: s, moves, a }; if (cache.size > 3000) cache.clear(); cache.set(key, x); }
  return x && x.solve !== s ? { ...x, solve: s } : x;
}
/** As últimas solves com Smart Cube que terminaram com o cubo resolvido. */
export function smartSolves(list: Solve[], max = 300): SmartSolve[] {
  const out: SmartSolve[] = []; for (let i = list.length - 1; i >= 0 && out.length < max; i--) { const x = smartSolve(list[i]); if (x?.a.complete) out.push(x); } return out.reverse();
}
export type Group = 'cross' | 'f2l' | 'oll' | 'pll';
export const GROUPS: Group[] = ['cross', 'f2l', 'oll', 'pll'], GROUP_LABEL: Record<Group, string> = { cross: tl`Cruz`, f2l: 'F2L', oll: 'OLL', pll: 'PLL' };
export const groupOf = (k: StageKey): Group => (k === 'cross' || k === 'oll' || k === 'pll' ? k : 'f2l');
export interface GroupStat { group: Group; ms: number; recog: number; exec: number; moves: number; tps: number | null; etps: number | null; /** parte do total, de 0 a 1 */ share: number }
/** Média de cada fase. Fases puladas entram com zero: fazem parte da média de tempo. */
export function groupStats(xs: SmartSolve[]): GroupStat[] {
  if (!xs.length) return [];
  const sum = GROUPS.map((group) => { const st = xs.flatMap((x) => x.a.stages.filter((s) => groupOf(s.key) === group)), add = (f: (s: (typeof st)[number]) => number) => st.reduce((n, s) => n + f(s), 0); return { group, ms: add((s) => s.to - s.from), recog: add((s) => s.recog ?? 0), exec: add((s) => s.exec), moves: add((s) => s.moves.length) }; });
  const total = sum.reduce((n, s) => n + s.ms, 0) || 1, k = xs.length;
  return sum.map((s) => ({ group: s.group, ms: s.ms / k, recog: s.recog / k, exec: s.exec / k, moves: s.moves / k, tps: perSecond(s.moves, s.ms), etps: etpsOf(s.moves, s.exec), share: s.ms / total }));
}
export interface CaseStat { id: string; name: string; set: 'oll' | 'pll'; n: number; ms: number; recog: number; exec: number }
/** Casos de OLL e PLL que apareceram, do mais lento para o mais rápido. */
export function caseStats(xs: SmartSolve[], set: 'oll' | 'pll'): CaseStat[] {
  const m = new Map<string, CaseStat>();
  for (const x of xs) { const s = x.a.stages.find((y) => y.key === set); if (!s?.case || s.case === 'skip') continue; const c = m.get(s.case) ?? { id: `${set}:${s.case}`, name: s.case, set, n: 0, ms: 0, recog: 0, exec: 0 }; c.n++; c.ms += s.to - s.from; c.recog += s.recog ?? 0; c.exec += s.exec; m.set(s.case, c); }
  return [...m.values()].map((c) => ({ ...c, ms: c.ms / c.n, recog: c.recog / c.n, exec: c.exec / c.n })).sort((a, b) => b.ms - a.ms);
}
export interface Pause { /** índice do giro que encerrou a pausa */ i: number; from: number; ms: number; stage: StageKey }
/** Paradas de ao menos `min` ms entre dois giros: onde a pessoa parou para olhar o cubo. */
export function pauses(moves: TimedMove[], a: Analysis, min = 400): Pause[] {
  const out: Pause[] = [];
  for (let i = 1; i < moves.length; i++) { const ms = moves[i].t - moves[i - 1].t; if (ms < min) continue; const s = a.stages.find((x) => moves[i].t <= x.to) ?? a.stages.at(-1); if (s) out.push({ i, from: moves[i - 1].t, ms, stage: s.key }); }
  return out;
}
export const pausedMs = (xs: Pause[]) => xs.reduce((n, p) => n + p.ms, 0);
/** Giros por segundo (R2 = 1) ao longo da solve, em janelas centradas de `win` ms. */
export function tpsSeries(moves: TimedMove[], points = 60, win = 1200): { t: number; tps: number }[] {
  const end = moves.at(-1)?.t ?? 0, turns = mergeTimed(moves); if (end <= 0) return [];
  return Array.from({ length: points }, (_, k) => { const t = (k * end) / (points - 1), a = Math.max(0, t - win / 2), b = Math.min(end, t + win / 2); return { t, tps: turns.filter((m) => m.t >= a && m.t <= b).length / (Math.max(200, b - a) / 1000) }; });
}
