import { tl } from '../lib/i18n';
import type { Solve } from '../types';
import { aoSeries } from '../lib/stats';
import { metric } from '../lib/result';
/** Evolução da sessão: cada resultado e as duas primeiras médias da modalidade (Ao5 e Ao12; no FMC, Mo3 e Ao5). No Multi-Blind, os pontos. */
export function EvolutionChart({ solves, event, last }: { solves: Solve[]; event: string; /** só os últimos: usado no widget */ last?: number }) {
  const m = metric(event), cut = last ? Math.max(0, solves.length - last) : 0, v = solves.slice(cut).map(m.chart), ok = v.filter((x): x is number => x != null);
  if (v.length < 2) return <p className="sub">{tl`Faça ao menos 2 solves para ver o gráfico.`}</p>;
  if (!ok.length) return <p className="sub">{tl`Só há DNF nesta sessão: ainda não há resultados para o gráfico.`}</p>;
  const W = last ? 300 : 860, H = last ? 140 : 250, L = last ? 38 : 46, dots = v.length <= 300, k = m.kind === 'time' ? 1000 : 1;
  const mx = ok.reduce((a, b) => Math.max(a, b)), mn = ok.reduce((a, b) => Math.min(a, b)), X = (i: number) => L + (i * (W - L - 8)) / (v.length - 1), Y = (x: number) => H - 12 - ((x - mn) / (mx - mn || 1)) * (H - 24);
  const pts = (a: (number | null)[], div = 1) => a.map((x, i) => (x == null || x === Infinity ? '' : `${X(i).toFixed(1)},${Y(x / div).toFixed(1)}`)).filter(Boolean).join(' ');
  const [d1, d2] = m.defs, avg = (d: typeof d1 | undefined) => (d ? aoSeries(solves, d.n, m.value, d.mean).slice(cut) : []), s1 = avg(d1), s2 = avg(d2);
  const num = (x: number) => (m.kind === 'time' ? x.toFixed(last ? 1 : 2) : String(+x.toFixed(1)));
  return (<div className="viz"><div className="viz-legend"><span><i className="sw c0" />{m.kind === 'mbf' ? tl`Pontos` : 'Solves'}</span>{d1 && <span><i className="sw c1" />{d1.label}</span>}{d2 && <span><i className="sw c2" />{d2.label}</span>}</div>
    <svg viewBox={`0 0 ${W} ${H}`} className="viz-svg" role="img" aria-label={tl`Evolução por solve`}>
      {[mx, (mx + mn) / 2, mn].slice(0, mx === mn ? 1 : 3).map((x) => <g key={x}><line x1={L} x2={W - 8} y1={Y(x)} y2={Y(x)} className="gl" /><text x={L - 6} y={Y(x) + 4} textAnchor="end" className="axis">{num(x)}</text></g>)}
      <polyline className="ln c0" points={pts(v)} />{dots && v.map((x, i) => (x == null ? null : <circle key={i} cx={X(i)} cy={Y(x)} r={last ? 2 : 3} className="pt" />))}
      {d1 && <polyline className="ln c1" points={pts(s1, k)} />}{d2 && <polyline className="ln c2" points={pts(s2, k)} />}</svg></div>);
}
