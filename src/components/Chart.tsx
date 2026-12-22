import type { Solve } from '../types';
import { aoSeries } from '../lib/stats';
import { metric } from '../lib/result';
/** Evolução da sessão: cada resultado e as duas primeiras médias da modalidade (Ao5 e Ao12; no FMC, Mo3 e Ao5). No Multi-Blind, os pontos. */
export function EvolutionChart({ solves, event }: { solves: Solve[]; event: string }) {
  const m = metric(event), v = solves.map(m.chart), ok = v.filter((x): x is number => x != null);
  if (solves.length < 2) return <p className="sub">Faça ao menos 2 solves para ver o gráfico.</p>;
  if (!ok.length) return <p className="sub">Só há DNF nesta sessão: ainda não há resultados para o gráfico.</p>;
  const W = 700, H = 200, dots = solves.length <= 300, k = m.kind === 'time' ? 1000 : 1;
  const mx = ok.reduce((a, b) => Math.max(a, b)), mn = ok.reduce((a, b) => Math.min(a, b)), X = (i: number) => 20 + (i * (W - 40)) / (solves.length - 1), Y = (x: number) => H - 20 - ((x - mn) / (mx - mn || 1)) * (H - 40);
  const pts = (a: (number | null)[], div = 1) => a.map((x, i) => (x == null || x === Infinity ? '' : `${X(i)},${Y(x / div)}`)).filter(Boolean).join(' ');
  const [d1, d2] = m.defs, s1 = d1 ? aoSeries(solves, d1.n, m.value, d1.mean) : [], s2 = d2 ? aoSeries(solves, d2.n, m.value, d2.mean) : [];
  const num = (x: number) => (m.kind === 'time' ? x.toFixed(2) + 's' : `${+x.toFixed(2)} ${m.unit}`);
  return (<div style={{ overflowX: 'auto' }}><svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth: 320 }}>
    <polyline fill="none" stroke="var(--line)" strokeWidth="1.5" points={pts(v)} />
    {dots && v.map((x, i) => x == null ? null : <circle key={i} cx={X(i)} cy={Y(x)} r="3" fill="var(--mut)" />)}
    {d1 && <polyline fill="none" stroke="var(--ac)" strokeWidth="2" points={pts(s1, k)} />}{d2 && <polyline fill="none" stroke="var(--ok)" strokeWidth="2" points={pts(s2, k)} />}
    <text x="20" y="14" fill="var(--mut)" fontSize="11">cinza: {m.kind === 'mbf' ? 'pontos' : 'solves'}{d1 ? ` · azul: ${d1.label}` : ''}{d2 ? ` · verde: ${d2.label}` : ''} · {num(mn)}–{num(mx)}</text></svg></div>);
}
