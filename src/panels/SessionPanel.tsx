import { tl } from '../lib/i18n';
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useApp } from '../store/AppStore';
import { EventPicker } from '../components/EventPicker';
import { relayName, relayOf, sameEvent } from '../lib/relay';
import { useMetric } from '../hooks/useMetric';
import { SpanNav, spanDays, type SpanPref } from '../components/SpanNav';
import { FootPicker } from '../components/FootPicker';
import { useNarrow } from '../hooks/useNarrow';
import { aoSeries, summary, type AvgDef, type Which } from '../lib/stats';
import { INF } from '../lib/format';
import { Ask, Dialog, type Question } from '../components/Dialog';
import { SolveDialog } from './SolveDialog';
import { AverageDialog } from './AverageDialog';
import { NO_FILTER, byAverage, filterSolves, isFiltering, sortDefs, sortSolves, type Filter, type Sort, type SortBy } from '../lib/filter';
import { phaseText } from '../lib/phases';
import { histDefs } from '../lib/averages';
import { metric } from '../lib/result';
const PAGE = 100, ALL: SpanPref = { by: 'all' };
const SPANS: [SpanPref['by'], string][] = [['all', tl`Sessão inteira`], ['day', tl`Por dia`], ['week', tl`Por semana`], ['month', tl`Por mês`], ['custom', tl`Período`]];
const SORTS: [SortBy, string][] = [['new', tl`Mais recentes`], ['old', tl`Mais antigas`], ['best', tl`Melhor tempo`], ['worst', tl`Pior tempo`], ['avgBest', tl`Melhor média`], ['avgWorst', tl`Pior média`]];
/** Filtros do histórico: texto, penalidade e datas. */
function FilterForm({ f, onChange, onClear }: { f: Filter; onChange(p: Partial<Filter>): void; onClear(): void }) {
  return (<fieldset className="filter"><legend>{tl`Filtros`}{isFiltering(f) && <button type="button" className="link" onClick={onClear}>{tl`Limpar`}</button>}</legend>
    <input type="search" className="full" aria-label={tl`Buscar nos solves`} placeholder={tl`Comentário, scramble ou tempo`} value={f.q} onChange={(e) => onChange({ q: e.target.value })} />
    <select className="wide" aria-label={tl`Penalidade`} value={f.pen} onChange={(e) => onChange({ pen: e.target.value as Filter['pen'] })}><option value="all">{tl`Toda penalidade`}</option><option value="ok">{tl`Sem penalidade`}</option><option value="2">+2</option><option value="DNF">DNF</option></select>
    <label>{tl`De`}<input type="date" value={f.from} max={f.to || undefined} onChange={(e) => onChange({ from: e.target.value })} /></label>
    <label>{tl`Até`}<input type="date" value={f.to} min={f.from || undefined} onChange={(e) => onChange({ to: e.target.value })} /></label>
  </fieldset>);
}
/** Ordem do histórico, separada dos filtros. Por média, escolhe também qual. */
function SortForm({ s, defs, onChange }: { s: Sort; defs: AvgDef[]; onChange(s: Sort): void }) {
  const pick = byAverage(s);
  return (<fieldset className="filter"><legend>{tl`Ordem`}</legend>
    <select className={pick ? undefined : 'wide'} aria-label={tl`Ordenar por`} value={s.by} onChange={(e) => onChange({ ...s, by: e.target.value as SortBy })}>{SORTS.filter(([id]) => defs.length || !byAverage({ ...s, by: id })).map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>
    {pick && <select aria-label={tl`Média usada na ordem`} value={s.n} onChange={(e) => onChange({ ...s, n: +e.target.value })}>{defs.map((d) => <option key={d.n} value={d.n}>{d.label}</option>)}</select>}
  </fieldset>);
}
/** Modalidade e sessão. O <select> perde o foco ao mudar, para a barra de espaço voltar a ser do timer. */
export function SessionPicker() {
  const a = useApp(); const [q, setQ] = useState<Question | null>(null); const s = a.session;
  return (<div className="picker">
    <EventPicker />
    <select aria-label={tl`Sessão`} value={s.id} onChange={(e) => { e.currentTarget.blur(); a.selectSession(e.target.value); }}>
      {a.sessions.filter((x) => x.event === s.event).map((x) => <option key={x.id} value={x.id}>{x.event === 'relay' ? `${relayName(relayOf(x))} · ` : ''}{x.name} ({x.solves.length})</option>)}
    </select>
    <div className="row tight">
      <button className="btn" onClick={() => setQ({ title: tl`Nova sessão`, value: tl`Sessão ${a.sessions.filter((x) => sameEvent(x, s)).length + 1}`, ok: tl`Criar`, onOk: (n) => a.newSession(n, s.event) })}>{tl`Nova`}</button>
      <button className="btn" onClick={() => setQ({ title: tl`Renomear sessão`, value: s.name, ok: tl`Salvar`, onOk: a.renameSession })}>{tl`Renomear`}</button>
      <button className="btn" onClick={() => setQ({ title: tl`Excluir a sessão "${s.name}"?`, text: s.solves.length ? tl`Ela tem ${s.solves.length} ${s.solves.length === 1 ? 'solve' : 'solves'}, e tudo será excluído junto. Você pode desfazer logo em seguida.` : tl`A sessão está vazia.`, ok: tl`Excluir sessão`, danger: true, onOk: () => a.removeSession(s.id) })}>{tl`Excluir`}</button>
    </div>
    {q && <Ask q={q} onClose={() => setQ(null)} />}
  </div>);
}
/** Painel esquerdo: sessão, estatísticas e histórico. */
export const SessionPanel = memo(function SessionPanel({ compact }: { /** resumo para a faixa de cima ou de baixo: poucas médias e os últimos 5 solves */ compact?: boolean }) {
  const a = useApp(), whole = a.session.solves; const [open, setOpen] = useState<string | null>(null); const [shown, setShown] = useState(PAGE);
  const [avg, setAvg] = useState<{ def: AvgDef; which: Which } | null>(null);
  const [foot, setFoot] = useState(false), small = useNarrow(), m = useMetric(), pair = a.set.histAvgs?.join();
  /** Período do painel: a tabela, as médias e a lista passam a ser só dos solves dele, como se fossem uma sessão. O resumo compacto mostra sempre a sessão. */
  const pref: SpanPref = (!compact && a.set.histSpan) || ALL, [back, setBack] = useState(0), days = spanDays(pref, back), save = (p: Partial<SpanPref>) => { setShown(PAGE); setAvg(null); a.patchSettings({ histSpan: { ...pref, ...p } }); };
  const { list, nums } = useMemo(() => { if (!days.from && !days.to) return { list: whole, nums: null }; const nums = filterSolves(whole, { ...NO_FILTER, ...days }, m); return { list: nums.map((i) => whole[i]), nums }; }, [whole, days.from, days.to, m]);
  const count = useRef(whole.length); useEffect(() => { if (whole.length > count.current) setBack(0); count.current = whole.length; }, [whole.length]); // solve novo: volta para hoje
  /** número do solve na sessão inteira */ const no = (i: number) => (nums ? nums[i] : i) + 1;
  /** Colunas de média do histórico: cada valor é a média que termina naquele solve, só com os solves desta sessão. */
  const cols = useMemo(() => histDefs(metric(a.session.event), a.set.histAvgs).slice(0, compact ? 1 : 2), [a.session.event, pair, compact]); // eslint-disable-line
  const st = useMemo(() => summary(list, m.value, m.defs), [list, m]), avgs = useMemo(() => cols.map((d) => aoSeries(list, d.n, m.value, d.mean)), [list, m, cols]);
  const bestId = useMemo(() => list.find((s) => m.value(s) === st.best)?.id, [list, st.best, m]);
  const [filter, setFilter] = useState<Filter | null>(null), [order, setOrder] = useState<Sort | null>(null), on = !!filter && isFiltering(filter);
  /** Posições exibidas, de cima para baixo: todas, ou só as aceitas pelo filtro, na ordem escolhida. As médias seguem sendo as da sessão inteira. */
  const defs = useMemo(() => sortDefs(list, m, [...m.defs, ...cols]), [list, m, cols]), sort: Sort = order && !compact ? order : { by: 'new', n: 5 };
  const rows = useMemo(() => sortSolves(on ? filterSolves(list, filter!, m) : list.map((_, i) => i), list, m, sort, defs), [list, filter, on, m, sort.by, sort.n, defs]); // eslint-disable-line
  useEffect(() => { setShown(PAGE); setAvg(null); setOpen(null); setFilter(null); setOrder(null); setBack(0); }, [a.session.id, a.session.event]);
  /** Célula clicável da tabela: abre o solve ou a média; vazia, fica inerte. */
  const cell = (text: string, label: string, go: (() => void) | null, best?: boolean) => <td className={best ? 'best' : undefined}>{go ? <button className="cell" aria-label={`${label}: ${text}`} onClick={go}>{text}</button> : text}</td>;
  return (<>
    <SessionPicker />
    {!compact && <div className="span-bar"><select aria-label={tl`Solves mostrados`} value={pref.by} onChange={(e) => { e.currentTarget.blur(); setBack(0); save({ by: e.target.value as SpanPref['by'] }); }}>{SPANS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select><SpanNav pref={pref} back={back} onBack={(n) => { setBack(n); setShown(PAGE); setAvg(null); }} onDates={save} /></div>}
    <section aria-label={tl`Estatísticas da sessão`}>
      <div className="stats-box"><table className="stats"><thead><tr><th>{tl`Estatística`}</th><th>{tl`Atual`}</th><th>{tl`Melhor`}</th></tr></thead><tbody>
        <tr><th>{m.kind === 'time' ? tl`Tempo` : 'Single'}</th>{cell(m.single(st.single), tl`Último solve`, list.length ? () => setOpen(list[list.length - 1].id) : null)}{cell(m.single(st.best), tl`Melhor solve`, bestId ? () => setOpen(bestId) : null, true)}</tr>
        {(compact ? m.defs.slice(0, 3) : m.defs).map((d) => <tr key={d.n}><th>{d.label}</th>{cell(m.avg(st.avg[d.n].now), tl`${d.label} atual`, st.avg[d.n].now == null ? null : () => setAvg({ def: d, which: 'now' }))}{cell(m.avg(st.avg[d.n].best), tl`Melhor ${d.label}`, st.avg[d.n].best == null ? null : () => setAvg({ def: d, which: 'best' }), true)}</tr>)}
      </tbody></table></div>
      {!compact && <><div className="line">{m.kind !== 'mbf' && <span>{tl`Média`} <b>{m.avg(st.mean)}</b></span>}<span title={tl`Solves válidos / total`}>Solves <b>{st.ok}/{st.count}</b></span></div>
      {small && <button className="link foot-link" onClick={() => setFoot(true)}>{tl`Escolher o resumo do Timer`}</button>}</>}
    </section>
    <section className="hist" aria-label={tl`Histórico`}>
      {!compact && list.length > 0 && <div className="row between hist-bar"><button className="link" aria-expanded={!!filter} onClick={() => { setFilter(filter ? null : NO_FILTER); setShown(PAGE); }}>{filter ? tl`Fechar filtro` : tl`Filtrar`}</button><button className="link" aria-expanded={!!order} onClick={() => { setOrder(order ? null : { by: 'new', n: defs.find((d) => d.n === cols[0]?.n)?.n ?? defs[0]?.n ?? 0 }); setShown(PAGE); }}>{order ? tl`Ordem normal` : tl`Ordenar`}</button></div>}
      {filter && <FilterForm f={filter} onChange={(p) => { setFilter({ ...filter, ...p }); setShown(PAGE); }} onClear={() => setFilter(NO_FILTER)} />}
      {order && !compact && <SortForm s={order} defs={defs} onChange={(s) => { setOrder({ ...s, n: byAverage(s) && !defs.some((d) => d.n === s.n) ? defs[0]?.n ?? 0 : s.n }); setShown(PAGE); }} />}
      {on && <p className="k" role="status">{tl`${rows.length} de ${list.length}`}</p>}
      {!list.length ? <p className="sub">{whole.length ? tl`Nenhum solve neste período.` : tl`Os tempos desta sessão aparecem aqui.`}</p> : !rows.length ? <p className="sub">{tl`Nenhum solve com esse filtro.`}</p> : <ol data-cols={cols.length} style={{ '--nd': String(whole.length).length } as CSSProperties}>
        {!compact && <li className="hist-h" aria-hidden="true"><span className="n">Nº</span><span>{m.kind === 'time' ? tl`Tempo` : 'Single'}</span>{cols.map((d) => <span key={d.n}>{d.label}</span>)}</li>}
        {rows.slice(0, compact ? 5 : shown).map((i) => { const s = list[i]; return (
          <li key={s.id}><button onClick={() => setOpen(s.id)} aria-label={`Solve ${no(i)}: ${m.solve(s)}`}><span className="n">{no(i)}</span><span className={s.pen === 'DNF' ? 't dnf' : 't'}>{m.solve(s)}{s.c && <i title={s.c}> ✎</i>}</span></button>
            {cols.map((d, k) => { const v = avgs[k][i]; return v == null ? <span key={d.n} className="a">–</span> : <button key={d.n} className={v === INF ? 'a dnf' : 'a'} aria-label={tl`${d.label} do solve ${no(i)}: ${m.avg(v)}`} onClick={() => setAvg({ def: d, which: i })}>{m.avg(v)}</button>; })}
            {!compact && s.ph && <span className="ph" title={tl`Fases: ${phaseText(s, ' + ')}`}>{phaseText(s)}</span>}</li>); })}
      </ol>}
      {!compact && rows.length > shown && <button className="btn full" onClick={() => setShown(shown + PAGE)}>{tl`Mostrar mais (${rows.length - shown})`}</button>}
    </section>
    {foot && <Dialog title={tl`Resumo na tela do Timer`} onClose={() => setFoot(false)}><p className="sub">{tl`Até 5 linhas, no canto de baixo da tela do Timer. Solves conta a sessão atual; Total, todas as sessões.`}</p><FootPicker /></Dialog>}
    {avg && <AverageDialog def={avg.def} which={avg.which} solves={list} onOpen={setOpen} onClose={() => setAvg(null)} />}
    {open && <SolveDialog key={open} id={open} onClose={() => setOpen(null)} />}
  </>);
});
