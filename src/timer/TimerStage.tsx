import { tl } from '../lib/i18n';
import { useRef, useState } from 'react';
import { Flip } from '../components/Flip';
import { liveCross, type Cross } from '../cube/hold';
import { metric } from '../lib/result';
import { FmForm, MbfForm } from './ResultForms';
import { useApp } from '../store/AppStore';
import type { Attempt, Scr } from '../hooks/useAttempt';
import type { WidgetCtx } from '../widgets/registry';
import { PenaltyDialog } from './PenaltyDialog';
import { penaltyBy, swipeFor, swipesOf } from './swipe';
import { useSwipe } from './useSwipe';
import type { Penalty, Solve } from '../types';
import { fmt, fmtSolve } from '../lib/format';
import { parseTime } from '../lib/parseTime';
import { isRelay, sessionLabel } from '../services/scrambles';
import { relayOf, splitLeg } from '../lib/relay';
import { CopyButton } from '../components/CopyButton';
import { Ask, askDelete, type Question } from '../components/Dialog';
import { ScrambleTrack, UndoTrack } from '../components/ScrambleTrack';
import { TimerDisplay } from './TimerDisplay';
import { useTimerInput } from './useTimerInput';
import { START_KEY, STOP_KEY, keyLabel, keymapOf, type KeyMode } from './keymap';
import { inspects, type Method, type TimeSource } from './mode';
import { METHOD_NAME, MethodOptions, SOURCE_NAME, SourceOptions } from './MethodOptions';
import { FixScramble, TypeScramble } from './FixScramble';
import type { Core } from './core';
import { cleanPhases, phaseRows } from '../lib/phases';
import type { NewRecord } from '../lib/records';
import type { useSmartCube } from '../hooks/useSmartCube';
import { FlagHelp } from '../components/FlagHelp';
import { Icon } from '../components/Icon';
import { ao } from '../lib/stats';
import { CubeView } from '../cube/CubeView';
import { LiveTps } from './LiveTps';
import { cubeOnStage } from './smart';
const BLOCK = { cube: tl`Conecte o Smart Cube, ou mude o método.`, timer: (d: string) => tl`Conecte o ${d}, ou mude a fonte do tempo para Cronômetro.`, scramble: '', relay: '' };
const EXT = { gan: 'Smart Timer', p2: tl`timer com cabo` };
const BLOCK_EXT = (d: string) => tl`Conecte o ${d}, ou mude o método para Cronômetro.`;
const FLAG = { disconnected: tl`o cubo desconectou`, sync: tl`o cubo não confirmou o estado final`, invalid: tl`o cubo informou um estado impossível`, time: '' };
const VERDICT = { solved: tl`Cubo resolvido: sem penalidade.`, one: tl`O cubo terminou a uma rotação de face de resolvido: sem penalidade.`, far: tl`DNF: o cubo terminou a mais de uma rotação de face de resolvido.` };
/** Guia do scramble no cubo, no modelo do ONCUBE Timer. */
function scrambleMsg(t: Attempt['training']): string {
  if (t.status === 'wrong') return tl`Movimento incorreto: desfaça ${t.undo.join(' ')} para continuar o scramble.`;
  if (t.status === 'half') return tl`Complete o giro de 180°.`;
  if (t.status === 'unknown') return tl`Não dá para saber como o cubo foi bagunçado: resolva o cubo para começar o scramble.`;
  if (t.routing) return tl`Calculando o caminho a partir de onde o cubo está…`;
  return t.rerouted ? tl`Caminho novo a partir de onde o cubo está: faça os giros mostrados.` : tl`Faça o scramble no cubo.`;
}
/** Instrução de rotina: fica só para o leitor de tela, para a página não encher de texto. */
const tip = (text: string) => ({ text, quiet: true });
/** O que está acontecendo agora, em uma frase. Na tela aparece só o que pede atenção. */
function status(at: Attempt, gan: boolean, typing: boolean, insp: boolean, start: KeyMode = START_KEY, stop: KeyMode = STOP_KEY): string | ReturnType<typeof tip> {
  const key = start === 'any' ? tl`qualquer tecla` : tl`espaço`;
  const c = at.core, t = at.training, cube = at.method === 'cube', keys = at.source === 'keys', ext = EXT[at.device ?? 'gan'];
  if (c.phase === 'running' && c.clock === 'cube') return tip(tl`Cronometrando pelo cubo: para quando ele ficar resolvido · ${t.solveMoves} movimentos · Esc cancela`);
  if (c.phase === 'running' && c.splits.length < c.phases - 1) return tip(tl`Toque ou aperte ${stop === 'any' ? tl`qualquer tecla` : tl`espaço`} para marcar o fim da fase ${c.splits.length + 1}`);
  if (c.phase === 'running') return tip(c.clock === 'gan' ? tl`Cronometrando no ${ext}${cube ? tl` · ${t.solveMoves} movimentos` : ''}` : tl`Toque ou aperte ${stop === 'any' ? tl`qualquer tecla` : tl`espaço`} para parar${cube ? tl` · ${t.solveMoves} movimentos` : ''}`);
  if (c.phase === 'holding') return tip(c.clock === 'gan' ? (c.armed ? tl`Pronto: solte as mãos para iniciar` : tl`Mãos no ${ext}`) : insp && c.inspAt == null ? tl`Solte para iniciar a inspeção` : tl`Solte quando ficar verde`);
  if (c.phase === 'inspecting') return tip(gan ? tl`Inspeção: inicie pelo ${ext}` : tl`Inspeção: segure e solte para iniciar`);
  if (c.review === 'checking') return tl`Conferindo o estado final do cubo…`;
  if (c.review === 'flagged' && c.flag === 'time') return tl`O cubo não mandou o horário do primeiro ou do último giro: ${fmt(c.ms)} foi medido pela chegada dos giros e pode estar um pouco acima. Grave com a penalidade certa, ou descarte.`;
  if (c.review === 'flagged') return tl`Não foi possível conferir o resultado: ${FLAG[c.flag!]}. Escolha a penalidade de ${fmt(c.ms)}, ou descarte.${c.approx ? tl` O tempo foi medido pela chegada dos giros e pode estar um pouco acima.` : ''}`;
  if (c.note === 'cube-lost') return tl`O cubo perdeu o horário do último giro: o tempo não pôde ser medido e nada foi gravado.`;
  if (c.note === 'gan-lost') return tl`O ${ext} desconectou durante a solve. Nada foi gravado.`;
  const why = (s: string) => (c.note === 'blocked' ? tl`Não dá para iniciar: ` + s.charAt(0).toLowerCase() + s.slice(1) : tip(s));
  if (cube) {
    if (at.block && at.block !== 'scramble') return why(at.block === 'timer' ? BLOCK.timer(ext) : BLOCK[at.block]);
    // O resultado fica visível até o primeiro giro do próximo scramble.
    if (c.phase === 'done' && c.judge && c.verdict && !c.note && t.phase === 'scrambling' && t.progress === 0 && t.status === 'ok' && !t.routing && !t.rerouted) return tl`${VERDICT[c.verdict]} Faça o próximo scramble.`;
    if (t.phase === 'scrambling') return t.status === 'unknown' ? scrambleMsg(t) : why(scrambleMsg(t));
    if (t.phase !== 'ready') return why(tl`Aguardando o estado do cubo…`);
    if (at.source === 'cube') return tip(tl`Scramble conferido: o tempo começa no primeiro giro`);
    if (insp) return tip(tl`Scramble conferido: aperte ${key}, ou a tela, para iniciar a inspeção${keys ? '' : tl`; depois use o ${ext}`}`);
    return tip(keys ? tl`Scramble conferido: segure e solte ${key}, ou a tela, para iniciar` : tl`Scramble conferido: inicie pelo ${ext}`);
  }
  if (t.phase === 'scrambling') return t.status === 'unknown' ? scrambleMsg(t) : tip(scrambleMsg(t));
  if (typing) return tip(tl`Digite e tecle Enter. 1234 = 12.34 · 10234 = 1:02.34`);
  if (at.block === 'timer') return why(BLOCK_EXT(ext));
  if (at.block === 'relay') return tl`Embaralhe cada cubo e avance até o último para liberar o timer.`;
  if (insp) return tip(tl`Aperte ${key}, ou a tela, para iniciar a inspeção${gan ? tl`; depois use o ${ext}` : ''}`);
  if (gan) return tip(tl`Coloque as mãos no ${ext}`);
  return tip(tl`Segure e solte ${key}, ou a tela, para iniciar`);
}
/** Como o tempo é medido nesta sessão. O <select> fica invisível por cima do nome: sozinho, ele teria a largura da maior opção da lista. */
export function MethodBar({ at }: { at: Attempt }) {
  const a = useApp(), c = at.core, off = !(c.phase === 'idle' || c.phase === 'done') || at.frozen, blur = (e: React.ChangeEvent<HTMLSelectElement>) => e.currentTarget.blur();
  if (metric(a.session.event).kind !== 'time') return <span className="k">{tl`Resultado digitado`}</span>;
  return (<div className="method">
    <span className="pick"><span aria-hidden="true">{METHOD_NAME[at.method]}</span><select aria-label={tl`Método`} title={tl`Método`} disabled={off} value={at.method} onChange={(e) => { blur(e); a.setTiming({ method: e.target.value as Method }); }}><MethodOptions event={a.session.event} /></select></span>
    {at.method === 'cube' && <span className="pick"><span aria-hidden="true">{tl`Tempo: ${SOURCE_NAME[at.source]}`}</span><select aria-label={tl`Fonte do tempo`} title={tl`Fonte do tempo`} disabled={off} value={at.source} onChange={(e) => { blur(e); a.setTiming({ clock: e.target.value as TimeSource }); }}><SourceOptions event={a.session.event} /></select></span>}
  </div>);
}
/** Multi-Phase: a fase em andamento e as já marcadas; parado, as da última solve. A linha não some entre um e outro, para o tempo não pular de lugar. */
function Phases({ core: c, n, last, quiet }: { core: Core; n: number; last?: Solve; /** tempo escondido durante a solve */ quiet: boolean }) {
  const run = c.phase === 'running', total = run ? c.phases : n, resting = !run && last?.ph;
  if (total < 2 && !resting) return null;
  const done = run ? (quiet ? [] : phaseRows({ t: 0, ph: c.splits }).slice(0, -1)) : resting ? phaseRows(last!) : [];
  return (<p className="mp">{run ? <b>{tl`Fase ${c.splits.length + 1} de ${total}`}</b> : !resting && <span>{tl`${total} fases`}</span>}{done.map((r, i) => <span key={i}>{i + 1} <b>{r.ms == null ? '–' : fmt(r.ms)}</b></span>)}</p>);
}
export function TimerStage({ onPanel, at, scr, timer, cube, records, solo, wide }: { /** só o tempo, no centro da janela */ wide: boolean; /** só o cubo, o tempo e o TPS */ solo: boolean; at: Attempt; scr: Scr; timer: WidgetCtx['timer']; /** abre ou fecha a sessão ou os widgets (gestos) */ onPanel(p: 'session' | 'widgets'): void; cube: ReturnType<typeof useSmartCube>; records: NewRecord[] }) {
  const a = useApp(), c = at.core, solves = a.session.solves, gan = at.device != null;
  const resting = c.phase === 'idle' || c.phase === 'done';
  const m = metric(a.session.event), special = m.kind !== 'time'; // FMC e Multi-Blind: só resultado digitado
  const typing = (at.method === 'type' || special) && resting;
  const recorded = solves.find((s) => s.id === at.lastId), last: Solve | undefined = recorded ?? solves.at(-1);
  /** Smart Cube: sem +2, nem automático nem à mão (o do histórico continua). */ const no2 = special || at.method === 'cube';
  const toggle = (pen: 2 | 'DNF') => () => { if (last) a.patchSolve(last.id, { pen: last.pen === pen ? 0 : pen }); };
  // Excluir pede confirmação. O solve é o do momento do pedido: um tempo que chegue do aparelho com a pergunta aberta não troca o alvo.
  const [del, setDel] = useState<Question | null>(null), remove = () => { if (last) setDel(askDelete(m.solve(last), () => a.removeSolve(last.id))); };
  const insp = inspects(a.eff, a.session.event, at.source);
  const relay = isRelay(a.session.event) && !scr.failed, legs = scr.legs.length > 1, fresh = () => { if (!scr.locked && scr.fixed == null && !scr.loading) scr.next(); };
  // No relay, avançar e voltar (setas, atalhos e gestos) andam pelos cubos; scramble novo só pelo botão, para ninguém perder o que já embaralhou.
  const next = () => (relay ? scr.goLeg(1) : fresh()), prev = () => { if (relay) scr.goLeg(-1); else if (!scr.locked && scr.hasPrev && !scr.loading) scr.prev(); };
  const input = useTimerInput(at, true, typing, { next, prev, plus2: () => { if (!no2) toggle(2)(); }, dnf: toggle('DNF'), remove, ok: () => { if (last) a.patchSolve(last.id, { pen: 0 }); }, event: a.goToEvent, keys: keymapOf(a.set.keys), startKey: a.set.startKey, stopKey: a.set.stopKey });
  // Gestos (celular). No Smart Cube, a penalidade vem do estado do cubo: a janela de penalidades dá lugar à exclusão.
  const stage = useRef<HTMLElement>(null), [penal, setPenal] = useState(false), swipes = swipesOf(a.set.swipes), penBy = penaltyBy(a.set.penBy);
  useSwipe(stage, at, (d) => {
    const id = swipeFor(swipes[d], penBy); if (id === 'session' || id === 'widgets') return onPanel(id);
    if (id === 'next') return next(); if (id === 'prev') return prev(); if (id === 'none' || !last) return;
    if (id === 'remove' || (id === 'pen' && at.method === 'cube')) return remove();
    if (id === 'pen') return setPenal(true); if (id === 'ok') return a.patchSolve(last.id, { pen: 0 }); if (id === 'dnf' || !no2) toggle(id === 'dnf' ? 'DNF' : 2)();
  });
  const idleUi = resting && !at.frozen;
  // Copiar, Próximo e Inserir ficam recolhidos; se a geração falhou, Próximo é o que resolve, então já aparece.
  const [more, setMore] = useState(false), all = more || scr.failed, own = { event: a.session.event, relay: a.session.event === 'relay' ? relayOf(a.session) : undefined, faces: at.method === 'cube', scr, disabled: !idleUi };
  const [text, setText] = useState(''), parsed = parseTime(text);
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (parsed == null) return; at.typed(parsed); setText(''); };
  const live = c.review ? fmt(c.ms) : recorded ? fmtSolve(recorded) : '0.00';
  const shown = (x: Solve) => m.solve(x);
  const pick = (pen: Penalty, label: string) => <button key={label} className="btn" onPointerDown={(e) => e.stopPropagation()} onClick={() => at.resolve(pen)}>{label}</button>;
  /** Falta um aparelho: o botão de conectar fica aqui mesmo. */
  const wired = 'wired' in timer, link = !resting || special ? null : at.block === 'cube' ? (navigator.bluetooth ? { label: tl`Conectar Smart Cube`, d: cube } : null)
    : at.block !== 'timer' || (wired ? timer.status === 'connected' : !navigator.bluetooth) ? null : { label: wired ? tl`Conectar timer com cabo` : tl`Conectar Smart Timer`, d: timer };
  const big = !special && cubeOnStage(a.set, a.session.event, cube.status === 'connected');
  // Com giroscópio, quem manda na orientação é a mão da pessoa; sem ele, o cubo vira quando a cruz aparece e volta no fim.
  const crossRef = useRef<Cross | null>(null), turns = big && c.phase === 'running' && at.method === 'cube' && a.set.cubeHold !== false && !cube.gyroOn;
  crossRef.current = turns ? liveCross(cube.facelets, crossRef.current) : null;
  const wrong = at.training.phase === 'scrambling' && at.training.status === 'wrong';
  const say = status(at, gan, typing, insp, a.set.startKey, a.set.stopKey), tag = scr.locked ? tl`Scramble da sala` : scr.fixed != null ? tl`Scramble fixo` : ''; // a modalidade já está no painel da sessão
  const avgs = m.defs.slice(0, 2).map((d) => [d.label, ao(solves, d.n, m.value, d.mean)] as const).filter(([, v]) => v != null);
  // Leitor de tela: o mostrador muda a cada quadro e não é lido; o resultado gravado é anunciado uma vez.
  const said = recorded ? tl`Tempo ${shown(recorded)}${recorded.pen === 2 ? tl`, com +2` : ''}` : '';
  return (<section ref={stage} className="stage" data-pen={penBy} data-phase={c.phase} data-cube={big || undefined} aria-label="Timer" {...input}>
    <Flip on={JSON.stringify([solo, wide, big, a.set.left, a.set.right, a.set.widgets, a.set.look?.tray, a.set.look?.side, a.set.look?.center])} items={['.stage-cube', '#disp']} ms={solo || wide ? 420 : 720} />
    <p className="sr-only" aria-live="polite" aria-atomic="true">{said}</p>
    <div className="stage-top" data-free>
      {(tag || a.set.left === false) && <div className="event">{[a.set.left === false && sessionLabel(a.session), tag].filter(Boolean).join(' · ')}</div>}
      {relay && legs && <div className="row center legs" role="group" aria-label={tl`Cubos do relay, um por vez`} data-off={!idleUi || undefined}>
        <button className="btn" disabled={!scr.leg || !idleUi} onClick={prev} aria-label={tl`Cubo anterior`} title={tl`Cubo anterior`}><Icon name="prev" size={18} /></button>
        <b role="status">{tl`${splitLeg(scr.part ?? '').name} · ${scr.leg + 1} de ${scr.legs.length}`}</b>
        <button className={scr.waiting ? 'btn primary' : 'btn'} disabled={scr.leg === scr.legs.length - 1 || !idleUi} onClick={next} aria-label={tl`Próximo cubo`} title={tl`Próximo cubo`}><Icon name="next" size={18} /></button></div>}
      {m.kind === 'mbf' && !scr.locked ? <p className="k">{tl`Multi-Blind: embaralhe os seus cubos e registre a tentativa abaixo.`}</p> : <ScrambleTrack at={at} scr={scr} />}
      {wrong ? <UndoTrack at={at} /> : m.kind !== 'mbf' && <div className="row center quiet acts" data-off={!idleUi || undefined}>
        {!scr.locked && !relay && <button className="btn flat" disabled={!scr.hasPrev || scr.loading || !idleUi} onClick={prev} aria-label={tl`Anterior`} title={tl`Atalho: ${keyLabel(keymapOf(a.set.keys).prev)}`}><Icon name="prev" size={16} /><span className="xs-off">{tl`Anterior`}</span></button>}
        {all && <CopyButton text={scr.loading || !scr.scramble ? null : scr.part ? splitLeg(scr.part).alg : scr.scramble} label={tl`Copiar`} short />}
        {!scr.locked && relay && <button className="btn flat" disabled={scr.loading || scr.fixed != null || !idleUi} title={tl`Gerar outro scramble para todos os cubos`} onClick={fresh}>{tl`Novo relay`}</button>}
        {all && !scr.locked && !relay && <button className="btn flat" disabled={scr.loading || scr.fixed != null || !idleUi} onClick={next} aria-label={tl`Próximo`} title={tl`Atalho: ${keyLabel(keymapOf(a.set.keys).next)}`}><span className="xs-off">{tl`Próximo`}</span><Icon name="next" size={16} /></button>}
        {all && !scr.locked && scr.fixed == null && <TypeScramble {...own} />}
        {!scr.locked && <FixScramble {...own} />}
        {at.training.phase === 'scrambling' && <button className="btn flat" title={tl`Recomeçar do estado atual`} onClick={at.training.rebase}>{tl`Recomeçar`}<span className="xs-off">{tl`do estado atual`}</span></button>}
        {big && cube.gyroOn && <button className="btn flat" title={tl`Segure com o branco em cima e o verde na frente, e clique`} onClick={cube.calibrateGyro}>{tl`Calibrar`}<span className="xs-off">{tl`giroscópio`}</span></button>}
        <button className="btn flat" aria-expanded={all} disabled={!idleUi || scr.failed} aria-label={tl`Mais opções do scramble`} title={tl`Mais opções do scramble`} onClick={() => setMore(!more)}><Icon name={all ? 'close' : 'more'} size={16} /></button>
      </div>}
    </div>
    <div className={wrong ? 'stage-mid undo-on' : 'stage-mid'}>
      {big && <div className="stage-cube" data-free><CubeView facelets={cube.facelets} height="100%" zoom={false} gyro intro down={crossRef.current?.face} /></div>}
      {special ? (m.kind === 'fm' ? <FmForm at={at} /> : <MbfForm at={at} />)
        : typing ? <form onSubmit={submit} className="typed"><input autoFocus aria-label={tl`Tempo`} inputMode="decimal" autoComplete="off" placeholder="0.00" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn primary" disabled={parsed == null}>{tl`Salvar${parsed != null ? ' ' + fmt(parsed) : ''}`}</button></form>
        : <TimerDisplay core={c} rest={live} hold={a.eff.hold} insp={insp} inspMs={(a.eff.inspS ?? 15) * 1000} upd={a.eff.upd} />}
      {!special && !typing && <Phases core={c} n={at.source === 'cube' ? 1 : cleanPhases(a.eff.phases)} last={recorded} quiet={a.eff.upd === 'off'} />}
      {!special && <p className="status" role="status" data-alert={c.note || c.review === 'flagged' || at.training.status === 'wrong' || (c.verdict && c.verdict !== 'solved' && c.phase === 'done') || undefined}>{typeof say === 'string' ? say : ''}{typeof say !== 'string' && <span className="sr-only">{say.text}</span>}</p>}
      {records.length > 0 && recorded && resting && <p className="pb" role="status"><b>{tl`Novo recorde!`}</b> {records.map((r) => tl`${r.label} ${(r.single ? m.single : m.avg)(r.value)} (antes ${(r.single ? m.single : m.avg)(r.prev)})`).join(' · ')}</p>}
      {link && <button className="btn primary" disabled={link.d.status === 'connecting'} onClick={link.d.connect}>{link.d.status === 'connecting' ? tl`Conectando…` : link.label}</button>}
      {link && (link.d.needsFlag ? <div data-free><FlagHelp kind={link.d.needsFlag} cube={link.d === cube} compact /></div> : link.d.error && <p className="note">{link.d.error}</p>)}
      {timer.warning && gan && <p className="note">{timer.warning}</p>}
      {c.review === 'flagged' && <div className="row center" data-free>{pick(0, tl`Sem penalidade`)}{!c.judge && pick(2, '+2')}{pick('DNF', 'DNF')}<button className="btn" onClick={at.discard}>{tl`Descartar`}</button></div>}
      {c.phase === 'inspecting' && <div className="row center"><button className="btn" onPointerDown={(e) => e.stopPropagation()} onClick={at.cancel}>{tl`Cancelar (Esc)`}</button></div>}
      <div className="stage-low quiet" data-off={!idleUi || undefined} inert={!idleUi}>
      <div className="row center">{last && <>{(!recorded || special) && <span className="k">{tl`Último: ${shown(last)}`}</span>}
        {!no2 && <button className="btn by-swipe" aria-pressed={last.pen === 2} title={tl`Atalho: ${keyLabel(keymapOf(a.set.keys).plus2)}`} onClick={toggle(2)}>+2</button>}
        <button className="btn by-swipe" aria-pressed={last.pen === 'DNF'} title={tl`Atalho: ${keyLabel(keymapOf(a.set.keys).dnf)}`} onClick={toggle('DNF')}>DNF</button>
        <button className="btn by-swipe" title={tl`Atalho: ${keyLabel(keymapOf(a.set.keys).remove)}`} onClick={remove}>{tl`Excluir`}</button></>}</div>
      {avgs.length > 0 && <p className="now-avg">{avgs.map(([l, v]) => <span key={l}>{l} <b>{m.avg(v)}</b></span>)}</p>}
      {penal && last && <div data-free><PenaltyDialog result={shown(last)} pen={last.pen} plus2={!no2} onPick={(pen) => a.patchSolve(last.id, { pen })} onRemove={() => a.removeSolve(last.id)} onClose={() => setPenal(false)} /></div>}
      {del && <div data-free><Ask q={del} onClose={() => setDel(null)} /></div>}
      </div>
    </div>
    {solo && <LiveTps at={at} className="live-corner" />}
  </section>);
}
