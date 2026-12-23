import { LOCALE, tl } from '../lib/i18n';
import { useMemo } from 'react';
import type { Goal, Solve } from '../types';
import { INF, fmtAvg } from '../lib/format';
import { firstReach } from '../lib/insights';
import { aoSeries } from '../lib/stats';
import { avgLabel } from '../lib/averages';
import type { Metric } from '../lib/result';
export const goalLabel = (n: number) => (n === 0 ? 'Single' : avgLabel(n));
/** Progresso do melhor resultado da sessão até a meta. */
export function GoalNow({ goal, list, m }: { goal: Goal; list: Solve[]; m: Metric }) {
  const series = useMemo(() => (goal.n === 0 ? list.map(m.value) : aoSeries(list, goal.n, m.value, goal.n === 3)), [goal, list, m]);
  const best = series.reduce<number | null>((b, v) => (v == null || v === INF || (b != null && b <= v) ? b : v), null), hit = firstReach(series, goal.target);
  const show = goal.n === 0 ? m.single : m.avg, name = goalLabel(goal.n), diff = (v: number) => (m.kind === 'time' ? fmtAvg(v) : m.avg(v)), part = best == null ? 0 : Math.min(1, goal.target / best);
  return (<div className="goal-now">
    <div className="row between"><b>{name} {m.kind === 'fm' ? tl`até` : tl`abaixo de`} {show(goal.target)}</b><span className="k">{best == null ? tl`Ainda sem resultado` : tl`Melhor: ${show(best)}`}</span></div>
    <div className="meter" role="progressbar" aria-label={tl`Progresso da meta`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}><span style={{ width: `${part * 100}%` }} data-done={hit != null || undefined} /></div>
    <p className="k">{hit != null ? tl`Meta batida no solve ${hit + 1}, em ${new Date(list[hit].ts).toLocaleDateString(LOCALE)}.` : best == null ? tl`Faça solves para acompanhar.` : tl`Faltam ${diff(best - goal.target)}${m.kind === 'fm' ? tl` movimentos` : ''}.`}</p>
  </div>);
}
