import { useMemo, useState } from 'react';
import { Reconstruction, reconText } from './Reconstruction';
import { useApp } from '../store/AppStore';
import { Ask, Dialog, askDelete } from '../components/Dialog';
import { fmt } from '../lib/format';
import { metric, mbfPoints, FM_MAX, type Metric } from '../lib/result';
import type { Solve } from '../types';
import { ao } from '../lib/stats';
import { parseTime } from '../lib/parseTime';
import { decodeMoves } from '../lib/moves';
import { reconShareText, solveText } from '../lib/share';
import { ScrambleDraw } from '../components/ScrambleDraw';
import { CopyButton } from '../components/CopyButton';
import { TAGS, TAG_MAX, addTag, usedTags } from '../lib/filter';
/** Corrige o resultado: tempo; no FMC, os movimentos; no Multi-Blind, resolvidos, tentados e tempo. */
function ResultEdit({ s, m }: { s: Solve; m: Metric }) {
  const a = useApp(); const [text, setText] = useState(fmt(s.t)); const [fm, setFm] = useState(String(s.fm ?? '')); const [ok, setOk] = useState(String(s.mb?.[0] ?? '')); const [tried, setTried] = useState(String(s.mb?.[1] ?? ''));
  const parsed = parseTime(text);
  if (m.kind === 'fm') {
    const n = Number(fm), valid = Number.isInteger(n) && n > 0 && n <= FM_MAX, changed = n !== s.fm;
    return (<form className="field" onSubmit={(e) => { e.preventDefault(); if (valid && changed) a.patchSolve(s.id, { fm: n }); }}>
      <label htmlFor="solve-fm">Movimentos</label>
      <div className="row"><input id="solve-fm" inputMode="numeric" autoComplete="off" value={fm} onChange={(e) => setFm(e.target.value)} /><button className="btn" disabled={!valid || !changed}>Salvar</button></div>
    </form>);
  }
  if (m.kind === 'mbf') {
    const o = Number(ok), t = Number(tried), valid = Number.isInteger(o) && Number.isInteger(t) && t >= 2 && o >= 0 && o <= t && parsed != null;
    const changed = o !== s.mb?.[0] || t !== s.mb?.[1] || parsed !== s.t;
    return (<form className="field" onSubmit={(e) => { e.preventDefault(); if (valid && changed) { a.patchSolve(s.id, { mb: [o, t], t: parsed! }); setText(fmt(parsed!)); } }}>
      <span>Resolvidos / tentados e tempo</span>
      <div className="row"><input aria-label="Resolvidos" className="num" inputMode="numeric" value={ok} onChange={(e) => setOk(e.target.value)} /> / <input aria-label="Tentados" className="num" inputMode="numeric" value={tried} onChange={(e) => setTried(e.target.value)} />
        <input aria-label="Tempo" inputMode="decimal" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn" disabled={!valid || !changed}>Salvar</button></div>
    </form>);
  }
  const changed = text !== fmt(s.t);
  return (<form className="field" onSubmit={(e) => { e.preventDefault(); if (parsed != null && changed) { a.patchSolve(s.id, { t: parsed }); setText(fmt(parsed)); } }}>
    <label htmlFor="solve-time">Tempo sem penalidade</label>
    <div className="row"><input id="solve-time" inputMode="decimal" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn" disabled={parsed == null || !changed}>Salvar tempo</button></div>
  </form>);
}
/** Tags do solve: as escolhidas, para tirar com um clique, e as sugestões. */
function TagEdit({ s, list }: { s: Solve; list: Solve[] }) {
  const a = useApp(), [text, setText] = useState(''), now = s.tags ?? [], more = [...new Set([...usedTags(list), ...TAGS])].filter((t) => !now.includes(t)).slice(0, 8);
  const save = (tags: string[]) => a.patchSolve(s.id, { tags: tags.length ? tags : undefined });
  return (<form className="field" onSubmit={(e) => { e.preventDefault(); save(addTag(now, text)); setText(''); }}>
    <label htmlFor="solve-tag">Tags</label>
    {now.length > 0 && <div className="row tight">{now.map((t) => <button type="button" key={t} className="tag on" aria-label={`Tirar a tag ${t}`} onClick={() => save(now.filter((x) => x !== t))}>{t} ✕</button>)}</div>}
    <div className="row tight">{more.map((t) => <button type="button" key={t} className="tag" aria-label={`Marcar com ${t}`} onClick={() => save(addTag(now, t))}>+ {t}</button>)}</div>
    <div className="row"><input id="solve-tag" maxLength={TAG_MAX} placeholder="Criar uma tag" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn" disabled={!text.trim()}>Adicionar</button></div>
  </form>);
}
const SRC = { timer: 'Cronômetro', manual: 'Tempo digitado', 'gan-timer': 'Smart Timer', 'smart-cube': 'Smart Cube', 'cable-timer': 'Timer com cabo' };
/** Detalhes e edição de um solve da sessão atual. */
export function SolveDialog({ id, onClose }: { id: string; onClose(): void }) {
  const a = useApp(), list = a.session.solves, i = list.findIndex((s) => s.id === id), s = list[i];
  const [note, setNote] = useState(s?.c ?? ''), [del, setDel] = useState(false); const m = metric(a.session.event);
  const moves = useMemo(() => decodeMoves(s?.mv), [s?.mv]);
  const recon = useMemo(() => (s && moves.length ? reconText(s, moves) : null), [s, moves]);
  if (!s) return null;
  const upTo = list.slice(Math.max(0, i - 99), i + 1);
  const close = () => { if (note !== s.c) a.patchSolve(id, { c: note }); onClose(); };
  const smart = moves.length > 0;
  const footer = (<>{smart && <CopyButton label="Copiar com reconstrução" text={recon == null ? null : reconShareText(s, recon)} />}<CopyButton primary label={m.kind === 'time' ? 'Copiar tempo' : 'Copiar resultado'} text={solveText(s, m)} /></>);
  return (<Dialog title={`Solve ${i + 1}`} wide={smart} onClose={close} footer={footer}>
    <div className="solve-t">{m.solve(s)}{m.kind === 'fm' && s.fm != null && s.pen !== 'DNF' && <small> movimentos</small>}</div>
    <div className="row">
      <div className="seg" role="group" aria-label="Penalidade">{(m.kind === 'time' ? [[0, 'Sem penalidade'], [2, '+2'], ['DNF', 'DNF']] as const : [[0, 'Sem penalidade'], ['DNF', 'DNF']] as const).map(([p, l]) => <button key={l} className={s.pen === p ? 'on' : ''} aria-pressed={s.pen === p} onClick={() => a.patchSolve(id, { pen: p })}>{l}</button>)}</div>
      <button className="btn danger" onClick={() => setDel(true)}>Excluir</button>
      {del && <Ask q={askDelete(m.solve(s), () => { a.removeSolve(id); onClose(); })} onClose={() => setDel(false)} />}
    </div>
    <ResultEdit key={s.id} s={s} m={m} />
    <div className="field"><label htmlFor="solve-note">Comentário</label><input id="solve-note" className="full" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => { if (note !== s.c) a.patchSolve(id, { c: note }); }} /></div>
    <TagEdit s={s} list={list} />
    <div className="field"><span>Scramble</span><div className="mono wrap lines">{s.scr || 'Não registrado'}</div>
      {s.sol && <><span>Solução</span><div className="mono wrap">{s.sol}</div></>}
      {!smart && s.scr && <ScrambleDraw event={a.session.event} scramble={s.scr} height={200} />}</div>
    <dl className="facts">
      {m.defs.slice(0, 2).map((d) => <div key={d.n}><dt>{d.label}</dt><dd>{m.avg(ao(upTo, d.n, m.value, d.mean))}</dd></div>)}
      {m.kind === 'mbf' && s.mb && <div><dt>Pontos</dt><dd>{mbfPoints(...s.mb)}</dd></div>}
      {m.kind === 'fm' && s.t > 0 && <div><dt>Tempo usado</dt><dd>{fmt(s.t)}</dd></div>}
      <div><dt>Medido por</dt><dd>{SRC[s.src ?? 'timer']}</dd></div><div><dt>Data</dt><dd>{new Date(s.ts).toLocaleString('pt-BR')}</dd></div>
      {smart && <div><dt>Movimentos</dt><dd>{moves.length}{s.t > 0 ? ` · ${(moves.length / (s.t / 1000)).toFixed(2)} por segundo` : ''}</dd></div>}
    </dl>
    {smart && <Reconstruction solve={s} moves={moves} />}
  </Dialog>);
}
