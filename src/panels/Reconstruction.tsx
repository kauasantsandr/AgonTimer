import { tl } from '../lib/i18n';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Solve } from '../types';
import type { TimedMove } from '../cube/training';
import { applyMove } from '../cube/facelets';
import { STAGE_LABEL, TECH_ABOUT, TECH_LABEL, analyze, etpsOf, perSecond, rate, stepNames, turnCount } from '../cube/cfop';
import { pausedMs, pauses, startOf, tpsSeries } from '../lib/smartStats';
import { CubeView, poseSource } from '../cube/CubeView';
import { LEAD } from '../cube/gyroTrack';
import { fixedOrientation, orientationOf, seenAlg, seenMoves, type Orientation } from '../cube/orient';
import { rotation } from '../cube/rots';
import { useApp } from '../store/AppStore';
import { fmt, fmtSolve } from '../lib/format';
import { Etps, Tps } from '../components/SmartStats';
import { GifMaker } from './GifMaker';
export const COLOR: Record<string, string> = { U: tl`branca`, D: tl`amarela`, F: tl`verde`, B: tl`azul`, R: tl`vermelha`, L: tl`laranja` };
/** As mesmas cores das fases no CSS (.rb-*). */
const TINT: Record<string, string> = { cross: '#7c8cff', p1: '#3ddc97', p2: '#2fbf82', p3: '#24a36e', p4: '#1a875a', oll: '#ffc857', pll: '#ff6b6b' };
const SPEEDS = [0.25, 0.5, 1, 2];
const sec = (ms: number) => (ms / 1000).toFixed(2), secOr = (ms: number | null) => (ms == null ? '–' : sec(ms));
/** Reconstrução CFOP de um solve com Smart Cube: fases, casos, reconhecimento, execução, TPS e replay. */
export function Reconstruction({ solve, moves }: { solve: Solve; moves: TimedMove[] }) {
  const start = useMemo(() => startOf(solve, moves), [solve, moves]);
  const a = useMemo(() => analyze(start, moves), [start, moves]);
  const states = useMemo(() => { const out = [start]; for (const m of moves) out.push(applyMove(out.at(-1)!, m.m) ?? out.at(-1)!); return out; }, [start, moves]);
  /** Como o cubo estava virado: medido, previsto ou com a cruz embaixo (cube/orient.ts). O replay, o GIF e o texto usam a mesma orientação. */
  const { set } = useApp(), guess = !!set.guessRot, smooth = set.gyroSmooth !== false, view = useMemo(() => (a ? orientationOf(solve, moves, a, guess, smooth) : null), [solve, moves, a, guess, smooth]), names = useMemo(() => (view ? seenMoves(moves, view.rots) : []), [view, moves]);
  /** Sem o giroscópio, o GIF fica com a cruz embaixo, parado, e os giros têm os nomes dessa posição. */
  const still = view?.kind === 'gyro' && set.gifGyro === false, gif = useMemo(() => { if (!a || !view) return null; const v = still ? fixedOrientation(moves, a) : view; return { pose: v.at, names: still ? seenMoves(moves, v.rots) : names }; }, [a, view, still, moves, names]);
  if (!a || !view || !gif) return <p className="status">{tl`Os giros deste solve não puderam ser analisados.`}</p>;
  const total = moves.at(-1)?.t ?? 0, text = textOf(a, moves, view), note = view.kind === 'guess' ? tl`rotações estimadas` : undefined;
  return (<section className="recon">
    <dl className="facts">
      <div><dt>{tl`Cruz`}</dt><dd>{COLOR[a.cross]}</dd></div>
      <div><dt>{tl`Giros`}</dt><dd>{a.moves}</dd></div>
      <div><dt><Tps /></dt><dd>{rate(perSecond(a.moves, solve.t))}</dd></div>
      <div><dt><Etps /></dt><dd>{rate(etpsOf(a.moves, a.exec))}</dd></div>
      <div><dt>OLL · PLL</dt><dd>{caseName(a.stages.find((s) => s.key === 'oll')?.case)} · {caseName(a.stages.find((s) => s.key === 'pll')?.case)}</dd></div>
    </dl>
    {total > 0 && <div className="recon-bar" aria-label={tl`Linha do tempo das fases`}>{a.stages.map((s) => <span key={s.key} className={'rb-' + s.key} style={{ flexGrow: s.to - s.from }} title={tl`${STAGE_LABEL[s.key]}: ${sec(s.to - s.from)} s (reconhecimento ${secOr(s.recog)} s)`}>
      {!!s.recog && <i style={{ width: `${(s.recog / Math.max(1, s.to - s.from)) * 100}%` }} />}</span>)}</div>}
    <table className="recon-t">
      <thead><tr><th>{tl`Fase`}</th><th>{tl`Caso`}</th><th>{tl`Giros`}</th><th>{tl`Tempo`}</th><th>{tl`Reconh.`}</th><th>{tl`Execução`}</th><th><Tps /></th><th><Etps /></th></tr></thead>
      <tbody>{a.stages.map((s) => <tr key={s.key}>
        <td><span className={'dot rb-' + s.key} />{STAGE_LABEL[s.key]}</td><td>{s.key === 'oll' || s.key === 'pll' ? caseName(s.case) : s.tech?.map((t) => <abbr key={t} title={TECH_ABOUT[t]}>{TECH_LABEL[t]}</abbr>)}</td>
        <td>{s.moves.length}</td><td>{sec(s.to - s.from)}</td><td>{secOr(s.recog)}</td><td>{sec(s.exec)}</td><td>{rate(s.tps)}</td><td>{rate(s.etps)}</td>
      </tr>)}</tbody>
    </table>
    {!a.complete && <p className="status">{tl`O cubo não terminou resolvido: as fases param na última concluída.`}</p>}
    <details><summary>{tl`Reconstrução em texto`}</summary>
      <pre className="mono wrap recon-txt">{text}</pre>
    </details>
    <Flow a={a} moves={moves} />
    <Replay states={states} moves={moves} names={names} stages={a.stages} view={view} />
    {total > 0 && <GifMaker name={`agontimer-${fmtSolve(solve).replace(/[:+]/g, '-')}`} gyro={view.kind === 'gyro'} job={{ states, ...gif, note, total: solve.t, times: moves.map((m) => m.t), result: fmtSolve(solve), stages: a.stages.map((s) => ({ label: STAGE_LABEL[s.key] + (s.case && s.case !== 'skip' ? ` ${s.case}` : s.tech ? ` · ${TECH_LABEL[s.tech[0]]}` : ''), to: s.to, color: TINT[s.key] })) }} />}
  </section>);
}
/** Ritmo da solve: giros por segundo ao longo do tempo, com as paradas marcadas. */
function Flow({ a, moves }: { a: Analysis; moves: TimedMove[] }) {
  const pts = useMemo(() => tpsSeries(moves), [moves]), stops = useMemo(() => pauses(moves, a), [moves, a]), end = moves.at(-1)?.t ?? 0;
  if (end < 1500 || pts.length < 2) return null;
  const top = Math.max(1, ...pts.map((p) => p.tps)), X = (t: number) => (t / end) * 600, Y = (v: number) => 92 - (v / top) * 84, worst = [...stops].sort((x, y) => y.ms - x.ms).slice(0, 3);
  return (<figure className="flow"><figcaption>{tl`Ritmo: giros por segundo`} <span className="k">{tl`pico de ${top.toFixed(1)}`}</span></figcaption>
    <svg viewBox="0 0 600 96" preserveAspectRatio="none" role="img" aria-label={tl`Giros por segundo ao longo da solve`}>{stops.map((p) => <rect key={p.i} x={X(p.from)} width={X(p.ms)} y="0" height="96" className="stop" />)}<path d={'M' + pts.map((p) => `${X(p.t).toFixed(1)},${Y(p.tps).toFixed(1)}`).join('L')} className="ln c1" vectorEffect="non-scaling-stroke" /></svg>
    <p className="k">{stops.length ? tl`${stops.length} ${stops.length === 1 ? tl`pausa` : tl`pausas`} de 0,4 s ou mais, somando ${sec(pausedMs(stops))} s (${Math.round((pausedMs(stops) / end) * 100)}% da solve). Maiores: ${worst.map((p) => tl`${sec(p.ms)} s em ${STAGE_LABEL[p.stage]}`).join(', ')}.` : tl`Nenhuma pausa de 0,4 s ou mais.`}</p></figure>);
}
type Analysis = NonNullable<ReturnType<typeof analyze>>;
function textOf(a: Analysis, moves: TimedMove[], v: Orientation): string {
  const fixed = v.kind === 'fixed', start = rotation(0, v.rots[0]).join(' ');
  return [v.kind === 'guess' && tl`// Rotações estimadas pelo app, não medidas`, fixed ? a.hold && tl`${a.hold} // cruz ${COLOR[a.cross]} embaixo` : start && tl`${start} // posição inicial`, ...a.stages.map((s) => `${(fixed ? s.moves : seenAlg(moves, v.rots, s.first, s.end)).join(' ')} // ${STAGE_LABEL[s.key]}${s.case && s.case !== 'skip' ? ` (${s.case})` : s.case === 'skip' ? tl` (pulou)` : s.tech ? ` (${s.tech.map((t) => (t[0] === 'x' ? TECH_LABEL[t] : TECH_LABEL[t].toLowerCase())).join(', ')})` : ''}`)].filter(Boolean).join('\n');
}
/** Reconstrução em texto, uma fase por linha; null se os giros não puderem ser analisados. */
export function reconText(solve: Solve, moves: TimedMove[], guess: boolean, smooth: boolean): string | null { const a = analyze(startOf(solve, moves), moves); return a ? textOf(a, moves, orientationOf(solve, moves, a, guess, smooth)) : null; }
export const caseName = (c?: string | null) => (c === 'skip' ? tl`pulou` : c ? c : c === null ? '?' : '–');
/** Replay no tempo real dos giros, com velocidade ajustável. Só troca o estado a cada giro. */
function Replay({ states, moves, names, stages, view }: { view: Orientation; states: string[]; moves: TimedMove[]; names: string[]; stages: Analysis['stages'] }) {
  const [i, setI] = useState(0), [play, setPlay] = useState(false), [speed, setSpeed] = useState(1);
  const clock = useRef({ base: 0, from: 0 }), counts = useMemo(() => states.map((_, k) => turnCount(moves.slice(0, k))), [states, moves]), steps = useMemo(() => stepNames(names), [names]);
  /** A orientação corre com o tempo, também entre um giro e outro; por isso vai direto ao desenho, fora do React. */
  const pose = useMemo(() => poseSource(view.at(i ? moves[i - 1].t : -LEAD)), []); // eslint-disable-line
  useEffect(() => { if (!play) pose.set(view.at(i ? moves[i - 1].t : -LEAD)); }, [i, play, view]); // eslint-disable-line
  useEffect(() => {
    if (!play) return;
    clock.current = { base: performance.now(), from: i ? moves[i - 1].t : 0 };
    let raf = 0;
    const tick = (now: number) => {
      const t = clock.current.from + (now - clock.current.base) * speed;
      pose.set(view.at(t)); let k = i; while (k < moves.length && moves[k].t <= t) k++;
      setI((x) => (x === k ? x : k));
      if (k >= moves.length) { setPlay(false); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [play, speed]); // eslint-disable-line
  const at = i ? moves[i - 1].t : 0;
  const jump = (from: number) => { setPlay(false); setI(from ? moves.findIndex((m) => m.t > from) : 0); };
  return (<div className="replay">
    <div className="row center tight" role="group" aria-label={tl`Ir para a fase`}>{stages.map((s) => <button key={s.key} className="tag" disabled={s.to === s.from} onClick={() => jump(s.from)}><span className={'dot rb-' + s.key} />{STAGE_LABEL[s.key]}</button>)}</div>
    <CubeView facelets={states[i]} height={240} zoom={false} pose={pose} />
    {view.kind !== 'fixed' && <p className="k center-t">{view.kind === 'gyro' ? tl`Rotações medidas pelo giroscópio do cubo.` : tl`Rotações estimadas (experimental): este cubo não mediu a orientação.`}</p>}
    <div className="row center">
      <button className="btn" onClick={() => { setPlay(false); setI(0); }} aria-label={tl`Início`}>⏮</button>
      <button className="btn" onClick={() => { setPlay(false); setI((x) => Math.max(0, x - 1)); }} aria-label={tl`Giro anterior`}>◀</button>
      <button className="btn" onClick={() => { if (i >= moves.length) setI(0); setPlay((p) => !p); }}>{play ? tl`Pausar` : tl`Reproduzir`}</button>
      <button className="btn" onClick={() => { setPlay(false); setI((x) => Math.min(moves.length, x + 1)); }} aria-label={tl`Próximo giro`}>▶</button>
      <div className="seg" role="group" aria-label={tl`Velocidade`}>{SPEEDS.map((v) => <button key={v} className={speed === v ? 'on' : ''} aria-pressed={speed === v} onClick={() => setSpeed(v)}>{v}x</button>)}</div>
    </div>
    <input type="range" className="full" min={0} max={moves.length} value={i} aria-label={tl`Posição no replay`} onChange={(e) => { setPlay(false); setI(+e.target.value); }} />
    <div className="status mono">{i ? `${counts[i]}/${counts.at(-1)} · ${steps[i - 1]} · ${fmt(at)}` : `0/${counts.at(-1)}`}</div>
  </div>);
}
