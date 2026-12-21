import { useEffect, useMemo, useRef, useState } from 'react';
import type { Solve } from '../types';
import type { TimedMove } from '../cube/training';
import { SOLVED, applyAlg, applyMove } from '../cube/facelets';
import { STAGE_LABEL, analyze, startState } from '../cube/cfop';
import { CubeView } from '../cube/CubeView';
import { fmt } from '../lib/format';
const COLOR: Record<string, string> = { U: 'branca', D: 'amarela', F: 'verde', B: 'azul', R: 'vermelha', L: 'laranja' };
const SPEEDS = [0.25, 0.5, 1, 2];
const sec = (ms: number) => (ms / 1000).toFixed(2);
/** Estado antes do 1º giro. Solves antigos não o guardam: resolvido sem penalidade = giros desfeitos a partir do cubo resolvido. */
export const startOf = (s: Solve, moves: TimedMove[]) => s.f0 ?? (s.pen === 0 ? startState(SOLVED, moves) : applyAlg(SOLVED, s.scr) ?? SOLVED);
/** Reconstrução CFOP de um solve com Smart Cube: fases, casos, reconhecimento, execução, TPS e replay. */
export function Reconstruction({ solve, moves }: { solve: Solve; moves: TimedMove[] }) {
  const start = useMemo(() => startOf(solve, moves), [solve, moves]);
  const a = useMemo(() => analyze(start, moves), [start, moves]);
  const states = useMemo(() => { const out = [start]; for (const m of moves) out.push(applyMove(out.at(-1)!, m.m) ?? out.at(-1)!); return out; }, [start, moves]);
  if (!a) return <p className="status">Os giros deste solve não puderam ser analisados.</p>;
  const total = moves.at(-1)?.t ?? 0, secs = solve.t / 1000, text = textOf(a);
  return (<section className="recon">
    <dl className="facts">
      <div><dt>Cruz</dt><dd>{COLOR[a.cross]}</dd></div>
      <div><dt>Giros</dt><dd>{a.moves}</dd></div>
      <div><dt>TPS</dt><dd>{secs > 0 ? (a.moves / secs).toFixed(2) : '–'}</dd></div>
      <div><dt>OLL · PLL</dt><dd>{caseName(a.stages.find((s) => s.key === 'oll')?.case)} · {caseName(a.stages.find((s) => s.key === 'pll')?.case)}</dd></div>
    </dl>
    {total > 0 && <div className="recon-bar" aria-label="Linha do tempo das fases">{a.stages.map((s) => <span key={s.key} className={'rb-' + s.key} style={{ flexGrow: s.to - s.from }} title={`${STAGE_LABEL[s.key]}: ${sec(s.to - s.from)} s (reconhecimento ${sec(s.recog)} s)`}>
      {s.recog > 0 && <i style={{ width: `${(s.recog / Math.max(1, s.to - s.from)) * 100}%` }} />}</span>)}</div>}
    <table className="recon-t">
      <thead><tr><th>Fase</th><th>Caso</th><th>Giros</th><th>Tempo</th><th>Reconh.</th><th>Execução</th><th>TPS</th></tr></thead>
      <tbody>{a.stages.map((s) => <tr key={s.key}>
        <td><span className={'dot rb-' + s.key} />{STAGE_LABEL[s.key]}</td><td>{s.key === 'oll' || s.key === 'pll' ? caseName(s.case) : ''}</td>
        <td>{s.moves.length}</td><td>{sec(s.to - s.from)}</td><td>{sec(s.recog)}</td><td>{sec(s.exec)}</td><td>{s.tps ? s.tps.toFixed(2) : '–'}</td>
      </tr>)}</tbody>
    </table>
    {!a.complete && <p className="status">O cubo não terminou resolvido: as fases param na última concluída.</p>}
    <details><summary>Reconstrução em texto</summary>
      <pre className="mono wrap recon-txt">{text}</pre>
    </details>
    <Replay states={states} moves={moves} />
  </section>);
}
type Analysis = NonNullable<ReturnType<typeof analyze>>;
const textOf = (a: Analysis) => [a.hold && `${a.hold} // cruz ${COLOR[a.cross]} embaixo`, ...a.stages.map((s) => `${s.moves.join(' ')} // ${STAGE_LABEL[s.key]}${s.case && s.case !== 'skip' ? ` (${s.case})` : s.case === 'skip' ? ' (pulou)' : ''}`)].filter(Boolean).join('\n');
/** Reconstrução em texto, uma fase por linha; null se os giros não puderem ser analisados. */
export function reconText(solve: Solve, moves: TimedMove[]): string | null { const a = analyze(startOf(solve, moves), moves); return a ? textOf(a) : null; }
export const caseName = (c?: string | null) => (c === 'skip' ? 'pulou' : c ? c : c === null ? '?' : '–');
/** Replay no tempo real dos giros, com velocidade ajustável. Só troca o estado a cada giro. */
function Replay({ states, moves }: { states: string[]; moves: TimedMove[] }) {
  const [i, setI] = useState(0), [play, setPlay] = useState(false), [speed, setSpeed] = useState(1);
  const clock = useRef({ base: 0, from: 0 });
  useEffect(() => {
    if (!play) return;
    clock.current = { base: performance.now(), from: i ? moves[i - 1].t : 0 };
    let raf = 0;
    const tick = (now: number) => {
      const t = clock.current.from + (now - clock.current.base) * speed;
      let k = i; while (k < moves.length && moves[k].t <= t) k++;
      setI((x) => (x === k ? x : k));
      if (k >= moves.length) { setPlay(false); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [play, speed]); // eslint-disable-line
  const at = i ? moves[i - 1].t : 0;
  return (<div className="replay">
    <CubeView facelets={states[i]} height={240} zoom={false} />
    <div className="row center">
      <button className="btn" onClick={() => { setPlay(false); setI(0); }} aria-label="Início">⏮</button>
      <button className="btn" onClick={() => { setPlay(false); setI((x) => Math.max(0, x - 1)); }} aria-label="Giro anterior">◀</button>
      <button className="btn" onClick={() => { if (i >= moves.length) setI(0); setPlay((p) => !p); }}>{play ? 'Pausar' : 'Reproduzir'}</button>
      <button className="btn" onClick={() => { setPlay(false); setI((x) => Math.min(moves.length, x + 1)); }} aria-label="Próximo giro">▶</button>
      <div className="seg" role="group" aria-label="Velocidade">{SPEEDS.map((v) => <button key={v} className={speed === v ? 'on' : ''} aria-pressed={speed === v} onClick={() => setSpeed(v)}>{v}x</button>)}</div>
    </div>
    <input type="range" className="full" min={0} max={moves.length} value={i} aria-label="Posição no replay" onChange={(e) => { setPlay(false); setI(+e.target.value); }} />
    <div className="status mono">{i ? `${i}/${moves.length} · ${moves[i - 1].m} · ${fmt(at)}` : `0/${moves.length}`}</div>
  </div>);
}
