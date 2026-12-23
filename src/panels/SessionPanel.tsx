import { tl } from '../lib/i18n';
import { memo, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useApp } from '../store/AppStore';
import { EventPicker } from '../components/EventPicker';
import { relayName, relayOf, sameEvent } from '../lib/relay';
import { useMetric } from '../hooks/useMetric';
import { FootPicker } from '../components/FootPicker';
import { useNarrow } from '../hooks/useNarrow';
import { AvgPicker } from '../components/AvgPicker';
import { aoSeries, summary, type AvgDef } from '../lib/stats';
import { Ask, Dialog, type Question } from '../components/Dialog';
import { SolveDialog } from './SolveDialog';
import { AverageDialog } from './AverageDialog';
import { ExportDialog } from './ExportDialog';
import { NO_FILTER, filterSolves, isFiltering, usedTags, type Filter } from '../lib/filter';
const PAGE = 100;
/** Filtros do histórico: texto, penalidade, tag e datas. */
function FilterForm({ f, tags, onChange }: { f: Filter; tags: string[]; onChange(p: Partial<Filter>): void }) {
  return (<div className="filter">
    <input type="search" className="full" aria-label={tl`Buscar nos solves`} placeholder={tl`Comentário, tag, scramble ou tempo`} value={f.q} onChange={(e) => onChange({ q: e.target.value })} />
    <select aria-label={tl`Penalidade`} value={f.pen} onChange={(e) => onChange({ pen: e.target.value as Filter['pen'] })}><option value="all">{tl`Toda penalidade`}</option><option value="ok">{tl`Sem penalidade`}</option><option value="2">+2</option><option value="DNF">DNF</option></select>
    <select aria-label={tl`Tag`} value={f.tag} disabled={!tags.length} onChange={(e) => onChange({ tag: e.target.value })}><option value="">{tags.length ? tl`Toda tag` : tl`Sem tags`}</option>{tags.map((t) => <option key={t}>{t}</option>)}</select>
    <label>{tl`De`}<input type="date" value={f.from} max={f.to || undefined} onChange={(e) => onChange({ from: e.target.value })} /></label>
    <label>{tl`Até`}<input type="date" value={f.to} min={f.from || undefined} onChange={(e) => onChange({ to: e.target.value })} /></label>
  </div>);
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
export const SessionPanel = memo(function SessionPanel({ onStats, compact }: { onStats(): void; /** resumo para a faixa de cima ou de baixo: poucas médias e os últimos 5 solves */ compact?: boolean }) {
  const a = useApp(), list = a.session.solves; const [open, setOpen] = useState<string | null>(null); const [shown, setShown] = useState(PAGE);
  const [avg, setAvg] = useState<{ def: AvgDef; which: 'now' | 'best' } | null>(null);
  const [foot, setFoot] = useState(false), small = useNarrow(), [pick, setPick] = useState(false), m = useMetric(), col = m.defs[0]; // a coluna do histórico mostra a primeira média (Ao5, ou Mo3 no FMC)
  const st = useMemo(() => summary(list, m.value, m.defs), [list, m]), a5 = useMemo(() => (col ? aoSeries(list, col.n, m.value, col.mean) : []), [list, m, col]);
  const bestId = useMemo(() => list.find((s) => m.value(s) === st.best)?.id, [list, st.best, m]);
  const [filter, setFilter] = useState<Filter | null>(null), [exp, setExp] = useState(false), on = !!filter && isFiltering(filter);
  /** Posições exibidas: todas, ou só as aceitas pelo filtro. As médias seguem sendo as da sessão inteira. */
  const rows = useMemo(() => (on ? filterSolves(list, filter!, m) : list.map((_, i) => i)), [list, filter, on, m]), tags = useMemo(() => usedTags(list), [list]);
  useEffect(() => { setShown(PAGE); setAvg(null); setOpen(null); setFilter(null); }, [a.session.id]);
  /** Célula clicável da tabela: abre o solve ou a média; vazia, fica inerte. */
  const cell = (text: string, label: string, go: (() => void) | null, best?: boolean) => <td className={best ? 'best' : undefined}>{go ? <button className="cell" aria-label={`${label}: ${text}`} onClick={go}>{text}</button> : text}</td>;
  return (<>
    <SessionPicker />
    <section aria-label={tl`Estatísticas da sessão`}>
      <div className="stats-box"><table className="stats"><thead><tr><th></th><th>{tl`Atual`}</th><th>{tl`Melhor`}</th></tr></thead><tbody>
        <tr><th>{m.kind === 'time' ? tl`Tempo` : 'Single'}</th>{cell(m.single(st.single), tl`Último solve`, list.length ? () => setOpen(list[list.length - 1].id) : null)}{cell(m.single(st.best), tl`Melhor solve`, bestId ? () => setOpen(bestId) : null, true)}</tr>
        {(compact ? m.defs.slice(0, 3) : m.defs).map((d) => <tr key={d.n}><th>{d.label}</th>{cell(m.avg(st.avg[d.n].now), tl`${d.label} atual`, st.avg[d.n].now == null ? null : () => setAvg({ def: d, which: 'now' }))}{cell(m.avg(st.avg[d.n].best), tl`Melhor ${d.label}`, st.avg[d.n].best == null ? null : () => setAvg({ def: d, which: 'best' }), true)}</tr>)}
      </tbody></table></div>
      {!compact && <><div className="line">{m.kind !== 'mbf' && <span>{tl`Média`} <b>{m.avg(st.mean)}</b></span>}<span title={tl`Solves válidos / total`}>Solves <b>{st.ok}/{st.count}</b></span></div>
      <div className="row between"><button className="link" onClick={onStats}>{tl`Estatísticas`}</button>{m.kind === 'time' && <button className="link" onClick={() => setPick(true)}>{tl`Escolher médias`}</button>}</div>{small && <button className="link foot-link" onClick={() => setFoot(true)}>{tl`Escolher o resumo do Timer`}</button>}</>}
    </section>
    <section className="hist" aria-label={tl`Histórico`}>
      {!compact && list.length > 0 && <div className="row between"><button className="link" aria-expanded={!!filter} onClick={() => setFilter(filter ? null : NO_FILTER)}>{filter ? tl`Fechar filtro` : tl`Filtrar`}</button>{on && <span className="k" role="status">{tl`${rows.length} de ${list.length}`}</span>}<button className="link" onClick={() => setExp(true)}>{tl`Exportar`}</button></div>}
      {filter && <FilterForm f={filter} tags={tags} onChange={(p) => { setFilter({ ...filter, ...p }); setShown(PAGE); }} />}
      {!list.length ? <p className="sub">{tl`Os tempos desta sessão aparecem aqui.`}</p> : !rows.length ? <p className="sub">{tl`Nenhum solve com esse filtro.`}</p> : <ol style={{ '--nd': String(list.length).length } as CSSProperties}>
        {rows.slice(compact ? -5 : -shown).map((i) => { const s = list[i]; return (
          <li key={s.id}><button onClick={() => setOpen(s.id)} aria-label={`Solve ${i + 1}: ${m.solve(s)}`}><span className="n">{i + 1}</span><span className={s.pen === 'DNF' ? 't dnf' : 't'}>{m.solve(s)}{(s.c || s.tags) && <i title={[s.tags?.join(', '), s.c].filter(Boolean).join(' · ')}> ✎</i>}</span><span className="a">{a5[i] == null ? '' : m.avg(a5[i])}</span></button></li>); }).reverse()}
      </ol>}
      {!compact && rows.length > shown && <button className="btn full" onClick={() => setShown(shown + PAGE)}>{tl`Mostrar mais (${rows.length - shown})`}</button>}
    </section>
    {pick && <Dialog title={tl`Médias exibidas`} onClose={() => setPick(false)}><p className="sub">{tl`Aparecem na tabela da sessão, nas estatísticas e nos widgets. Mo3 é a média simples; as Ao descartam 5% de cada ponta. A primeira também vai para a lista de solves.`}</p><AvgPicker /></Dialog>}
    {foot && <Dialog title={tl`Resumo na tela do Timer`} onClose={() => setFoot(false)}><p className="sub">{tl`Até 5 linhas, no canto de baixo da tela do Timer. Solves conta a sessão atual; Total, todas as sessões.`}</p><FootPicker /></Dialog>}
    {exp && <ExportDialog onClose={() => setExp(false)} />}
    {avg && <AverageDialog def={avg.def} which={avg.which} onOpen={setOpen} onClose={() => setAvg(null)} />}
    {open && <SolveDialog key={open} id={open} onClose={() => setOpen(null)} />}
  </>);
});
