import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { analyze, STAGE_LABEL } from '../cube/cfop';
import { decodeMoves } from '../lib/moves';
import { startOf, caseName } from '../panels/Reconstruction';
import { useApp } from '../store/AppStore';
import type { Attempt, Scr } from '../hooks/useAttempt';
import type { useSmartCube } from '../hooks/useSmartCube';
import type { useSmartTimer } from '../hooks/useSmartTimer';
import { FlagHelp } from '../components/FlagHelp';
import { CubeView } from '../cube/CubeView';
import { SOLVED, applyAlg } from '../cube/facelets';
import { fmt, fmtAvg, fmtSolve } from '../lib/format';
import { summary } from '../lib/stats';
import { usesSmartCube } from '../services/scrambles';
import { ScrambleTrack } from '../components/ScrambleTrack';
import { ScrambleDraw } from '../components/ScrambleDraw';
import { EvolutionChart } from '../components/Chart';
/** O que um widget pode usar. Os dados continuam no Shell: ocultar um widget não desconecta nem interrompe nada. */
export interface WidgetCtx { at: Attempt; scr: Scr; cube: ReturnType<typeof useSmartCube>; timer: ReturnType<typeof useSmartTimer>; openDevices(): void }
/** Para criar um widget, acrescente-o a WIDGETS. `big`: exibido ampliado numa janela. */
export interface WidgetDef { id: string; title: string; about: string; body(p: { ctx: WidgetCtx; big: boolean }): ReactNode }

function ScrambleBody({ ctx: { at, scr }, big }: { ctx: WidgetCtx; big: boolean }) {
  const [copied, setCopied] = useState(''); const free = !scr.locked && !scr.loading && !at.frozen;
  const copy = async () => { try { await navigator.clipboard.writeText(at.scramble); setCopied('Copiado'); } catch { setCopied('Sem permissão'); } setTimeout(() => setCopied(''), 1500); };
  return (<div className={big ? 'w-scr big' : 'w-scr'}><ScrambleTrack at={at} scr={scr} />
    <div className="row tight"><button className="btn" disabled={!at.scramble} onClick={copy}>{copied || 'Copiar'}</button>{!scr.locked && <><button className="btn" disabled={!free || !scr.hasPrev} onClick={scr.prev}>Anterior</button><button className="btn" disabled={!free} onClick={scr.next}>Próximo</button></>}</div>
  </div>);
}
function CubeBody({ ctx: { at, cube }, big }: { ctx: WidgetCtx; big: boolean }) {
  const { session } = useApp(), ok = usesSmartCube(session.event), live = cube.status === 'connected' && ok;
  const preview = useMemo(() => (at.scramble ? applyAlg(SOLVED, at.scramble) : null), [at.scramble]);
  if (!ok) return (<><ScrambleDraw event={session.event} scramble={at.scramble} height={big ? 440 : 200} />
    <p className="k">{at.scramble ? 'Como o quebra-cabeça fica após o scramble' : 'Aguardando o scramble'}</p></>);
  const shown = live ? cube.facelets : preview ?? SOLVED;
  return (<><CubeView facelets={shown} height={big ? 440 : 190} zoom={big} gyro={live} />
    <p className="k">{live ? `Cubo ao vivo${cube.facelets === SOLVED ? ' · resolvido' : ''}` : preview ? 'Como o cubo fica após o scramble' : 'Aguardando o scramble'}{big ? ' · arraste para girar, role para aproximar' : ''}</p></>);
}
const SYNC = { none: '', syncing: 'Sincronizando…', synced: '', diverged: '', missed: 'Movimentos perdidos, ressincronizando…' };
const GAN: Record<string, string> = { hands_on: 'mãos no timer', hands_off: 'mãos removidas', get_set: 'pronto', running: 'cronometrando', stopped: 'parado' };
function DevicesBody({ ctx: { cube, timer, openDevices } }: { ctx: WidgetCtx }) {
  const bt = !!navigator.bluetooth, on = cube.status === 'connected', ton = timer.status === 'connected';
  const cubeEvent = usesSmartCube(useApp().session.event); // fora do 3x3 o Smart Cube não tem uso: só o timer aparece
  const row = (name: string, status: string, state: string, warn: string | undefined, act: ReactNode) => (<div className="dev"><span className="dot" data-on={state} /><div><b>{name}</b><div className="k">{status}</div>{warn && <div className="warn">{warn}</div>}</div>{act}</div>);
  const state = (s: string, lost: boolean) => (s === 'connected' ? 'on' : s === 'connecting' ? 'wait' : lost ? 'bad' : 'off');
  const label = (s: string) => (s === 'connecting' ? 'Conectando…' : 'Desconectado');
  return (<>
    {cubeEvent && row(on && cube.name ? cube.name : 'Smart Cube', on ? `Conectado${cube.battery != null ? ` · bateria ${cube.battery}%` : ''}` : label(cube.status), state(cube.status, cube.lost),
      (cube.needsFlag ? undefined : cube.error) ?? (cube.lost ? 'A conexão caiu. Conecte de novo.' : on && cube.battery != null && cube.battery <= 15 ? 'Bateria baixa' : SYNC[cube.sync] || undefined),
      on ? <button className="btn" onClick={cube.disconnect}>Desconectar</button> : <button className="btn" disabled={!bt || cube.status === 'connecting'} onClick={cube.connect}>Conectar</button>)}
    {cubeEvent && cube.needsFlag && <FlagHelp compact />}
    {row(timer.name, ton ? (timer.reading ? `Conectado${GAN[timer.view.phase] ? ' · ' + GAN[timer.view.phase] : ''}` : 'Pareado, sem leitura') : label(timer.status), ton && !timer.reading ? 'bad' : state(timer.status, timer.lost),
      timer.error ?? (timer.lost ? 'A conexão caiu. Conecte de novo.' : timer.warning),
      ton ? <button className="btn" onClick={timer.disconnect}>Desconectar</button> : <button className="btn" disabled={!bt || timer.status === 'connecting'} onClick={timer.connect}>Conectar</button>)}
    {!bt && <p className="k">Este navegador não tem Web Bluetooth. Use Chrome ou Edge.</p>}
    <button className="link" onClick={openDevices}>Detalhes e compatibilidade</button>
  </>);
}
/** Solve com Smart Cube ao vivo: giros e TPS durante a solve; ao terminar, o resultado com as fases do CFOP. */
function LiveBody({ ctx: { at } }: { ctx: WidgetCtx }) {
  const { session } = useApp(), c = at.core, running = c.phase === 'running' && at.method === 'cube';
  const movesEl = useRef<HTMLElement>(null), tpsEl = useRef<HTMLElement>(null), M = useRef(at); M.current = at;
  useEffect(() => { // como o mostrador do timer: desenhado direto no DOM a cada quadro, sem estado React
    if (!running) return; let raf = 0;
    const draw = () => {
      const a = M.current, n = a.training.machine.current.length, s = (performance.now() - a.core.t0) / 1000;
      if (movesEl.current) movesEl.current.textContent = String(n);
      if (tpsEl.current) tpsEl.current.textContent = s > 0.3 ? (n / s).toFixed(2) : '0.00';
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw); return () => cancelAnimationFrame(raf);
  }, [running]);
  const last = session.solves.find((s) => s.id === at.lastId && s.mv), moves = useMemo(() => decodeMoves(last?.mv), [last?.mv]);
  const a = useMemo(() => (last && moves.length ? analyze(startOf(last, moves), moves) : null), [last, moves]);
  if (at.method !== 'cube') return <p className="sub">Disponível no método Cubo Smart (3x3).</p>;
  if (running) return <dl className="facts mini"><div><dt>Giros</dt><dd ref={movesEl}>0</dd></div><div><dt>TPS</dt><dd ref={tpsEl}>0.00</dd></div></dl>;
  if (c.review === 'checking') return <p className="sub">Conferindo o estado final do cubo…</p>;
  if (!last || !a) return <p className="sub">Faça uma solve para ver giros e TPS ao vivo.</p>;
  return (<>
    <dl className="facts mini"><div><dt>Tempo</dt><dd>{fmtSolve(last)}</dd></div><div><dt>Giros</dt><dd>{a.moves}</dd></div><div><dt>TPS</dt><dd>{last.t > 0 ? (a.moves / (last.t / 1000)).toFixed(2) : '–'}</dd></div></dl>
    <table className="recon-t"><tbody>{a.stages.map((s) => <tr key={s.key}><td><span className={'dot rb-' + s.key} />{STAGE_LABEL[s.key]}{s.key === 'oll' || s.key === 'pll' ? ` · ${caseName(s.case)}` : ''}</td><td>{((s.to - s.from) / 1000).toFixed(2)}</td><td>{s.moves.length} giros</td></tr>)}</tbody></table>
  </>);
}
function InfoBody({ big }: { big: boolean }) {
  const { session } = useApp(), s = useMemo(() => summary(session.solves), [session.solves]);
  const facts: [string, string][] = [['Solves', String(s.count)], ['Melhor', fmt(s.best)], ['Média', fmtAvg(s.mean)], ['Pior', fmt(s.worst)], ['DNF', String(s.count - s.ok)], ['Melhor Ao5', fmtAvg(s.avg[5].best)]];
  return (<><dl className="facts mini">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>{big && <EvolutionChart solves={session.solves} />}</>);
}
export const WIDGETS: WidgetDef[] = [
  { id: 'scramble', title: 'Scramble', about: 'Scramble atual, com cópia e progresso do cubo', body: (p) => <ScrambleBody {...p} /> },
  { id: 'cube', title: 'Cubo / desenho do scramble', about: 'Cubo ao vivo no 3x3, ou o desenho do scramble em qualquer modalidade', body: (p) => <CubeBody {...p} /> },
  { id: 'devices', title: 'Dispositivos', about: 'Smart Cube (só no 3x3) e GAN Smart Timer ou Halo', body: (p) => <DevicesBody ctx={p.ctx} /> },
  { id: 'live', title: 'Solve ao vivo', about: 'Cubo Smart: giros e TPS durante a solve, e o resultado com as fases do CFOP', body: (p) => <LiveBody ctx={p.ctx} /> },
  { id: 'info', title: 'Resumo da sessão', about: 'Números principais; ampliado, mostra o gráfico', body: (p) => <InfoBody big={p.big} /> },
];
