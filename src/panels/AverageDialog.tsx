import { LOCALE, tl } from '../lib/i18n';
import { useMemo } from 'react';
import { useApp } from '../store/AppStore';
import { Dialog } from '../components/Dialog';
import { CopyButton } from '../components/CopyButton';
import { INF } from '../lib/format';
import { metric } from '../lib/result';
import { aoWindow, trimmed, type AvgDef } from '../lib/stats';
import { averageText } from '../lib/share';
const day = (ts: number) => new Date(ts).toLocaleDateString(LOCALE, { day: '2-digit', month: 'short' });
/** Detalhes de uma média da sessão atual (a atual ou a melhor): os solves dela, os descartados e o texto para copiar. */
export function AverageDialog({ def, which, onOpen, onClose }: { def: AvgDef; which: 'now' | 'best'; onOpen(id: string): void; onClose(): void }) {
  const { session } = useApp(), list = session.solves, m = metric(session.event), n = def.n;
  const w = useMemo(() => aoWindow(list, n, which, m.value, def.mean), [list, n, which, m, def.mean]);
  const win = useMemo(() => (w ? list.slice(w.from, w.from + n) : []), [list, w, n]);
  if (!w) return null;
  const out = trimmed(win, m.value, def.mean), v = win.map(m.value), ok = v.filter((x) => x !== INF);
  const kept = v.filter((_, i) => !out.has(i)), mean = kept.length && !kept.includes(INF) ? kept.reduce((a, b) => a + b, 0) / kept.length : null;
  const sd = mean == null ? null : Math.sqrt(kept.reduce((a, x) => a + (x - mean) ** 2, 0) / kept.length);
  const best = ok.length ? Math.min(...ok) : null, worst = v.length ? Math.max(...v) : null;
  const top = Math.max(1, ...ok), from = win[0].ts, to = win.at(-1)!.ts;
  const facts: [string, string][] = [[tl`Melhor`, m.single(best)], [tl`Pior`, m.single(worst)], ...(def.mean ? [] : [[tl`Média simples`, m.avg(ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null)] as [string, string]]), [tl`Desvio padrão`, sd == null ? '–' : (m.kind === 'time' ? sd / 1000 : sd).toFixed(2)]];
  return (<Dialog title={`${def.label} ${which === 'now' ? tl`atual` : tl`melhor`}`} wide={n > 12} onClose={onClose} footer={<CopyButton primary label={tl`Copiar média`} text={averageText(win, w.value, m, def)} />}>
    <div className="avg-top">
      <div className={w.value === INF ? 'solve-t dnf' : 'solve-t'}>{m.avg(w.value)}{m.kind === 'fm' && w.value !== INF && <small> {tl`mov.`}</small>}</div>
      <p className="sub">{tl`Solves ${w.from + 1} a ${w.from + n} · ${day(from) === day(to) ? day(from) : `${day(from)} a ${day(to)}`}`}</p>
    </div>
    <div className="avg-bars" aria-hidden="true">{v.map((x, i) => <span key={win[i].id} data-out={out.has(i) || undefined} data-dnf={x === INF || undefined} data-best={x === best || undefined} style={{ height: x === INF ? '100%' : `${Math.max(8, (x / top) * 100)}%` }} />)}</div>
    <dl className={def.mean ? 'facts' : 'facts four'}>{facts.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
    <p className="k">{tl`${out.size ? tl`Entre parênteses, os ${out.size} descartados pela regra da WCA. ` : ''}Clique em um solve para ver os detalhes.`}</p>
    <ol className="avg-list">{win.map((s, i) => (<li key={s.id}><button onClick={() => onOpen(s.id)} aria-label={`Solve ${w.from + i + 1}: ${m.solve(s)}${out.has(i) ? tl`, descartado` : ''}`}>
      <span className="n">{w.from + i + 1}</span>
      <span className={['t', out.has(i) && 'out', s.pen === 'DNF' && 'dnf'].filter(Boolean).join(' ')}>{out.has(i) ? `(${m.solve(s)})` : m.solve(s)}</span>
      <span className="s" title={s.scr}>{s.scr || tl`Sem scramble`}</span>
      <span className="m">{s.mv && <span className="tag">Smart</span>}{s.c && <i title={s.c}>✎</i>}</span>
    </button></li>))}</ol>
  </Dialog>);
}
