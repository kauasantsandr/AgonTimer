import { useApp } from '../store/AppStore';
import { summary } from '../lib/stats';
import { fmt } from '../lib/format';
import { SessionBar } from '../components/SessionBar';
import { EvolutionChart } from '../components/Chart';
export function StatsView() {
  const { session } = useApp(); const s = summary(session.solves);
  const items: [string, number | null][] = [['Single', s.single], ['Best', s.best], ['Worst', s.worst], ['Mean', s.mean], ['Ao5', s.ao5], ['Ao12', s.ao12], ['Ao50', s.ao50], ['Ao100', s.ao100]];
  return (<><h2>Estatísticas</h2><p className="sub">Calculadas a partir dos solves da sessão.</p><SessionBar />
    <div className="grid">{items.map(([k, v]) => <div key={k}><div className="k">{k}</div><div className="v">{fmt(v)}</div></div>)}</div><EvolutionChart solves={session.solves} /></>);
}
