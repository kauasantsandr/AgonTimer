import { useMemo } from 'react';
import { useApp } from '../store/AppStore';
import { Dialog } from '../components/Dialog';
import { CopyButton } from '../components/CopyButton';
import { INF, fmt, fmtAvg, fmtSolve, val } from '../lib/format';
import { aoWindow, trimmed } from '../lib/stats';
import { averageText } from '../lib/share';
const day = (ts: number) => new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
/** Detalhes de uma média da sessão atual (a atual ou a melhor): os solves dela, os descartados e o texto para copiar. */
export function AverageDialog({ n, which, onOpen, onClose }: { n: number; which: 'now' | 'best'; onOpen(id: string): void; onClose(): void }) {
  const list = useApp().session.solves, w = useMemo(() => aoWindow(list, n, which), [list, n, which]);
  const win = useMemo(() => (w ? list.slice(w.from, w.from + n) : []), [list, w, n]);
  if (!w) return null;
  const out = trimmed(win), v = win.map(val), ok = v.filter((x) => x !== INF);
  const kept = v.filter((_, i) => !out.has(i)), mean = kept.length && !kept.includes(INF) ? kept.reduce((a, b) => a + b, 0) / kept.length : null;
  const sd = mean == null ? null : Math.sqrt(kept.reduce((a, x) => a + (x - mean) ** 2, 0) / kept.length);
  const best = ok.length ? Math.min(...ok) : null, worst = v.length ? Math.max(...v) : null;
  const top = Math.max(1, ...ok), from = win[0].ts, to = win.at(-1)!.ts;
  const facts: [string, string][] = [['Melhor', fmt(best)], ['Pior', fmt(worst)], ['Média simples', fmtAvg(ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null)], ['Desvio padrão', sd == null ? '–' : (sd / 1000).toFixed(2)]];
  return (<Dialog title={`Ao${n} ${which === 'now' ? 'atual' : 'melhor'}`} wide={n > 12} onClose={onClose} footer={<CopyButton primary label="Copiar média" text={averageText(win, w.value)} />}>
    <div className="avg-top">
      <div className={w.value === INF ? 'solve-t dnf' : 'solve-t'}>{fmtAvg(w.value)}</div>
      <p className="sub">Solves {w.from + 1} a {w.from + n} · {day(from) === day(to) ? day(from) : `${day(from)} a ${day(to)}`}</p>
    </div>
    <div className="avg-bars" aria-hidden="true">{v.map((x, i) => <span key={win[i].id} data-out={out.has(i) || undefined} data-dnf={x === INF || undefined} data-best={x === best || undefined} style={{ height: x === INF ? '100%' : `${Math.max(8, (x / top) * 100)}%` }} />)}</div>
    <dl className="facts four">{facts.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
    <p className="k">Entre parênteses, os {out.size} descartados pela regra da WCA. Clique em um solve para ver os detalhes.</p>
    <ol className="avg-list">{win.map((s, i) => (<li key={s.id}><button onClick={() => onOpen(s.id)} aria-label={`Solve ${w.from + i + 1}: ${fmtSolve(s)}${out.has(i) ? ', descartado' : ''}`}>
      <span className="n">{w.from + i + 1}</span>
      <span className={['t', out.has(i) && 'out', s.pen === 'DNF' && 'dnf'].filter(Boolean).join(' ')}>{out.has(i) ? `(${fmtSolve(s)})` : fmtSolve(s)}</span>
      <span className="s" title={s.scr}>{s.scr || 'Sem scramble'}</span>
      <span className="m">{s.mv && <span className="tag">Smart</span>}{s.c && <i title={s.c}>✎</i>}</span>
    </button></li>))}</ol>
  </Dialog>);
}
