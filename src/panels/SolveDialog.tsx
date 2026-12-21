import { useMemo, useState } from 'react';
import { Reconstruction, reconText } from './Reconstruction';
import { useApp } from '../store/AppStore';
import { Dialog } from '../components/Dialog';
import { fmt, fmtAvg, fmtSolve } from '../lib/format';
import { ao } from '../lib/stats';
import { parseTime } from '../lib/parseTime';
import { decodeMoves } from '../lib/moves';
import { reconShareText, solveText } from '../lib/share';
import { ScrambleDraw } from '../components/ScrambleDraw';
import { CopyButton } from '../components/CopyButton';
const SRC = { timer: 'Teclado ou toque', manual: 'Tempo digitado', 'gan-timer': 'Smart Timer', 'smart-cube': 'Smart Cube' };
/** Detalhes e edição de um solve da sessão atual. */
export function SolveDialog({ id, onClose }: { id: string; onClose(): void }) {
  const a = useApp(), list = a.session.solves, i = list.findIndex((s) => s.id === id), s = list[i];
  const [text, setText] = useState(s ? fmt(s.t) : ''); const [note, setNote] = useState(s?.c ?? '');
  const moves = useMemo(() => decodeMoves(s?.mv), [s?.mv]);
  const recon = useMemo(() => (s && moves.length ? reconText(s, moves) : null), [s, moves]);
  if (!s) return null;
  const parsed = parseTime(text), changed = text !== fmt(s.t), upTo = list.slice(Math.max(0, i - 99), i + 1);
  const close = () => { if (note !== s.c) a.patchSolve(id, { c: note }); onClose(); };
  const smart = moves.length > 0;
  const footer = (<>{smart && <CopyButton label="Copiar com reconstrução" text={recon == null ? null : reconShareText(s, recon)} />}<CopyButton primary label="Copiar tempo" text={solveText(s)} /></>);
  return (<Dialog title={`Solve ${i + 1}`} wide={smart} onClose={close} footer={footer}>
    <div className="solve-t">{fmtSolve(s)}</div>
    <div className="row">
      <div className="seg" role="group" aria-label="Penalidade">{([[0, 'Sem penalidade'], [2, '+2'], ['DNF', 'DNF']] as const).map(([p, l]) => <button key={l} className={s.pen === p ? 'on' : ''} aria-pressed={s.pen === p} onClick={() => a.patchSolve(id, { pen: p })}>{l}</button>)}</div>
      <button className="btn danger" onClick={() => { a.removeSolve(id); onClose(); }}>Excluir</button>
    </div>
    <form className="field" onSubmit={(e) => { e.preventDefault(); if (parsed != null && changed) { a.patchSolve(id, { t: parsed }); setText(fmt(parsed)); } }}>
      <label htmlFor="solve-time">Tempo sem penalidade</label>
      <div className="row"><input id="solve-time" inputMode="decimal" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn" disabled={parsed == null || !changed}>Salvar tempo</button></div>
    </form>
    <div className="field"><label htmlFor="solve-note">Comentário</label><input id="solve-note" className="full" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => { if (note !== s.c) a.patchSolve(id, { c: note }); }} /></div>
    <div className="field"><span>Scramble</span><div className="mono wrap">{s.scr || 'Não registrado'}</div>
      {!smart && s.scr && <ScrambleDraw event={a.session.event} scramble={s.scr} height={200} />}</div>
    <dl className="facts">
      <div><dt>Ao5</dt><dd>{fmtAvg(ao(upTo, 5))}</dd></div><div><dt>Ao12</dt><dd>{fmtAvg(ao(upTo, 12))}</dd></div>
      <div><dt>Medido por</dt><dd>{SRC[s.src ?? 'timer']}</dd></div><div><dt>Data</dt><dd>{new Date(s.ts).toLocaleString('pt-BR')}</dd></div>
      {smart && <div><dt>Movimentos</dt><dd>{moves.length}{s.t > 0 ? ` · ${(moves.length / (s.t / 1000)).toFixed(2)} por segundo` : ''}</dd></div>}
    </dl>
    {smart && <Reconstruction solve={s} moves={moves} />}
  </Dialog>);
}
