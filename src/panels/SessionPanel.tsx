import { memo, useEffect, useMemo, useState } from 'react';
import { useApp } from '../store/AppStore';
import { EventOptions } from '../components/EventOptions';
import { metric } from '../lib/result';
import { aoSeries, summary, type AvgDef } from '../lib/stats';
import { Ask, type Question } from '../components/Dialog';
import { SolveDialog } from './SolveDialog';
import { AverageDialog } from './AverageDialog';
const PAGE = 100;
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
export const SessionPanel = memo(function SessionPanel({ onStats }: { onStats(): void }) {
  const a = useApp(), list = a.session.solves; const [open, setOpen] = useState<string | null>(null); const [shown, setShown] = useState(PAGE);
  const [avg, setAvg] = useState<{ def: AvgDef; which: 'now' | 'best' } | null>(null);
  const m = metric(a.session.event), col = m.defs[0]; // a coluna do histórico mostra a primeira média (Ao5, ou Mo3 no FMC)
  const st = useMemo(() => summary(list, m.value, m.defs), [list, m]), a5 = useMemo(() => (col ? aoSeries(list, col.n, m.value, col.mean) : []), [list, m, col]);
  const bestId = useMemo(() => list.find((s) => m.value(s) === st.best)?.id, [list, st.best, m]);
  useEffect(() => { setShown(PAGE); setAvg(null); setOpen(null); }, [a.session.id]);
  /** Célula clicável da tabela: abre o solve ou a média; vazia, fica inerte. */
  const cell = (text: string, label: string, go: (() => void) | null, best?: boolean) => <td className={best ? 'best' : undefined}>{go ? <button className="cell" aria-label={`${label}: ${text}`} onClick={go}>{text}</button> : text}</td>;
  return (<>
    <SessionPicker />
    <section aria-label="Estatísticas da sessão">
      <table className="stats"><thead><tr><th></th><th>Atual</th><th>Melhor</th></tr></thead><tbody>
        <tr><th>{m.kind === 'time' ? 'Tempo' : 'Single'}</th>{cell(m.single(st.single), 'Último solve', list.length ? () => setOpen(list[list.length - 1].id) : null)}{cell(m.single(st.best), 'Melhor solve', bestId ? () => setOpen(bestId) : null, true)}</tr>
        {m.defs.map((d) => <tr key={d.n}><th>{d.label}</th>{cell(m.avg(st.avg[d.n].now), `${d.label} atual`, st.avg[d.n].now == null ? null : () => setAvg({ def: d, which: 'now' }))}{cell(m.avg(st.avg[d.n].best), `Melhor ${d.label}`, st.avg[d.n].best == null ? null : () => setAvg({ def: d, which: 'best' }), true)}</tr>)}
      </tbody></table>
      <div className="line">{m.kind !== 'mbf' && <span>Média <b>{m.avg(st.mean)}</b></span>}<span title="Solves válidos / total">Solves <b>{st.ok}/{st.count}</b></span><button className="link" onClick={onStats}>Estatísticas</button></div>
    </section>
    <section className="hist" aria-label="Histórico">
      {!list.length ? <p className="sub">Os tempos desta sessão aparecem aqui.</p> : <ol>
        {list.slice(-shown).map((s, k, v) => { const i = list.length - v.length + k; return (
          <li key={s.id}><button onClick={() => setOpen(s.id)} aria-label={`Solve ${i + 1}: ${m.solve(s)}`}><span className="n">{i + 1}</span><span className={s.pen === 'DNF' ? 't dnf' : 't'}>{m.solve(s)}{s.c && <i title={s.c}> ✎</i>}</span><span className="a">{a5[i] == null ? '' : m.avg(a5[i])}</span></button></li>); }).reverse()}
      </ol>}
      {list.length > shown && <button className="btn full" onClick={() => setShown(shown + PAGE)}>Mostrar mais ({list.length - shown})</button>}
    </section>
    {avg && <AverageDialog def={avg.def} which={avg.which} onOpen={setOpen} onClose={() => setAvg(null)} />}
    {open && <SolveDialog key={open} id={open} onClose={() => setOpen(null)} />}
  </>);
});
