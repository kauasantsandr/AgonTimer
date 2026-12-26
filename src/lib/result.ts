import { tl } from './i18n';
import type { Solve } from '../types';
import { INF, fmt, fmtAvg, fmtSolve, val } from './format';
import { AVG_DEFS, type AvgDef, type Value } from './stats';
/** Como a modalidade dá o resultado: tempo, número de movimentos (Fewest Moves) ou pontos (Multi-Blind). */
export type Kind = 'time' | 'fm' | 'mbf';
export const kindOf = (event: string): Kind => (event === '333fm' ? 'fm' : event === '333mbf' ? 'mbf' : 'time');

/** Fewest Moves: a solução escrita tem no máximo 80 movimentos (WCA). */
export const FM_MAX = 80;
/** Multi-Blind: pontos = resolvidos − não resolvidos. */
export const mbfPoints = (ok: number, tried: number) => ok - (tried - ok);
/** DNF com pontos negativos ou menos de 2 cubos resolvidos (regra da WCA, 9f12c). */
export const mbfDnf = (ok: number, tried: number) => ok < 2 || mbfPoints(ok, tried) < 0;
/** Multi-Blind sem limite da WCA (há quem tente mais de 100 cubos): até 999 cubos e 27 h. */
export const MBF_MAX = 999;
/**
 * Valor do Multi-Blind para ordenar (menor é melhor), no espírito da codificação da WCA:
 * mais pontos, depois menos tempo, depois menos cubos não resolvidos. Cabe com folga num inteiro exato do JS. Dá para desfazer: veja mbfDecode.
 */
export function mbfValue(s: Pick<Solve, 't' | 'pen' | 'mb'>): number {
  if (s.pen === 'DNF' || !s.mb || mbfDnf(...s.mb)) return INF;
  const [ok, tried] = s.mb, miss = Math.min(MBF_MAX, tried - ok);
  return (1000 - mbfPoints(ok, tried)) * 1e11 + Math.min(Math.round(s.t), 99_999_999) * 1000 + miss;
}
export function mbfDecode(v: number): { ok: number; tried: number; t: number } {
  const p = 1000 - Math.floor(v / 1e11), rest = v % 1e11, miss = rest % 1000;
  return { ok: p + miss, tried: p + 2 * miss, t: Math.floor(rest / 1000) };
}
const mbfText = (ok: number, tried: number, t: number) => `${ok}/${tried} ${fmt(t)}`;

/** Tudo o que muda de uma modalidade para outra ao mostrar e comparar resultados. */
export interface Metric {
  kind: Kind;
  /** valor para estatísticas: menor é melhor, DNF = Infinity */ value: Value;
  /** resultado de um solve, como aparece na lista */ solve(s: Solve): string;
  /** um valor isolado (melhor, pior, último) */ single(v: number | null): string;
  /** uma média */ avg(v: number | null): string;
  /** médias da tabela, a principal primeiro: FMC, 6x6 e 7x7 têm Mo3 (a média oficial), Multi-Blind não tem média */ defs: AvgDef[];
  /** número para o gráfico, ou null (DNF) */ chart(s: Solve): number | null;
  unit: string;
}
const TIME: Metric = { kind: 'time', value: val, solve: fmtSolve, single: fmt, avg: fmtAvg, defs: AVG_DEFS, chart: (s) => { const v = val(s); return v === INF ? null : v / 1000; }, unit: 's' };
/** 6x6 e 7x7: a média oficial é a Mo3; as outras continuam na tabela. */
const BIG: Metric = { ...TIME, defs: [{ n: 3, label: 'Mo3', mean: true }, ...AVG_DEFS] };
const fmNum = (v: number | null) => (v == null ? '–' : v === INF ? 'DNF' : Number.isInteger(v) ? String(v) : v.toFixed(2));
const fmValue: Value = (s) => (s.pen === 'DNF' || s.fm == null ? INF : s.fm);
const FM: Metric = {
  kind: 'fm', value: fmValue, solve: (s) => (s.pen === 'DNF' ? 'DNF' : s.fm == null ? '–' : String(s.fm)), single: fmNum, avg: fmNum,
  defs: [{ n: 3, label: 'Mo3', mean: true }, ...AVG_DEFS.slice(0, 2)], chart: (s) => { const v = fmValue(s); return v === INF ? null : v; }, unit: tl`mov.`,
};
const MBF: Metric = {
  kind: 'mbf', value: mbfValue, solve: (s) => (mbfValue(s) === INF ? 'DNF' : mbfText(s.mb![0], s.mb![1], s.t)),
  single: (v) => { if (v == null) return '–'; if (v === INF) return 'DNF'; const d = mbfDecode(v); return mbfText(d.ok, d.tried, d.t); },
  avg: () => '–', defs: [], chart: (s) => (mbfValue(s) === INF ? null : mbfPoints(...s.mb!)), unit: 'pts',
};
export const metric = (event: string): Metric => (event === '666' || event === '777' ? BIG : { time: TIME, fm: FM, mbf: MBF }[kindOf(event)]);
