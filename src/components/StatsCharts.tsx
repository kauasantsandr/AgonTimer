import { LOCALE, tl } from '../lib/i18n';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import type { Bin, PeriodPoint } from '../lib/insights';
import { busiestDay, dayKey, dayLevels, weekStart } from '../lib/insights';
/** Dica que segue o mouse dentro do gráfico. */
function useTip() {
  const box = useRef<HTMLDivElement>(null); const [tip, setTip] = useState<{ x: number; y: number; body: ReactNode } | null>(null);
  const show = (e: { clientX: number; clientY: number }, body: ReactNode) => { const r = box.current?.getBoundingClientRect(); const z = box.current?.currentCSSZoom ?? 1; /* tamanho do layout em Ajustes */ if (r) setTip({ x: (e.clientX - r.left) / z, y: (e.clientY - r.top) / z, body }); };
  const el = tip && <div className="viz-tip" style={{ left: tip.x, top: tip.y }} role="status">{tip.body}</div>;
  return { box, show, hide: () => setTip(null), el };
}
const dateLabel = (ts: number, opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short' }) => new Date(ts).toLocaleDateString(LOCALE, opts);

/** Evolução por dia ou semana: a média de cada período e a média móvel. Uma escala só; o eixo começa perto do menor valor. */
export function PeriodChart({ points, moving, k, fmt, period }: { points: PeriodPoint[]; moving: (number | null)[]; k: number; fmt(v: number): string; period: 'day' | 'week' }) {
  const t = useTip(), W = 720, H = 220, L = 52, R = 70, T = 14, B = 26; const [hover, setHover] = useState<number | null>(null);
  const vals = [...points.map((p) => p.mean), ...moving].filter((v): v is number => v != null);
  if (points.length < 2 || !vals.length) return <p className="sub">{tl`Faça solves em ao menos dois ${period === 'day' ? tl`dias` : tl`semanas`} para ver a evolução.`}</p>;
  const lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo) * 0.08 || 1, y0 = lo - pad, y1 = hi + pad;
  const X = (i: number) => L + (i * (W - L - R)) / (points.length - 1), Y = (v: number) => T + ((y1 - v) / (y1 - y0)) * (H - T - B);
  /** Uma linha por trecho contínuo: um período sem valor (só DNF) interrompe a linha em vez de ligar os vizinhos. */
  const path = (xs: (number | null)[]) => { const segs: string[][] = [[]]; xs.forEach((v, i) => { if (v == null) segs.push([]); else segs.at(-1)!.push(`${X(i)},${Y(v)}`); }); return segs.filter((x) => x.length > 1).map((x) => 'M' + x.join('L')); };
  const ticks = [y0 + pad, (y0 + y1) / 2, y1 - pad], lastM = [...moving].reverse().find((v) => v != null), lastI = moving.lastIndexOf(lastM ?? null);
  const lastP = points.at(-1)!, label = (p: PeriodPoint) => (period === 'day' ? dateLabel(p.start, { weekday: 'short', day: '2-digit', month: 'short' }) : tl`semana de ${dateLabel(p.start)}`);
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, i = Math.max(0, Math.min(points.length - 1, Math.round(((x - L) / (W - L - R)) * (points.length - 1)))), p = points[i];
    setHover(i); t.show(e, <><b>{label(p)}</b><br />{p.mean == null ? tl`só DNF` : tl`média ${fmt(p.mean)}`} · {p.count} {p.count === 1 ? 'solve' : 'solves'}{moving[i] != null && <><br />{tl`média móvel (${k}) ${fmt(moving[i]!)}`}</>}</>);
  };
  return (<div className="viz" ref={t.box}>
    <div className="viz-legend"><span><i className="sw c1" />{tl`Média do ${period === 'day' ? tl`dia` : tl`período`}`}</span><span><i className="sw c2 dash" />{tl`Média móvel de ${k} ${period === 'day' ? tl`dias` : tl`semanas`}`}</span></div>
    <svg viewBox={`0 0 ${W} ${H}`} className="viz-svg" onPointerMove={move} onPointerLeave={() => { setHover(null); t.hide(); }} role="img" aria-label={tl`Evolução por ${period === 'day' ? tl`dia` : tl`semana`}`}>
      {ticks.map((v, i) => <g key={i}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} className="gl" /><text x={L - 8} y={Y(v) + 4} textAnchor="end" className="axis">{fmt(v)}</text></g>)}
      <text x={L} y={H - 6} className="axis">{dateLabel(points[0].start)}</text><text x={W - R} y={H - 6} textAnchor="end" className="axis">{dateLabel(lastP.start)}</text>
      {hover != null && <line x1={X(hover)} x2={X(hover)} y1={T} y2={H - B} className="cross" />}
      {path(points.map((p) => p.mean)).map((d, i) => <path key={i} d={d} className="ln c1" />)}
      {points.length <= 120 && points.map((p, i) => p.mean == null ? null : <circle key={p.key} cx={X(i)} cy={Y(p.mean)} r={hover === i ? 5 : 3.5} className="dot c1" />)}
      {path(moving).map((d, i) => <path key={'m' + i} d={d} className="ln c2 dash" />)}
      {lastM != null && <text x={X(lastI) + 8} y={Y(lastM) + 4} className="lbl">{fmt(lastM)}</text>}
    </svg>{t.el}
    <details className="viz-table"><summary>{tl`Ver como tabela`}</summary><table><thead><tr><th>{period === 'day' ? tl`Dia` : tl`Semana`}</th><th>Solves</th><th>{tl`Média`}</th><th>{tl`Melhor`}</th><th>{tl`Média móvel`}</th></tr></thead>
      <tbody>{points.map((p, i) => <tr key={p.key}><td>{label(p)}</td><td>{p.count}</td><td>{p.mean == null ? 'DNF' : fmt(p.mean)}</td><td>{p.best == null ? '–' : fmt(p.best)}</td><td>{moving[i] == null ? '–' : fmt(moving[i]!)}</td></tr>).reverse()}</tbody></table></details>
  </div>);
}

/** Distribuição dos resultados válidos; os DNF aparecem à parte, sem barra. */
export function HistogramChart({ bins, dnf, fmt, unit, small }: { bins: Bin[]; dnf: number; fmt(v: number): string; unit: string; /** versão do widget */ small?: boolean }) {
  const t = useTip(), W = small ? 300 : 720, H = small ? 150 : 200, L = 8, R = 8, T = 18, B = 26;
  if (!bins.length) return <p className="sub">{tl`Ainda não há resultados válidos para a distribuição.`}</p>;
  const max = Math.max(...bins.map((b) => b.count)), bw = (W - L - R) / bins.length, total = bins.reduce((a, b) => a + b.count, 0), top = bins.findIndex((b) => b.count === max);
  return (<div className="viz" ref={t.box}>
    <svg viewBox={`0 0 ${W} ${H}`} className="viz-svg" onPointerLeave={t.hide} role="img" aria-label={tl`Distribuição dos resultados`}>
      <line x1={L} x2={W - R} y1={H - B} y2={H - B} className="gl" />
      {bins.map((b, i) => { const h = (b.count / max) * (H - T - B); return (<g key={i} onPointerMove={(e) => t.show(e, <><b>{tl`${fmt(b.from)} a ${fmt(b.to)}`}</b><br />{b.count} {b.count === 1 ? 'solve' : 'solves'} · {Math.round((b.count / total) * 100)}%</>)}>
        <rect x={L + i * bw} y={T} width={bw} height={H - T - B} fill="transparent" />
        {b.count > 0 && <path d={bar(L + i * bw + 1, H - B, bw - 2, h)} className="bar c1" />}
      </g>); })}
      <text x={L + (top + 0.5) * bw} y={H - B - (H - T - B) - 4} textAnchor="middle" className="lbl">{max}</text>
      <text x={L} y={H - 6} className="axis">{fmt(bins[0].from)}</text><text x={W - R} y={H - 6} textAnchor="end" className="axis">{fmt(bins.at(-1)!.to)}</text>
    </svg>{t.el}
    <p className="k">{tl`${total} válidos${dnf ? tl` · ${dnf} DNF fora do gráfico` : ''} · faixas de ${fmt(bins[0].to - bins[0].from)}${unit === 's' ? ' s' : ''}`}</p>
    {!small && <details className="viz-table"><summary>{tl`Ver como tabela`}</summary><table><thead><tr><th>{tl`Faixa`}</th><th>Solves</th></tr></thead><tbody>{bins.map((b, i) => <tr key={i}><td>{tl`${fmt(b.from)} a ${fmt(b.to)}`}</td><td>{b.count}</td></tr>)}</tbody></table></details>}
  </div>);
}
/** Barra com o topo arredondado (4px) e a base reta, presa ao eixo. */
function bar(x: number, base: number, w: number, h: number) { const r = Math.min(4, w / 2, h); return `M${x},${base}V${base - h + r}Q${x},${base - h} ${x + r},${base - h}H${x + w - r}Q${x + w},${base - h} ${x + w},${base - h + r}V${base}Z`; }

/** Calendário de prática: uma coluna por semana, de segunda a domingo; quanto mais solves no dia, mais forte a cor. Os limites vêm dos dias da pessoa (dayLevels), e o dia recorde tem contorno. */
export function PracticeCalendar({ days, weeks = 26, today }: { days: Map<string, number>; weeks?: number; today: number }) {
  const t = useTip(), C = 13, G = 3, TOP = 16, LEFT = 26;
  const cols = useMemo(() => {
    const first = weekStart(today); first.setDate(first.getDate() - (weeks - 1) * 7);
    return Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => { const x = new Date(first); x.setDate(x.getDate() + w * 7 + d); x.setHours(12); return x; }));
  }, [today, weeks]);
  const levels = useMemo(() => dayLevels(cols.flat().map((d) => days.get(dayKey(d.getTime())) ?? 0)), [cols, days]), top = useMemo(() => busiestDay(days)?.key, [days]);
  /** Com menos de 5 limites, os tons usados são os mais distantes entre si. */ const tone = (i: number) => Math.round(((i + 1) * 5) / levels.length), level = (n: number) => { const i = levels.filter((x) => n >= x).length; return n && i ? tone(i - 1) : 0; };
  const range = (i: number) => { const a = levels[i], b = levels[i + 1]; return b == null ? `${a}+` : b - 1 > a ? `${a}–${b - 1}` : String(a); };
  const W = LEFT + weeks * (C + G), H = TOP + 7 * (C + G);
  // Rótulo do mês na semana em que ele começa; o da 1ª coluna sai se o mês seguinte começar logo depois (os nomes se encavalariam).
  const starts = cols.map((c, w) => (w === 0 || c[0].getMonth() !== cols[w - 1][0].getMonth() ? w : -1)).filter((w) => w >= 0);
  const months = starts.filter((w, i) => !(w === 0 && starts[i + 1] != null && starts[i + 1] < 3));
  return (<div className="viz" ref={t.box}>
    <svg viewBox={`0 0 ${W} ${H}`} className="viz-svg cal" onPointerLeave={t.hide} role="img" aria-label={tl`Calendário de prática das últimas semanas`}>
      {[tl`seg`, tl`qua`, tl`sex`].map((l, i) => <text key={l} x={0} y={TOP + (i * 2) * (C + G) + C - 2} className="axis">{l}</text>)}
      {cols.map((col, w) => <g key={w}>
        {months.includes(w) && <text x={LEFT + w * (C + G)} y={10} className="axis">{col[0].toLocaleDateString(LOCALE, { month: 'short' }).replace('.', '')}</text>}
        {col.map((d, i) => { const k = dayKey(d.getTime()), n = days.get(k) ?? 0, future = d.getTime() > today + 43_200_000; return future ? null : (
          <rect key={k} x={LEFT + w * (C + G)} y={TOP + i * (C + G)} width={C} height={C} rx={3} className={`cell l${level(n)}${k === top ? ' top' : ''}`}
            onPointerMove={(e) => t.show(e, <><b>{d.toLocaleDateString(LOCALE, { weekday: 'long', day: '2-digit', month: 'long' })}</b><br />{n ? `${n} ${n === 1 ? 'solve' : 'solves'}` : tl`nenhum solve`}{k === top && <><br />{tl`Dia com mais solves`}</>}</>)} />); })}
      </g>)}
    </svg>{t.el}
    <div className="viz-legend end"><span className="k">{tl`Solves no dia:`}</span><span><i className="sw cell l0" />0</span>{levels.map((_, i) => <span key={i}><i className={`sw cell l${tone(i)}`} />{range(i)}</span>)}</div>
  </div>);
}
