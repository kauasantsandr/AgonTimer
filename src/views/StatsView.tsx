import { useMemo, useState } from 'react';
import { useApp } from '../store/AppStore';
import { aoSeries, summary, type Value } from '../lib/stats';
import { metric, type Metric } from '../lib/result';
import { INF, fmt, fmtAvg, val } from '../lib/format';
import { byPeriod, movingAverage, histogram, practiceDays, streaks, firstReach, type Period } from '../lib/insights';
import { parseTime } from '../lib/parseTime';
import { SessionPicker } from '../panels/SessionPanel';
import { EvolutionChart } from '../components/Chart';
import { PeriodChart, HistogramChart, PracticeCalendar } from '../components/StatsCharts';
import type { Session } from '../types';
const RULE = { time: 'As médias descartam 5% dos melhores e dos piores tempos (no mínimo um de cada).', fm: 'Resultados em movimentos. Mo3 é a média simples de 3, a oficial do FMC; as Ao descartam o melhor e o pior.', mbf: 'Resultado em pontos (resolvidos menos não resolvidos); empate vai para o menor tempo. O Multi-Blind não tem média.' };
/** Valor para os gráficos de período e distribuição, e como escrevê-lo. No Multi-Blind, os pontos (maior é melhor). */
function plotOf(m: Metric): { value: Value; fmt(v: number): string; bin(v: number): string } {
  if (m.kind === 'time') return { value: val, fmt: fmtAvg, bin: fmt };
  if (m.kind === 'fm') return { value: m.value, fmt: (v) => m.avg(v), bin: (v) => String(Math.round(v * 100) / 100) };
  return { value: (s) => m.chart(s) ?? INF, fmt: (v) => `${+v.toFixed(1)} pts`, bin: (v) => String(Math.round(v * 100) / 100) };
}
export function StatsView({ onBack }: { onBack(): void }) {
  const a = useApp(), { session } = a, m = metric(session.event), list = session.solves;
  const s = useMemo(() => summary(list, m.value, m.defs), [list, m]), plot = plotOf(m);
  const [view, setView] = useState<'solve' | Period>('solve');
  const points = useMemo(() => (view === 'solve' ? [] : byPeriod(list, plot.value, view)), [list, view, plot.value]);
  const k = view === 'day' ? 7 : 4, moving = useMemo(() => movingAverage(points.map((p) => p.mean), k), [points, k]);
  const bins = useMemo(() => histogram(list.map(plot.value)), [list, plot.value]);
  const all = useMemo(() => a.sessions.flatMap((x) => x.solves), [a.sessions]), days = useMemo(() => practiceDays(all), [all]);
  const today = useMemo(() => Date.now(), []), st = useMemo(() => streaks(new Set(days.keys()), today), [days, today]);
  const items: [string, string][] = [['Último', m.single(s.single)], ['Melhor', m.single(s.best)], ['Pior', m.single(s.worst)], ...(m.kind === 'mbf' ? [] : [['Média', m.avg(s.mean)] as [string, string]]), ...m.defs.flatMap((d): [string, string][] => [[d.label, m.avg(s.avg[d.n].now)], [`Melhor ${d.label}`, m.avg(s.avg[d.n].best)]])];
  return (<div className="stats-page"><div className="row between"><h2>Estatísticas da sessão</h2><button className="btn" onClick={onBack}>Voltar ao timer</button></div>
    <p className="sub">{s.count} solves, {s.count - s.ok} DNF. {RULE[m.kind]}</p><SessionPicker />
    <div className="grid">{items.map(([key, v]) => <div key={key}><div className="k">{key}</div><div className="v">{v}</div></div>)}</div>
    {m.kind !== 'mbf' && <GoalCard key={session.event} m={m} session={session} />}
    <section className="card"><div className="row between"><h3>Evolução</h3>
      <div className="seg" role="group" aria-label="Agrupar">{([['solve', 'Por solve'], ['day', 'Por dia'], ['week', 'Por semana']] as const).map(([id, l]) => <button key={id} className={view === id ? 'on' : ''} aria-pressed={view === id} onClick={() => setView(id)}>{l}</button>)}</div></div>
      {view === 'solve' ? <EvolutionChart solves={list} event={session.event} /> : <PeriodChart points={points} moving={moving} k={k} fmt={plot.fmt} period={view} />}
    </section>
    <section className="card"><h3>Distribuição</h3><HistogramChart bins={bins} dnf={list.filter((x) => plot.value(x) === INF).length} fmt={plot.bin} unit={m.kind === 'time' ? 's' : m.unit} /></section>
    <section className="card"><div className="row between"><h3>Prática</h3><div className="row"><span className="k">Sequência atual <b className="mono">{st.current} {st.current === 1 ? 'dia' : 'dias'}</b></span><span className="k">Melhor sequência <b className="mono">{st.best} {st.best === 1 ? 'dia' : 'dias'}</b></span></div></div>
      <p className="k">Todas as sessões e modalidades, nas últimas 26 semanas. A sequência conta dias seguidos com ao menos um solve; hoje entra assim que você fizer o primeiro.</p>
      <PracticeCalendar days={days} today={today} /></section>
    <CompareCard key={session.id} m={m} session={session} sessions={a.sessions} />
  </div>);
}
/** Meta pessoal da modalidade: um alvo para o single ou uma média, com o progresso do melhor resultado até ele. */
function GoalCard({ m, session }: { m: Metric; session: Session }) {
  const a = useApp(), goal = a.set.goals?.[session.event], list = session.solves;
  const [n, setN] = useState(goal?.n ?? (m.defs[0]?.n ?? 0)), [text, setText] = useState(goal ? (m.kind === 'time' ? fmt(goal.target) : String(goal.target)) : '');
  const opts = [{ n: 0, label: 'Single' }, ...m.defs], stat = opts.find((o) => o.n === (goal?.n ?? n)) ?? opts[0];
  const parsed = m.kind === 'time' ? parseTime(text) : /^\d{1,2}(\.\d{1,2})?$/.test(text.trim()) ? Number(text) : null;
  const series = useMemo(() => (!goal ? [] : goal.n === 0 ? list.map(m.value) : aoSeries(list, goal.n, m.value, m.defs.find((d) => d.n === goal.n)?.mean)), [goal, list, m]);
  const best = series.reduce<number | null>((b, v) => (v == null || v === INF || (b != null && b <= v) ? b : v), null), hit = goal ? firstReach(series, goal.target) : null;
  const show = (v: number) => (stat.n === 0 ? m.single(v) : m.avg(v)), diff = (v: number) => (m.kind === 'time' ? fmtAvg(v) : m.avg(v));
  const save = (e: React.FormEvent) => { e.preventDefault(); if (parsed == null) return; a.patchSettings({ goals: { ...a.set.goals, [session.event]: { n, target: parsed } } }); };
  const clear = () => { const { [session.event]: _, ...rest } = a.set.goals ?? {}; a.patchSettings({ goals: rest }); };
  return (<section className="card goal"><h3>Meta</h3>
    {goal && <div className="goal-now">
      <div className="row between"><span><b>{stat.label} {m.kind === 'fm' ? 'até' : 'abaixo de'} {show(goal.target)}</b></span><span className="k">{best == null ? 'Ainda sem resultado' : `Melhor ${stat.label}: ${show(best)}`}</span></div>
      <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={best == null ? 0 : Math.round(Math.min(1, goal.target / best) * 100)}><span style={{ width: `${best == null ? 0 : Math.min(100, (goal.target / best) * 100)}%` }} data-done={hit != null || undefined} /></div>
      <p className="k">{hit != null ? `✓ Meta batida no solve ${hit + 1}, em ${new Date(list[hit].ts).toLocaleDateString('pt-BR')}.` : best == null ? 'Faça solves para acompanhar.' : `Faltam ${diff(best - goal.target)}${m.kind === 'fm' ? ' movimentos' : ''}.`}</p>
    </div>}
    <form className="row" onSubmit={save}>
      <select aria-label="Estatística da meta" value={n} onChange={(e) => setN(+e.target.value)}>{opts.map((o) => <option key={o.n} value={o.n}>{o.label}</option>)}</select>
      <input aria-label="Alvo" inputMode="decimal" placeholder={m.kind === 'time' ? 'ex.: 15.00' : 'ex.: 30'} value={text} onChange={(e) => setText(e.target.value)} />
      <button className="btn primary" disabled={parsed == null}>{goal ? 'Atualizar meta' : 'Definir meta'}</button>{goal && <button type="button" className="btn" onClick={clear}>Remover</button>}
    </form>
  </section>);
}
/** Compara a sessão atual com outra da mesma modalidade, linha a linha. */
function CompareCard({ m, session, sessions }: { m: Metric; session: Session; sessions: Session[] }) {
  const others = sessions.filter((x) => x.event === session.event && x.id !== session.id), [id, setId] = useState(others[0]?.id ?? '');
  const other = others.find((x) => x.id === id) ?? others[0];
  const A = useMemo(() => summary(session.solves, m.value, m.defs), [session.solves, m]), B = useMemo(() => (other ? summary(other.solves, m.value, m.defs) : null), [other, m]);
  if (!others.length) return (<section className="card"><h3>Comparar sessões</h3><p className="k">Crie outra sessão desta modalidade para comparar.</p></section>);
  const rows: [string, number | null, number | null, (v: number | null) => string][] = [['Melhor', A.best, B!.best, m.single], ...(m.kind === 'mbf' ? [] : [['Média', A.mean, B!.mean, m.avg] as [string, number | null, number | null, (v: number | null) => string]]),
    ...m.defs.flatMap((d): [string, number | null, number | null, (v: number | null) => string][] => [[d.label, A.avg[d.n].now, B!.avg[d.n].now, m.avg], [`Melhor ${d.label}`, A.avg[d.n].best, B!.avg[d.n].best, m.avg]])];
  const delta = (x: number | null, y: number | null) => {
    if (x == null || y == null || x === INF || y === INF || m.kind === 'mbf') return '';
    const d = x - y; if (Math.abs(d) < 1e-9) return 'igual';
    return `${m.kind === 'time' ? fmtAvg(Math.abs(d)) : m.avg(Math.abs(d))} ${d < 0 ? 'melhor' : 'pior'}`;
  };
  return (<section className="card"><div className="row between"><h3>Comparar sessões</h3>
    <label className="k inline">com <select value={other.id} onChange={(e) => setId(e.target.value)}>{others.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.solves.length})</option>)}</select></label></div>
    <table className="cmp"><thead><tr><th></th><th>{session.name}</th><th>{other.name}</th><th>Esta sessão</th></tr></thead><tbody>
      <tr><th>Solves</th><td>{A.count}</td><td>{B!.count}</td><td></td></tr>
      {rows.map(([l, x, y, f]) => <tr key={l}><th>{l}</th><td>{f(x)}</td><td>{f(y)}</td><td className="k">{delta(x, y)}</td></tr>)}
    </tbody></table></section>);
}
