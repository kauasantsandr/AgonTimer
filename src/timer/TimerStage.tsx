import { useState } from 'react';
import { useApp } from '../store/AppStore';
import type { Attempt, Scr } from '../hooks/useAttempt';
import type { useSmartTimer } from '../hooks/useSmartTimer';
import type { Solve } from '../types';
import { fmt, fmtSolve } from '../lib/format';
import { parseTime } from '../lib/parseTime';
import { EVENTS } from '../services/scrambles';
import { ScrambleTrack } from '../components/ScrambleTrack';
import { TimerDisplay } from './TimerDisplay';
import { useTimerInput } from './useTimerInput';
/** O que está acontecendo agora, em uma frase. */
function status(at: Attempt, gan: boolean, insp: boolean, typing: boolean): string {
  const c = at.core, t = at.training;
  if (c.phase === 'running') return c.clock === 'cube' ? `Resolvendo no Smart Cube · ${t.solveMoves} movimentos` : c.clock === 'gan' ? 'Cronometrando no GAN Timer' : 'Toque ou aperte qualquer tecla para parar';
  if (c.phase === 'holding') return c.clock === 'gan' ? (c.armed ? 'Pronto: solte as mãos para iniciar' : 'Mãos no GAN Timer') : insp && c.inspAt == null ? 'Solte para iniciar a inspeção' : 'Solte quando ficar verde';
  if (c.phase === 'inspecting') return gan ? 'Inspeção: inicie pelo GAN Timer' : at.training.phase === 'ready' ? 'Inspeção: comece a girar, ou segure e solte para iniciar' : 'Inspeção: segure e solte para iniciar';
  if (c.review === 'checking') return 'Tempo gravado. Conferindo o cubo…';
  if (c.review === 'unsolved') return 'Tempo gravado, mas o cubo não terminou resolvido. Se for o caso, marque +2 ou DNF.';
  if (c.review === 'save') return c.ms == null ? 'Solve detectado, mas o cubo não informou o horário do primeiro ou do último movimento. Não há tempo para gravar.' : 'Solve detectado pelo cubo. Deseja salvar?';
  if (c.note === 'cube-lost') return 'O cubo desconectou durante o solve. Nada foi gravado.';
  if (c.note === 'gan-lost') return 'O GAN Timer desconectou durante o solve. Nada foi gravado.';
  if (t.phase === 'scrambling') return t.status === 'wrong' ? `Movimento incorreto. Desfaça: ${t.undo.join(' ')}` : t.status === 'half' ? 'Complete o giro de 180°' : t.status === 'unknown' ? 'O estado do cubo não corresponde. Sincronize ou recomece daqui.' : 'Faça o scramble no cubo';
  if (t.phase === 'ready') return gan ? 'Scramble pronto: inicie pelo GAN Timer' : insp ? 'Scramble pronto: toque ou aperte espaço para inspecionar' : 'Scramble pronto: comece a girar';
  if (typing) return 'Digite e tecle Enter. 1234 = 12.34 · 10234 = 1:02.34';
  if (gan) return insp ? 'Espaço inicia a inspeção; o GAN Timer mede o tempo' : 'Coloque as mãos no GAN Timer';
  return insp ? 'Toque ou aperte espaço para inspecionar' : 'Segure e solte espaço, ou a tela, para iniciar';
}
export function TimerStage({ at, scr, timer }: { at: Attempt; scr: Scr; timer: ReturnType<typeof useSmartTimer> }) {
  const a = useApp(), c = at.core, solves = a.session.solves, gan = timer.status === 'connected' && timer.reading;
  const resting = c.phase === 'idle' || c.phase === 'done' || c.review === 'unsolved';
  const typing = !gan && a.set.entry === 'type' && resting && at.training.phase !== 'solving';
  const recorded = solves.find((s) => s.id === at.lastId), last: Solve | undefined = recorded ?? solves.at(-1);
  const toggle = (pen: 2 | 'DNF') => () => { if (last) a.patchSolve(last.id, { pen: last.pen === pen ? 0 : pen }); };
  const remove = () => { if (last) a.removeSolve(last.id); };
  const next = () => { if (!scr.locked && !scr.loading) scr.next(); }, prev = () => { if (!scr.locked && scr.hasPrev && !scr.loading) scr.prev(); };
  const input = useTimerInput(at, true, typing, { next, prev, plus2: toggle(2), dnf: toggle('DNF'), remove });
  const [text, setText] = useState(''), parsed = parseTime(text);
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (parsed == null) return; at.typed(parsed); setText(''); };
  const live = c.review === 'save' || c.review === 'checking' ? fmt(c.ms) : recorded ? fmtSolve(recorded) : '0.00';
  const idleUi = resting && !at.frozen;
  return (<section className="stage" data-phase={c.phase} aria-label="Timer" {...input}>
    <div className="stage-top" data-free>
      <div className="event">{EVENTS.find((e) => e.id === a.session.event)?.label}{scr.locked && ' · scramble da sala'}</div>
      <ScrambleTrack at={at} scr={scr} />
      {!scr.locked && <div className="row center quiet" data-off={!idleUi || undefined}>
        <button className="btn" disabled={!scr.hasPrev || scr.loading || !idleUi} onClick={prev} title="Atalho: B">Anterior</button>
        <button className="btn" disabled={scr.loading || !idleUi} onClick={next} title="Atalho: N">Próximo</button>
        {at.training.phase === 'scrambling' && <button className="btn" onClick={at.training.rebase}>Recomeçar do estado atual</button>}
      </div>}
    </div>
    <div className="stage-mid">
      {typing ? <form onSubmit={submit} className="typed"><input autoFocus aria-label="Tempo" inputMode="decimal" autoComplete="off" placeholder="0.00" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn primary" disabled={parsed == null}>Salvar{parsed != null ? ' ' + fmt(parsed) : ''}</button></form>
        : <TimerDisplay core={c} rest={live} hold={a.set.hold} insp={a.set.insp} inspMs={(a.set.inspS ?? 15) * 1000} />}
      <p className="status" role="status" data-alert={c.note || c.review === 'unsolved' || at.training.status === 'wrong' || undefined}>{status(at, gan, a.set.insp, typing)}</p>
      {timer.warning && <p className="note">{timer.warning}</p>}
      {c.review === 'save' && <div className="row center">{c.ms != null && <button className="btn primary" onClick={at.accept}>Salvar {fmt(c.ms)}</button>}<button className="btn" onClick={at.discard}>Descartar</button></div>}
      {(c.phase === 'inspecting' || (c.phase === 'running' && c.clock === 'cube')) && <div className="row center"><button className="btn" onPointerDown={(e) => e.stopPropagation()} onClick={at.cancel}>Cancelar (Esc)</button></div>}
    </div>
    <div className="stage-low quiet" data-off={!idleUi || undefined} inert={!idleUi}>
      <div className="row center">{last && <><span className="k">{recorded ? 'Este solve' : `Último: ${fmtSolve(last)}`}</span>
        <button className="btn" aria-pressed={last.pen === 2} title="Atalho: P" onClick={toggle(2)}>+2</button>
        <button className="btn" aria-pressed={last.pen === 'DNF'} title="Atalho: D" onClick={toggle('DNF')}>DNF</button>
        <button className="btn" title="Atalho: Delete" onClick={remove}>Excluir</button></>}
        {!gan && <select aria-label="Entrada de tempo" value={a.set.entry ?? 'keys'} onChange={(e) => { e.currentTarget.blur(); a.patchSettings({ entry: e.target.value as 'keys' | 'type' }); }}><option value="keys">Cronômetro</option><option value="type">Digitar tempo</option></select>}</div>
    </div>
  </section>);
}
