import { tl } from '../lib/i18n';
import { useMemo, useState } from 'react';
import type { Solve } from '../types';
import { GROUP_LABEL, caseStats, groupStats, pausedMs, pauses, smartSolves, type CaseStat, type GroupStat, type SmartSolve } from '../lib/smartStats';
import { CASES, drillStart } from '../cube/drill';
import { HOLD, rate, run } from '../cube/cfop';
import { useApp } from '../store/AppStore';
import { CaseIcon } from './CubeNet';
/** Os dois ritmos, com a conta de cada um ao passar o mouse. Fórmulas em docs/smart-cube.md. */
export const Tps = () => <abbr title={tl`Giros por segundo no tempo todo: giros ÷ tempo`}>TPS</abbr>, Etps = () => <abbr title={tl`TPS de execução, sem o reconhecimento: giros ÷ tempo girando`}>ETPS</abbr>;
const s2 = (ms: number) => (ms / 1000).toFixed(2);
const BAR = { cross: 'rb-cross', f2l: 'rb-p2', oll: 'rb-oll', pll: 'rb-pll' } as const;
/** Faixa com a parte de cada fase no tempo total. */
export const ShareBar = ({ g }: { g: GroupStat[] }) => <div className="recon-bar" role="img" aria-label={g.map((x) => `${GROUP_LABEL[x.group]} ${Math.round(x.share * 100)}%`).join(', ')}>{g.map((x) => <span key={x.group} className={BAR[x.group]} style={{ flexGrow: x.share }} title={`${GROUP_LABEL[x.group]}: ${Math.round(x.share * 100)}%`} />)}</div>;
export function GroupTable({ g, full }: { g: GroupStat[]; full?: boolean }) {
  return (<table className="recon-t"><thead><tr><th>{tl`Fase`}</th><th>{tl`Tempo`}</th>{full && <><th>{tl`Reconh.`}</th><th>{tl`Execução`}</th></>}<th>{tl`Giros`}</th><th><Tps /></th>{full && <th><Etps /></th>}</tr></thead><tbody>{g.map((x) => <tr key={x.group}><td><span className={'dot ' + BAR[x.group]} />{GROUP_LABEL[x.group]}</td><td>{s2(x.ms)}</td>{full && <><td>{x.group === 'cross' ? '–' : s2(x.recog)}</td><td>{s2(x.exec)}</td></>}<td>{x.moves.toFixed(1)}</td><td>{rate(x.tps)}</td>{full && <td>{rate(x.etps)}</td>}</tr>)}</tbody></table>);
}
const lookOf = new Map<string, string>();
/** Desenho de um caso, pelo id ("oll:21"), nas cores de quem faz a cruz escolhida. */
export function CaseArt({ id, size }: { id: string; size?: number }) {
  const { set } = useApp(), down = set.cross && set.cross !== 'any' ? set.cross : 'U', c = CASES.find((x) => x.id === id); if (!c) return null;
  const key = down + id; let s = lookOf.get(key); if (!s) lookOf.set(key, (s = run(drillStart(c.alg, down), HOLD['URFDLB'.indexOf(down)]))); return <CaseIcon state={s} set={c.set} size={size} />;
}
const CaseList = ({ title, xs, onTrain }: { title: string; xs: CaseStat[]; onTrain(id: string): void }) => (<div><h4>{title}</h4>{!xs.length ? <p className="k">{tl`Nenhum caso reconhecido ainda.`}</p> : <ol className="cases-slow">{xs.slice(0, 6).map((c) => <li key={c.id}><CaseArt id={c.id} size={40} /><div><b>{c.set === 'oll' ? 'OLL ' : ''}{c.name}</b><small>{tl`${c.n}x · reconh. ${s2(c.recog)} · exec. ${s2(c.exec)}`}</small></div><span className="v">{s2(c.ms)}</span><button className="btn" onClick={() => onTrain(c.id)}>{tl`Treinar`}</button></li>)}</ol>}</div>);
/** Estatísticas do Smart Cube na sessão: fases do CFOP, casos mais lentos e pausas. Some se a sessão não tiver giros gravados. */
export function SmartCard({ list, onTrain }: { list: Solve[]; onTrain(id: string): void }) {
  const [last, setLast] = useState(100), xs = useMemo<SmartSolve[]>(() => smartSolves(list, last), [list, last]), g = useMemo(() => groupStats(xs), [xs]);
  const oll = useMemo(() => caseStats(xs, 'oll'), [xs]), pll = useMemo(() => caseStats(xs, 'pll'), [xs]);
  const stop = useMemo(() => { const p = xs.map((x) => pauses(x.moves, x.a)), n = xs.length || 1; return { n: p.reduce((a, b) => a + b.length, 0) / n, ms: p.reduce((a, b) => a + pausedMs(b), 0) / n }; }, [xs]);
  if (!list.some((s) => s.mv)) return null;
  return (<section className="card"><div className="row between"><h3>Smart Cube</h3><label className="k inline">Solves <select value={last} onChange={(e) => setLast(+e.target.value)}>{[12, 50, 100, 300, 1000].map((n) => <option key={n} value={n}>{tl`últimas ${n}`}</option>)}</select></label></div>
    {!xs.length ? <p className="k">{tl`Os giros destas solves não formam um CFOP completo.`}</p> : <>
      <p className="k">{tl`Média de ${xs.length} ${xs.length === 1 ? 'solve' : 'solves'}. Em cada uma, ${stop.n.toFixed(1)} pausas de 0,4 s ou mais, somando ${s2(stop.ms)} s parado.`}</p>
      <ShareBar g={g} /><GroupTable g={g} full />
      <div className="two"><CaseList title={tl`OLL mais lentas`} xs={oll} onTrain={onTrain} /><CaseList title={tl`PLL mais lentas`} xs={pll} onTrain={onTrain} /></div></>}
  </section>);
}
