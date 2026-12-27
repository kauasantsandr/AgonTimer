import { LOCALE, tl } from '../lib/i18n';
import { useMemo, useState } from 'react';
import type { Solve } from '../types';
import { useApp } from '../store/AppStore';
import { Dialog } from '../components/Dialog';
import { CopyButton } from '../components/CopyButton';
import { INF } from '../lib/format';
import { metric } from '../lib/result';
import { aoWindow, avgFacts, avgRuns, type AvgDef, type Which } from '../lib/stats';
import { SOURCE_LABEL, averageText } from '../lib/share';
const day = (ts: number) => new Date(ts).toLocaleDateString(LOCALE, { day: '2-digit', month: 'short', year: 'numeric' });
const PAGE = 100;
/** Detalhes de uma média da sessão atual (a atual, a melhor ou a que termina no solve `which`): os solves dela, os descartados e o texto para copiar. */
export function AverageDialog({ def, which, solves, onOpen, onClose }: { def: AvgDef; /** só estes solves da sessão (período do painel); padrão: todos */ solves?: Solve[]; which: Which; onOpen(id: string): void; onClose(): void }) {
  const { session } = useApp(), list = solves ?? session.solves, m = metric(session.event), n = def.n, [shown, setShown] = useState(PAGE);
  /** número de cada solve na sessão inteira */ const no = useMemo(() => new Map(session.solves.map((s, i) => [s.id, i + 1])), [session.solves]);
  const w = useMemo(() => aoWindow(list, n, which, m.value, def.mean), [list, n, which, m, def.mean]);
  const win = useMemo(() => (w ? list.slice(w.from, w.from + n) : []), [list, w, n]), f = useMemo(() => avgFacts(win, m.value, def.mean), [win, m, def.mean]);
  if (!w) return null;
  const from = win[0].ts, to = win.at(-1)!.ts, first = no.get(win[0].id), last = no.get(win.at(-1)!.id), one = m.kind === 'time' ? 1000 : 1;
  const title = which === 'best' ? `${def.label} ${tl`melhor`}` : w.from + n === list.length ? `${def.label} ${tl`atual`}` : tl`${def.label} do solve ${last}`;
  const facts: [string, string][] = [[tl`Melhor`, m.single(f.best)], [tl`Pior`, m.single(f.worst)], [tl`Média simples`, m.avg(f.mean)], [tl`Desvio padrão`, f.sd == null ? '–' : (f.sd / one).toFixed(2)]];
  return (<Dialog title={title} wide={n > 12} onClose={onClose} footer={<CopyButton primary label={tl`Copiar média`} text={averageText(win, w.value, m, def)} />}>
    <div className="avg-top">
      <div className={w.value === INF ? 'solve-t dnf' : 'solve-t'}>{m.avg(w.value)}{m.kind === 'fm' && w.value !== INF && <small> {tl`mov.`}</small>}</div>
      <p className="sub">{tl`Solves ${first} a ${last} · ${day(from) === day(to) ? day(from) : `${day(from)} a ${day(to)}`}`}</p>
    </div>
    <div className="avg-bar" data-dense={n > 40 || undefined} aria-hidden="true">{avgRuns(f).map((r) => <span key={r.at} data-k={r.kind} data-out={r.out || undefined} style={{ flexGrow: r.len }} title={r.len === 1 ? m.solve(win[r.at]) : undefined} />)}</div>
    <p className="avg-key" aria-hidden="true"><span><i data-k="best" />{tl`Melhor`}</span><span><i data-k="in" />{tl`Na média`}</span>{f.out.size > 0 && <span><i data-k="in" data-out />{tl`Descartado`}</span>}{f.values.includes(INF) && <span><i data-k="dnf" />DNF</span>}</p>
    <dl className="facts four">{facts.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
    <p className="k">{f.out.size ? tl`Entre parênteses, os ${f.out.size} descartados: os melhores e os piores não entram na conta. ` : ''}{tl`Clique em um solve para ver os detalhes.`}</p>
    <ol className="avg-list">{win.slice(0, shown).map((s, i) => { const out = f.out.has(i), src = SOURCE_LABEL[s.src ?? 'timer']; return (<li key={s.id}><button onClick={() => onOpen(s.id)} aria-label={`Solve ${no.get(s.id)}: ${m.solve(s)}${out ? tl`, descartado` : ''}`}>
      <span className="n">{no.get(s.id)}</span>
      <span className={['t', out && 'out', s.pen === 'DNF' && 'dnf'].filter(Boolean).join(' ')}>{out ? `(${m.solve(s)})` : m.solve(s)}</span>
      <span className="s" title={s.scr}>{s.scr || tl`Sem scramble`}</span>
      <span className="m">{s.c && <i title={s.c}>✎</i>}{src}</span>
    </button></li>); })}</ol>
    {win.length > shown && <button className="btn full" onClick={() => setShown(shown + PAGE)}>{tl`Mostrar mais (${win.length - shown})`}</button>}
  </Dialog>);
}
