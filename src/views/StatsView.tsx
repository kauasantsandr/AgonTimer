import { LOCALE, tl } from '../lib/i18n';
import { goalKey, sameEvent } from '../lib/relay';
import { useMemo, useState } from 'react';
import { useApp } from '../store/AppStore';
import { summary, type Value } from '../lib/stats';
import type { Metric } from '../lib/result';
import { INF, fmt, fmtAvg, val } from '../lib/format';
import { busiestDay, byPeriod, dayTime, movingAverage, histogram, practiceDays, streaks, type Period } from '../lib/insights';
import { parseTime } from '../lib/parseTime';
import { SessionPicker } from '../panels/SessionPanel';
import { EvolutionChart } from '../components/Chart';
import { PeriodChart, HistogramChart, PracticeCalendar } from '../components/StatsCharts';
import { SmartCard } from '../components/SmartStats';
import { GoalNow, goalLabel } from '../components/GoalNow';
import { useMetric } from '../hooks/useMetric';
import { cleanAvgs } from '../lib/averages';
import type { Session } from '../types';
const RULE = { time: tl`As médias descartam 5% dos melhores e dos piores tempos (no mínimo um de cada).`, fm: tl`Resultados em movimentos. Mo3 é a média simples de 3, a oficial do FMC; as Ao descartam o melhor e o pior.`, mbf: tl`Resultado em pontos (resolvidos menos não resolvidos); empate vai para o menor tempo. O Multi-Blind não tem média.` };
/** Valor para os gráficos de período e distribuição, e como escrevê-lo. No Multi-Blind, os pontos (maior é melhor). */
function plotOf(m: Metric): { value: Value; fmt(v: number): string; bin(v: number): string } {
  if (m.kind === 'time') return { value: val, fmt: fmtAvg, bin: fmt };
  if (m.kind === 'fm') return { value: m.value, fmt: (v) => m.avg(v), bin: (v) => String(Math.round(v * 100) / 100) };
  return { value: (s) => m.chart(s) ?? INF, fmt: (v) => `${+v.toFixed(1)} pts`, bin: (v) => String(Math.round(v * 100) / 100) };
}
export function StatsView({ onTrain }: { /** abre o treino de um caso */ onTrain(id: string): void }) {
  const a = useApp(), { session } = a, m = useMetric(), list = session.solves;
  const s = useMemo(() => summary(list, m.value, m.defs), [list, m]), plot = plotOf(m);
  const [view, setView] = useState<'solve' | Period>('solve');
  const points = useMemo(() => (view === 'solve' ? [] : byPeriod(list, plot.value, view)), [list, view, plot.value]);
  const k = view === 'day' ? 7 : 4, moving = useMemo(() => movingAverage(points.map((p) => p.mean), k), [points, k]);
  const bins = useMemo(() => histogram(list.map(plot.value)), [list, plot.value]);
  const all = useMemo(() => a.sessions.flatMap((x) => x.solves), [a.sessions]), days = useMemo(() => practiceDays(all), [all]);
  const today = useMemo(() => Date.now(), []), st = useMemo(() => streaks(new Set(days.keys()), today), [days, today]), top = useMemo(() => busiestDay(days), [days]);
  const items: [string, string][] = [[tl`Último`, m.single(s.single)], [tl`Melhor`, m.single(s.best)], [tl`Pior`, m.single(s.worst)], ...(m.kind === 'mbf' ? [] : [[tl`Média`, m.avg(s.mean)] as [string, string]]), ...m.defs.flatMap((d): [string, string][] => [[d.label, m.avg(s.avg[d.n].now)], [tl`Melhor ${d.label}`, m.avg(s.avg[d.n].best)]])];
  return (<div className="stats-page"><div className="head"><div><h2>{tl`Estatísticas da sessão`}</h2><p className="sub">{tl`${s.count} solves, ${s.count - s.ok} DNF. ${RULE[m.kind]}`}</p></div><SessionPicker /></div>
    <div className="grid tiles">{items.map(([key, v]) => <div key={key}><div className="k">{key}</div><div className="v">{v}</div></div>)}</div>
    {m.kind !== 'mbf' && <GoalCard key={goalKey(session)} m={m} session={session} />}
    <section className="card"><div className="row between"><h3>{tl`Evolução`}</h3>
      <div className="seg" role="group" aria-label={tl`Agrupar`}>{([['solve', tl`Por solve`], ['day', tl`Por dia`], ['week', tl`Por semana`]] as const).map(([id, l]) => <button key={id} className={view === id ? 'on' : ''} aria-pressed={view === id} onClick={() => setView(id)}>{l}</button>)}</div></div>
      {view === 'solve' ? <EvolutionChart solves={list} event={session.event} /> : <PeriodChart points={points} moving={moving} k={k} fmt={plot.fmt} period={view} />}
    </section>
    <SmartCard key={'smart' + session.id} list={list} onTrain={onTrain} />
    <section className="card"><h3>{tl`Distribuição`}</h3><HistogramChart bins={bins} dnf={list.filter((x) => plot.value(x) === INF).length} fmt={plot.bin} unit={m.kind === 'time' ? 's' : m.unit} /></section>
    <section className="card"><div className="row between"><h3>{tl`Prática`}</h3><div className="row"><span className="k">{tl`Sequência atual`} <b className="mono">{st.current} {st.current === 1 ? tl`dia` : tl`dias`}</b></span><span className="k">{tl`Melhor sequência`} <b className="mono">{st.best} {st.best === 1 ? tl`dia` : tl`dias`}</b></span></div></div>
      <p className="k">{tl`Todas as sessões e modalidades, nas últimas 26 semanas. A sequência conta dias seguidos com ao menos um solve; hoje entra assim que você fizer o primeiro.`}</p>
      {top && <p className="best-day"><span className="k">{tl`Dia com mais solves`}</span><b>{new Date(dayTime(top.key)).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</b><span className="v">{top.count.toLocaleString(LOCALE)} {top.count === 1 ? 'solve' : 'solves'}</span></p>}
      <PracticeCalendar days={days} today={today} /></section>
    <CompareCard key={session.id} m={m} session={session} sessions={a.sessions} />
  </div>);
}
/** Meta pessoal da modalidade: um alvo para o single ou uma média, com o progresso do melhor resultado até ele. */
function GoalCard({ m, session }: { m: Metric; session: Session }) {
  const a = useApp(), key = goalKey(session), goal = a.set.goals?.[key];
  const [n, setN] = useState(goal?.n ?? (m.defs[0]?.n ?? 0)), [text, setText] = useState(goal ? (m.kind === 'time' ? fmt(goal.target) : String(goal.target)) : '');
  const opts = m.kind === 'time' ? [0, ...cleanAvgs([5, 12, 50, 100, ...m.defs.map((d) => d.n), ...(goal?.n ? [goal.n] : [])])] : [0, ...m.defs.map((d) => d.n)];
  const parsed = m.kind === 'time' ? parseTime(text) : /^\d{1,2}(\.\d{1,2})?$/.test(text.trim()) ? Number(text) : null;
  const save = (e: React.FormEvent) => { e.preventDefault(); if (parsed == null) return; a.patchSettings({ goals: { ...a.set.goals, [key]: { n, target: parsed } } }); };
  const clear = () => { const { [key]: _, ...rest } = a.set.goals ?? {}; a.patchSettings({ goals: rest }); };
  return (<section className="card goal"><h3>{tl`Meta`}</h3>
    {goal && <GoalNow goal={goal} list={session.solves} m={m} />}
    <form className="row" onSubmit={save}>
      <select aria-label={tl`Estatística da meta`} value={n} onChange={(e) => setN(+e.target.value)}>{opts.map((o) => <option key={o} value={o}>{goalLabel(o)}</option>)}</select>
      <input aria-label={tl`Alvo`} inputMode="decimal" placeholder={m.kind === 'time' ? tl`ex.: 15.00` : tl`ex.: 30`} value={text} onChange={(e) => setText(e.target.value)} />
      <button className="btn primary" disabled={parsed == null}>{goal ? tl`Atualizar meta` : tl`Definir meta`}</button>{goal && <button type="button" className="btn" onClick={clear}>{tl`Remover`}</button>}
    </form>
  </section>);
}
/** Compara a sessão atual com outra da mesma modalidade, linha a linha. */
function CompareCard({ m, session, sessions }: { m: Metric; session: Session; sessions: Session[] }) {
  const others = sessions.filter((x) => sameEvent(x, session) && x.id !== session.id), [id, setId] = useState(others[0]?.id ?? '');
  const other = others.find((x) => x.id === id) ?? others[0];
  const A = useMemo(() => summary(session.solves, m.value, m.defs), [session.solves, m]), B = useMemo(() => (other ? summary(other.solves, m.value, m.defs) : null), [other, m]);
  if (!others.length) return (<section className="card"><h3>{tl`Comparar sessões`}</h3><p className="k">{tl`Crie outra sessão desta modalidade para comparar.`}</p></section>);
  const rows: [string, number | null, number | null, (v: number | null) => string][] = [[tl`Melhor`, A.best, B!.best, m.single], ...(m.kind === 'mbf' ? [] : [[tl`Média`, A.mean, B!.mean, m.avg] as [string, number | null, number | null, (v: number | null) => string]]),
    ...m.defs.flatMap((d): [string, number | null, number | null, (v: number | null) => string][] => [[d.label, A.avg[d.n].now, B!.avg[d.n].now, m.avg], [tl`Melhor ${d.label}`, A.avg[d.n].best, B!.avg[d.n].best, m.avg]])];
  const delta = (x: number | null, y: number | null) => {
    if (x == null || y == null || x === INF || y === INF || m.kind === 'mbf') return '';
    const d = x - y; if (Math.abs(d) < 1e-9) return tl`igual`;
    return `${m.kind === 'time' ? fmtAvg(Math.abs(d)) : m.avg(Math.abs(d))} ${d < 0 ? tl`melhor` : tl`pior`}`;
  };
  return (<section className="card"><div className="row between"><h3>{tl`Comparar sessões`}</h3>
    <label className="k inline">{tl`com`} <select value={other.id} onChange={(e) => setId(e.target.value)}>{others.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.solves.length})</option>)}</select></label></div>
    <table className="cmp"><thead><tr><th></th><th>{session.name}</th><th>{other.name}</th><th>{tl`Esta sessão`}</th></tr></thead><tbody>
      <tr><th>Solves</th><td>{A.count}</td><td>{B!.count}</td><td></td></tr>
      {rows.map(([l, x, y, f]) => <tr key={l}><th>{l}</th><td>{f(x)}</td><td>{f(y)}</td><td className="k">{delta(x, y)}</td></tr>)}
    </tbody></table></section>);
}
