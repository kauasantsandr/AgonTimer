import { useApp } from '../store/AppStore';
import { AVERAGES, summary } from '../lib/stats';
import { fmt, fmtAvg } from '../lib/format';
import { SessionPicker } from '../panels/SessionPanel';
import { EvolutionChart } from '../components/Chart';
export function StatsView({ onBack }: { onBack(): void }) {
  const { session } = useApp(); const s = summary(session.solves);
  const items: [string, string][] = [['Último', fmt(s.single)], ['Melhor', fmt(s.best)], ['Pior', fmt(s.worst)], ['Média', fmtAvg(s.mean)], ...AVERAGES.flatMap((n): [string, string][] => [[`Ao${n}`, fmtAvg(s.avg[n].now)], [`Melhor Ao${n}`, fmtAvg(s.avg[n].best)]])];
  return (<div className="narrow"><div className="row between"><h2>Estatísticas da sessão</h2><button className="btn" onClick={onBack}>Voltar ao timer</button></div>
    <p className="sub">{s.count} solves, {s.count - s.ok} DNF. As médias descartam 5% dos melhores e dos piores tempos (no mínimo um de cada).</p><SessionPicker />
    <div className="grid">{items.map(([k, v]) => <div key={k}><div className="k">{k}</div><div className="v">{v}</div></div>)}</div><EvolutionChart solves={session.solves} /></div>);
}
