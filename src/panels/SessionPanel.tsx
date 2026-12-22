import { memo, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useApp } from '../store/AppStore';
import { EventOptions } from '../components/EventOptions';
import { useMetric } from '../hooks/useMetric';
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
    <input type="search" className="full" aria-label="Buscar nos solves" placeholder="Comentário, tag, scramble ou tempo" value={f.q} onChange={(e) => onChange({ q: e.target.value })} />
    <select aria-label="Penalidade" value={f.pen} onChange={(e) => onChange({ pen: e.target.value as Filter['pen'] })}><option value="all">Toda penalidade</option><option value="ok">Sem penalidade</option><option value="2">+2</option><option value="DNF">DNF</option></select>
    <select aria-label="Tag" value={f.tag} disabled={!tags.length} onChange={(e) => onChange({ tag: e.target.value })}><option value="">{tags.length ? 'Toda tag' : 'Sem tags'}</option>{tags.map((t) => <option key={t}>{t}</option>)}</select>
    <label>De<input type="date" value={f.from} max={f.to || undefined} onChange={(e) => onChange({ from: e.target.value })} /></label>
    <label>Até<input type="date" value={f.to} min={f.from || undefined} onChange={(e) => onChange({ to: e.target.value })} /></label>
  </div>);
}
/** Modalidade e sessão. O <select> perde o foco ao mudar, para a barra de espaço voltar a ser do timer. */
export function SessionPicker() {
  const a = useApp(); const [q, setQ] = useState<Question | null>(null); const s = a.session;
  return (<div className="picker">
    <select aria-label="Modalidade" value={s.event} onChange={(e) => { e.currentTarget.blur(); a.goToEvent(e.target.value); }}><EventOptions /></select>
    <select aria-label="Sessão" value={s.id} onChange={(e) => { e.currentTarget.blur(); a.selectSession(e.target.value); }}>
      {a.sessions.filter((x) => x.event === s.event).map((x) => <option key={x.id} value={x.id}>{x.name} ({x.solves.length})</option>)}
    </select>
    <div className="row tight">
      <button className="btn" onClick={() => setQ({ title: 'Nova sessão', value: `Sessão ${a.sessions.filter((x) => x.event === s.event).length + 1}`, ok: 'Criar', onOk: (n) => a.newSession(n, s.event) })}>Nova</button>
      <button className="btn" onClick={() => setQ({ title: 'Renomear sessão', value: s.name, ok: 'Salvar', onOk: a.renameSession })}>Renomear</button>
      <button className="btn" onClick={() => setQ({ title: `Excluir a sessão "${s.name}"?`, text: s.solves.length ? `Ela tem ${s.solves.length} ${s.solves.length === 1 ? 'solve' : 'solves'}, e tudo será excluído junto. Você pode desfazer logo em seguida.` : 'A sessão está vazia.', ok: 'Excluir sessão', danger: true, onOk: () => a.removeSession(s.id) })}>Excluir</button>
    </div>
    {q && <Ask q={q} onClose={() => setQ(null)} />}
  </div>);
}
/** Painel esquerdo: sessão, estatísticas e histórico. */
export const SessionPanel = memo(function SessionPanel({ onStats, compact }: { onStats(): void; /** resumo para a faixa de cima ou de baixo: poucas médias e os últimos 5 solves */ compact?: boolean }) {
  const a = useApp(), list = a.session.solves; const [open, setOpen] = useState<string | null>(null); const [shown, setShown] = useState(PAGE);
  const [avg, setAvg] = useState<{ def: AvgDef; which: 'now' | 'best' } | null>(null);
  const [pick, setPick] = useState(false), m = useMetric(), col = m.defs[0]; // a coluna do histórico mostra a primeira média (Ao5, ou Mo3 no FMC)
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
    <section aria-label="Estatísticas da sessão">
      <div className="stats-box"><table className="stats"><thead><tr><th></th><th>Atual</th><th>Melhor</th></tr></thead><tbody>
        <tr><th>{m.kind === 'time' ? 'Tempo' : 'Single'}</th>{cell(m.single(st.single), 'Último solve', list.length ? () => setOpen(list[list.length - 1].id) : null)}{cell(m.single(st.best), 'Melhor solve', bestId ? () => setOpen(bestId) : null, true)}</tr>
        {(compact ? m.defs.slice(0, 3) : m.defs).map((d) => <tr key={d.n}><th>{d.label}</th>{cell(m.avg(st.avg[d.n].now), `${d.label} atual`, st.avg[d.n].now == null ? null : () => setAvg({ def: d, which: 'now' }))}{cell(m.avg(st.avg[d.n].best), `Melhor ${d.label}`, st.avg[d.n].best == null ? null : () => setAvg({ def: d, which: 'best' }), true)}</tr>)}
      </tbody></table></div>
      {!compact && <><div className="line">{m.kind !== 'mbf' && <span>Média <b>{m.avg(st.mean)}</b></span>}<span title="Solves válidos / total">Solves <b>{st.ok}/{st.count}</b></span></div>
      <div className="row between"><button className="link" onClick={onStats}>Estatísticas</button>{m.kind === 'time' && <button className="link" onClick={() => setPick(true)}>Escolher médias</button>}</div></>}
    </section>
    <section className="hist" aria-label="Histórico">
      {!compact && list.length > 0 && <div className="row between"><button className="link" aria-expanded={!!filter} onClick={() => setFilter(filter ? null : NO_FILTER)}>{filter ? 'Fechar filtro' : 'Filtrar'}</button>{on && <span className="k" role="status">{rows.length} de {list.length}</span>}<button className="link" onClick={() => setExp(true)}>Exportar</button></div>}
      {filter && <FilterForm f={filter} tags={tags} onChange={(p) => { setFilter({ ...filter, ...p }); setShown(PAGE); }} />}
      {!list.length ? <p className="sub">Os tempos desta sessão aparecem aqui.</p> : !rows.length ? <p className="sub">Nenhum solve com esse filtro.</p> : <ol style={{ '--nd': String(list.length).length } as CSSProperties}>
        {rows.slice(compact ? -5 : -shown).map((i) => { const s = list[i]; return (
          <li key={s.id}><button onClick={() => setOpen(s.id)} aria-label={`Solve ${i + 1}: ${m.solve(s)}`}><span className="n">{i + 1}</span><span className={s.pen === 'DNF' ? 't dnf' : 't'}>{m.solve(s)}{(s.c || s.tags) && <i title={[s.tags?.join(', '), s.c].filter(Boolean).join(' · ')}> ✎</i>}</span><span className="a">{a5[i] == null ? '' : m.avg(a5[i])}</span></button></li>); }).reverse()}
      </ol>}
      {!compact && rows.length > shown && <button className="btn full" onClick={() => setShown(shown + PAGE)}>Mostrar mais ({rows.length - shown})</button>}
    </section>
    {pick && <Dialog title="Médias exibidas" onClose={() => setPick(false)}><p className="sub">Aparecem na tabela da sessão, nas estatísticas e nos widgets. Mo3 é a média simples; as Ao descartam 5% de cada ponta. A primeira também vai para a lista de solves.</p><AvgPicker /></Dialog>}
    {exp && <ExportDialog onClose={() => setExp(false)} />}
    {avg && <AverageDialog def={avg.def} which={avg.which} onOpen={setOpen} onClose={() => setAvg(null)} />}
    {open && <SolveDialog key={open} id={open} onClose={() => setOpen(null)} />}
  </>);
});
