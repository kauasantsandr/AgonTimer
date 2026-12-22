import { useState } from 'react';
import { metric } from '../lib/result';
import { FmForm, MbfForm } from './ResultForms';
import { useApp } from '../store/AppStore';
import type { Attempt, Scr } from '../hooks/useAttempt';
import type { useSmartTimer } from '../hooks/useSmartTimer';
import type { Penalty, Solve } from '../types';
import { fmt, fmtSolve } from '../lib/format';
import { parseTime } from '../lib/parseTime';
import { eventLabel } from '../services/scrambles';
import { CopyButton } from '../components/CopyButton';
import { Ask, askDelete, type Question } from '../components/Dialog';
import { ScrambleTrack } from '../components/ScrambleTrack';
import { TimerDisplay } from './TimerDisplay';
import { useTimerInput } from './useTimerInput';
import { keyLabel, keymapOf } from './keymap';
import { inspects, type Method, type TimeSource } from './mode';
import { MethodOptions, SourceOptions } from './MethodOptions';
import { FixScramble } from './FixScramble';
import type { NewRecord } from '../lib/records';
const BLOCK = { cube: 'Conecte o Smart Cube em Dispositivos, ou mude o método.', timer: 'Conecte o Smart Timer, ou mude a fonte do tempo para Teclado.', scramble: '' };
const BLOCK_GAN = 'Conecte o Smart Timer em Dispositivos, ou mude o método para Teclado.';
const FLAG = { disconnected: 'o cubo desconectou', sync: 'o cubo não confirmou o estado final', invalid: 'o cubo informou um estado impossível', time: '' };
const VERDICT = { solved: 'Cubo resolvido: sem penalidade.', one: '+2: o cubo terminou a uma rotação de face de resolvido.', far: 'DNF: o cubo terminou a mais de uma rotação de face de resolvido.' };
/** Guia do scramble no cubo, no modelo do ONCUBE Timer. */
function scrambleMsg(t: Attempt['training']): string {
  if (t.status === 'wrong') return `Movimento incorreto. Desfaça: ${t.undo.join(' ')}${t.routing ? ' · calculando outro caminho…' : ''}`;
  if (t.status === 'half') return 'Complete o giro de 180°.';
  if (t.status === 'unknown') return 'Não dá para saber como o cubo foi bagunçado: resolva o cubo para começar o scramble.';
  if (t.routing) return 'Calculando o caminho a partir de onde o cubo está…';
  return t.rerouted ? 'Caminho novo a partir de onde o cubo está: faça os giros mostrados.' : 'Faça o scramble no cubo.';
}
/** O que está acontecendo agora, em uma frase. */
function status(at: Attempt, gan: boolean, typing: boolean, insp: boolean): string {
  const c = at.core, t = at.training, cube = at.method === 'cube', keys = at.source === 'keys';
  if (c.phase === 'running' && c.clock === 'cube') return `Cronometrando pelo cubo: para quando ele ficar resolvido · ${t.solveMoves} movimentos · Esc cancela`;
  if (c.phase === 'running') return c.clock === 'gan' ? `Cronometrando no Smart Timer${cube ? ` · ${t.solveMoves} movimentos` : ''}` : `Toque ou aperte qualquer tecla para parar${cube ? ` · ${t.solveMoves} movimentos` : ''}`;
  if (c.phase === 'holding') return c.clock === 'gan' ? (c.armed ? 'Pronto: solte as mãos para iniciar' : 'Mãos no Smart Timer') : insp && c.inspAt == null ? 'Solte para iniciar a inspeção' : 'Solte quando ficar verde';
  if (c.phase === 'inspecting') return gan ? 'Inspeção: inicie pelo Smart Timer' : 'Inspeção: segure e solte para iniciar';
  if (c.review === 'checking') return 'Conferindo o estado final do cubo…';
  if (c.review === 'flagged' && c.flag === 'time') return `O cubo não mandou o horário do primeiro ou do último giro: ${fmt(c.ms)} foi medido pela chegada dos giros e pode estar um pouco acima. Grave com a penalidade certa, ou descarte.`;
  if (c.review === 'flagged') return `Não foi possível conferir o resultado: ${FLAG[c.flag!]}. Escolha a penalidade de ${fmt(c.ms)}, ou descarte.${c.approx ? ' O tempo foi medido pela chegada dos giros e pode estar um pouco acima.' : ''}`;
  if (c.note === 'cube-lost') return 'O cubo perdeu o horário do último giro: o tempo não pôde ser medido e nada foi gravado.';
  if (c.note === 'gan-lost') return 'O Smart Timer desconectou durante o solve. Nada foi gravado.';
  const why = (s: string) => (c.note === 'blocked' ? 'Não dá para iniciar: ' + s.charAt(0).toLowerCase() + s.slice(1) : s);
  if (cube) {
    if (at.block && at.block !== 'scramble') return why(BLOCK[at.block]);
    // O resultado fica visível até o primeiro giro do próximo scramble.
    if (c.phase === 'done' && c.judge && c.verdict && !c.note && t.phase === 'scrambling' && t.progress === 0 && t.status === 'ok') return `${VERDICT[c.verdict]} Faça o próximo scramble.`;
    if (t.phase === 'scrambling') return why(scrambleMsg(t));
    if (t.phase !== 'ready') return why('Aguardando o estado do cubo…');
    if (at.source === 'cube') return 'Scramble conferido: o tempo começa no primeiro giro';
    if (insp) return `Scramble conferido: aperte espaço, ou a tela, para iniciar a inspeção${keys ? '' : '; depois use o Smart Timer'}`;
    return keys ? 'Scramble conferido: segure e solte espaço, ou a tela, para iniciar' : 'Scramble conferido: inicie pelo Smart Timer';
  }
  if (t.phase === 'scrambling') return scrambleMsg(t);
  if (typing) return 'Digite e tecle Enter. 1234 = 12.34 · 10234 = 1:02.34';
  if (at.block === 'timer') return why(BLOCK_GAN);
  if (insp) return `Aperte espaço, ou a tela, para iniciar a inspeção${gan ? '; depois use o Smart Timer' : ''}`;
  if (gan) return 'Coloque as mãos no Smart Timer';
  return 'Segure e solte espaço, ou a tela, para iniciar';
}
export function TimerStage({ at, scr, timer, records }: { at: Attempt; scr: Scr; timer: ReturnType<typeof useSmartTimer>; records: NewRecord[] }) {
  const a = useApp(), c = at.core, solves = a.session.solves, gan = at.source === 'gan';
  const resting = c.phase === 'idle' || c.phase === 'done';
  const m = metric(a.session.event), special = m.kind !== 'time'; // FMC e Multi-Blind: só resultado digitado
  const typing = (at.method === 'type' || special) && resting;
  const recorded = solves.find((s) => s.id === at.lastId), last: Solve | undefined = recorded ?? solves.at(-1);
  const toggle = (pen: 2 | 'DNF') => () => { if (last) a.patchSolve(last.id, { pen: last.pen === pen ? 0 : pen }); };
  // Excluir pede confirmação. O solve é o do momento do pedido: um tempo que chegue do aparelho com a pergunta aberta não troca o alvo.
  const [del, setDel] = useState<Question | null>(null), remove = () => { if (last) setDel(askDelete(m.solve(last), () => a.removeSolve(last.id))); };
  const insp = inspects(a.eff, a.session.event, at.source);
  const next = () => { if (!scr.locked && scr.fixed == null && !scr.loading) scr.next(); }, prev = () => { if (!scr.locked && scr.hasPrev && !scr.loading) scr.prev(); };
  const input = useTimerInput(at, true, typing, { next, prev, plus2: toggle(2), dnf: toggle('DNF'), remove, ok: () => { if (last) a.patchSolve(last.id, { pen: 0 }); }, event: a.goToEvent, keys: keymapOf(a.set.keys) });
  const [text, setText] = useState(''), parsed = parseTime(text);
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (parsed == null) return; at.typed(parsed); setText(''); };
  const live = c.review ? fmt(c.ms) : recorded ? fmtSolve(recorded) : '0.00';
  const shown = (x: Solve) => m.solve(x);
  const idleUi = resting && !at.frozen;
  const pick = (pen: Penalty, label: string) => <button key={label} className="btn" onPointerDown={(e) => e.stopPropagation()} onClick={() => at.resolve(pen)}>{label}</button>;
  const blur = (e: React.ChangeEvent<HTMLSelectElement>) => e.currentTarget.blur();
  // Leitor de tela: o mostrador muda a cada quadro e não é lido; o resultado gravado é anunciado uma vez.
  const said = recorded ? `Tempo ${shown(recorded)}${recorded.pen === 2 ? ', com +2' : ''}` : '';
  return (<section className="stage" data-phase={c.phase} aria-label="Timer" {...input}>
    <p className="sr-only" aria-live="polite" aria-atomic="true">{said}</p>
    <div className="stage-top" data-free>
      <div className="event">{eventLabel(a.session.event)}{scr.locked && ' · scramble da sala'}{scr.fixed != null && ' · scramble fixo'}</div>
      {m.kind === 'mbf' && !scr.locked ? <p className="k">Multi-Blind: embaralhe os seus cubos e registre a tentativa abaixo.</p> : <ScrambleTrack at={at} scr={scr} />}
      {m.kind !== 'mbf' && <div className="row center quiet" data-off={!idleUi || undefined}>
        {!scr.locked && <button className="btn" disabled={!scr.hasPrev || scr.loading || !idleUi} onClick={prev} title={`Atalho: ${keyLabel(keymapOf(a.set.keys).prev)}`}>Anterior</button>}
        <CopyButton text={scr.loading || !scr.scramble ? null : scr.scramble} label="Copiar scramble" />
        {!scr.locked && <button className="btn" disabled={scr.loading || scr.fixed != null || !idleUi} onClick={next} title={`Atalho: ${keyLabel(keymapOf(a.set.keys).next)}`}>Próximo</button>}
        {!scr.locked && <FixScramble event={a.session.event} scr={scr} disabled={!idleUi} />}
        {at.training.phase === 'scrambling' && <button className="btn" onClick={at.training.rebase}>Recomeçar do estado atual</button>}
      </div>}
    </div>
    <div className="stage-mid">
      {special ? (m.kind === 'fm' ? <FmForm at={at} /> : <MbfForm at={at} />)
        : typing ? <form onSubmit={submit} className="typed"><input autoFocus aria-label="Tempo" inputMode="decimal" autoComplete="off" placeholder="0.00" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn primary" disabled={parsed == null}>Salvar{parsed != null ? ' ' + fmt(parsed) : ''}</button></form>
        : <TimerDisplay core={c} rest={live} hold={a.eff.hold} insp={insp} inspMs={(a.eff.inspS ?? 15) * 1000} upd={a.eff.upd} />}
      {!special && <p className="status" role="status" data-alert={c.note || c.review === 'flagged' || at.training.status === 'wrong' || (c.verdict && c.verdict !== 'solved' && c.phase === 'done') || undefined}>{status(at, gan, typing, insp)}</p>}
      {records.length > 0 && recorded && resting && <p className="pb" role="status"><b>Novo recorde!</b> {records.map((r) => `${r.label} ${(r.single ? m.single : m.avg)(r.value)} (antes ${(r.single ? m.single : m.avg)(r.prev)})`).join(' · ')}</p>}
      {timer.warning && <p className="note">{timer.warning}</p>}
      {c.review === 'flagged' && <div className="row center" data-free>{pick(0, 'Sem penalidade')}{pick(2, '+2')}{pick('DNF', 'DNF')}<button className="btn" onClick={at.discard}>Descartar</button></div>}
      {c.phase === 'inspecting' && <div className="row center"><button className="btn" onPointerDown={(e) => e.stopPropagation()} onClick={at.cancel}>Cancelar (Esc)</button></div>}
    </div>
    <div className="stage-low quiet" data-off={!idleUi || undefined} inert={!idleUi}>
      <div className="row center">{last && <><span className="k">{recorded && !special ? 'Este solve' : `Último: ${shown(last)}`}</span>
        {!special && <button className="btn" aria-pressed={last.pen === 2} title={`Atalho: ${keyLabel(keymapOf(a.set.keys).plus2)}`} onClick={toggle(2)}>+2</button>}
        <button className="btn" aria-pressed={last.pen === 'DNF'} title={`Atalho: ${keyLabel(keymapOf(a.set.keys).dnf)}`} onClick={toggle('DNF')}>DNF</button>
        <button className="btn" title={`Atalho: ${keyLabel(keymapOf(a.set.keys).remove)}`} onClick={remove}>Excluir</button></>}</div>
      {del && <div data-free><Ask q={del} onClose={() => setDel(null)} /></div>}
      {!special && <div className="row center">
        <select aria-label="Método" value={at.method} onChange={(e) => { blur(e); a.setTiming({ method: e.target.value as Method }); }}>
          <MethodOptions event={a.session.event} /></select>
        {at.method === 'cube' && <label className="k inline">Fonte do tempo <select aria-label="Fonte do tempo" value={at.source} onChange={(e) => { blur(e); a.setTiming({ clock: e.target.value as TimeSource }); }}><SourceOptions event={a.session.event} /></select></label>}
      </div>}
    </div>
  </section>);
}
