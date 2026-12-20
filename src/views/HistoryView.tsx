import { useApp } from '../store/AppStore';
import { fmt, fmtSolve } from '../lib/format';
import { aoAt } from '../lib/stats';
import { SessionBar } from '../components/SessionBar';
const SRC = { timer: 'timer interno', manual: 'digitado', 'gan-timer': 'GAN Timer', 'smart-cube': 'Smart Cube' };
export function HistoryView() {
  const a = useApp(); const list = a.session.solves;
  return (<><h2>Histórico</h2><p className="sub">{list.length} solves em "{a.session.name}"</p><div style={{ marginBottom: 12 }}><SessionBar /></div>
    <table><thead><tr><th>#</th><th>Tempo</th><th>Ao5</th><th>Origem</th><th>Scramble</th><th>Comentário</th><th></th></tr></thead><tbody>
      {list.map((s, i) => [s, i] as const).reverse().map(([s, i]) => (<tr key={s.id}><td>{i + 1}</td><td className="v" style={{ fontSize: 15 }}>{fmtSolve(s)}</td><td>{fmt(aoAt(list, i, 5))}</td>
        <td><span className="tag" title={s.mv ? `${s.mv.split(' ').length} movimentos: ${s.mv}` : ''}>{SRC[s.src ?? 'timer']}{s.mv ? ` · ${s.mv.split(' ').length} mov` : ''}</span><div className="k">{new Date(s.ts).toLocaleString('pt-BR')}</div></td>
        <td style={{ font: "12px 'JetBrains Mono',monospace", color: 'var(--mut)' }}>{s.scr}</td>
        <td><input defaultValue={s.c} placeholder="…" style={{ width: 110 }} onBlur={(e) => a.patchSolve(s.id, { c: e.target.value })} /></td>
        <td className="row"><button className="btn" onClick={() => a.patchSolve(s.id, { pen: s.pen === 2 ? 0 : 2 })}>+2</button><button className="btn" onClick={() => a.patchSolve(s.id, { pen: s.pen === 'DNF' ? 0 : 'DNF' })}>DNF</button>
          <button className="btn" onClick={() => { const x = prompt('Novo tempo em segundos', (s.t / 1000).toFixed(2)); if (x && !isNaN(+x) && +x >= 0) a.patchSolve(s.id, { t: Math.round(+x * 1000) }); }}>editar</button>
          <button className="btn" onClick={() => a.removeSolve(s.id)}>×</button></td></tr>))}</tbody></table>
    {a.trash && <p><button className="btn" onClick={a.restore}>Restaurar último excluído</button></p>}</>);
}
