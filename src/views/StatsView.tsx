import { useApp } from '../store/AppStore';
import { summary } from '../lib/stats';
import { metric } from '../lib/result';
import { SessionPicker } from '../panels/SessionPanel';
import { EvolutionChart } from '../components/Chart';
const RULE = { time: 'As médias descartam 5% dos melhores e dos piores tempos (no mínimo um de cada).', fm: 'Resultados em movimentos. Mo3 é a média simples de 3, a oficial do FMC; as Ao descartam o melhor e o pior.', mbf: 'Resultado em pontos (resolvidos menos não resolvidos); empate vai para o menor tempo. O Multi-Blind não tem média.' };
export function StatsView({ onBack }: { onBack(): void }) {
  const { session } = useApp(), m = metric(session.event), s = summary(session.solves, m.value, m.defs);
  const items: [string, string][] = [['Último', m.single(s.single)], ['Melhor', m.single(s.best)], ['Pior', m.single(s.worst)], ...(m.kind === 'mbf' ? [] : [['Média', m.avg(s.mean)] as [string, string]]), ...m.defs.flatMap((d): [string, string][] => [[d.label, m.avg(s.avg[d.n].now)], [`Melhor ${d.label}`, m.avg(s.avg[d.n].best)]])];
  return (<div className="narrow"><div className="row between"><h2>Estatísticas da sessão</h2><button className="btn" onClick={onBack}>Voltar ao timer</button></div>
    <p className="sub">{s.count} solves, {s.count - s.ok} DNF. {RULE[m.kind]}</p><SessionPicker />
    <div className="grid">{items.map(([k, v]) => <div key={k}><div className="k">{k}</div><div className="v">{v}</div></div>)}</div><EvolutionChart solves={session.solves} event={session.event} /></div>);
}
