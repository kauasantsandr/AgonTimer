import { memo, useEffect, useMemo, useState } from 'react';
import { useApp } from '../store/AppStore';
import { EVENTS } from '../services/scrambles';
import { fmt, fmtAvg, fmtSolve, val } from '../lib/format';
import { AVERAGES, aoSeries, summary } from '../lib/stats';
import { Ask, type Question } from '../components/Dialog';
import { SolveDialog } from './SolveDialog';
import { AverageDialog } from './AverageDialog';
const PAGE = 100;
/** Modalidade e sessão. O <select> perde o foco ao mudar, para a barra de espaço voltar a ser do timer. */
export function SessionPicker() {
  const a = useApp(); const [q, setQ] = useState<Question | null>(null); const s = a.session;
  return (<div className="picker">
    <select aria-label="Modalidade" value={s.event} onChange={(e) => { e.currentTarget.blur(); a.goToEvent(e.target.value); }}>{EVENTS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select>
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
  const [avg, setAvg] = useState<{ n: number; which: 'now' | 'best' } | null>(null);
  const st = useMemo(() => summary(list), [list]), a5 = useMemo(() => aoSeries(list, 5), [list]);
  const bestId = useMemo(() => list.find((s) => val(s) === st.best)?.id, [list, st.best]);
  useEffect(() => { setShown(PAGE); setAvg(null); setOpen(null); }, [a.session.id]);
  /** Célula clicável da tabela: abre o solve ou a média; vazia, fica inerte. */
  const cell = (text: string, label: string, go: (() => void) | null, best?: boolean) => <td className={best ? 'best' : undefined}>{go ? <button className="cell" aria-label={`${label}: ${text}`} onClick={go}>{text}</button> : text}</td>;
  return (<>
    <SessionPicker />
    <section aria-label="Estatísticas da sessão">
      <table className="stats"><thead><tr><th></th><th>Atual</th><th>Melhor</th></tr></thead><tbody>
        <tr><th>Tempo</th>{cell(fmt(st.single), 'Último solve', list.length ? () => setOpen(list[list.length - 1].id) : null)}{cell(fmt(st.best), 'Melhor solve', bestId ? () => setOpen(bestId) : null, true)}</tr>
        {AVERAGES.map((n) => <tr key={n}><th>Ao{n}</th>{cell(fmtAvg(st.avg[n].now), `Ao${n} atual`, st.avg[n].now == null ? null : () => setAvg({ n, which: 'now' }))}{cell(fmtAvg(st.avg[n].best), `Melhor Ao${n}`, st.avg[n].best == null ? null : () => setAvg({ n, which: 'best' }), true)}</tr>)}
      </tbody></table>
      <div className="line"><span>Média <b>{fmtAvg(st.mean)}</b></span><span title="Solves válidos / total">Solves <b>{st.ok}/{st.count}</b></span><button className="link" onClick={onStats}>Gráfico</button></div>
    </section>
    <section className="hist" aria-label="Histórico">
      {!list.length ? <p className="sub">Os tempos desta sessão aparecem aqui.</p> : <ol>
        {list.slice(-shown).map((s, k, v) => { const i = list.length - v.length + k; return (
          <li key={s.id}><button onClick={() => setOpen(s.id)} aria-label={`Solve ${i + 1}: ${fmtSolve(s)}`}><span className="n">{i + 1}</span><span className={s.pen === 'DNF' ? 't dnf' : 't'}>{fmtSolve(s)}{s.c && <i title={s.c}> ✎</i>}</span><span className="a">{a5[i] == null ? '' : fmtAvg(a5[i])}</span></button></li>); }).reverse()}
      </ol>}
      {list.length > shown && <button className="btn full" onClick={() => setShown(shown + PAGE)}>Mostrar mais ({list.length - shown})</button>}
    </section>
    {avg && <AverageDialog n={avg.n} which={avg.which} onOpen={setOpen} onClose={() => setAvg(null)} />}
    {open && <SolveDialog key={open} id={open} onClose={() => setOpen(null)} />}
  </>);
});
