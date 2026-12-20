import type { Solve } from '../types';
import { INF, val } from '../lib/format';
import { aoSeries } from '../lib/stats';
export function EvolutionChart({ solves }: { solves: Solve[] }) {
  if (solves.length < 2) return <p className="sub">Faça ao menos 2 solves para ver o gráfico.</p>;
  if (solves.every((s) => s.pen === 'DNF')) return <p className="sub">Só há DNF nesta sessão: ainda não há tempos para o gráfico.</p>;
  const W = 700, H = 200, v = solves.map((s) => { const x = val(s); return x === INF ? null : x / 1000; }), ok = v.filter((x): x is number => x != null);
  const dots = solves.length <= 300;
  const mx = ok.reduce((a, b) => Math.max(a, b)), mn = ok.reduce((a, b) => Math.min(a, b)), X = (i: number) => 20 + (i * (W - 40)) / (solves.length - 1), Y = (x: number) => H - 20 - ((x - mn) / (mx - mn || 1)) * (H - 40);
  const pts = (a: (number | null)[], k = 1) => a.map((x, i) => (x == null || x === INF ? '' : `${X(i)},${Y(x / k)}`)).filter(Boolean).join(' ');
  const a5 = aoSeries(solves, 5), a12 = aoSeries(solves, 12);
  return (<div style={{ overflowX: 'auto' }}><svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', minWidth: 320 }}>
    <polyline fill="none" stroke="var(--line)" strokeWidth="1.5" points={pts(v)} />
    {dots && v.map((x, i) => x == null ? null : <circle key={i} cx={X(i)} cy={Y(x)} r="3" fill="var(--mut)" />)}
    <polyline fill="none" stroke="var(--ac)" strokeWidth="2" points={pts(a5, 1000)} /><polyline fill="none" stroke="var(--ok)" strokeWidth="2" points={pts(a12, 1000)} />
    <text x="20" y="14" fill="var(--mut)" fontSize="11">cinza: solves · azul: Ao5 · verde: Ao12 · {mn.toFixed(2)}s–{mx.toFixed(2)}s</text></svg></div>);
}
