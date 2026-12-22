import { useMemo, useState, type ReactNode } from 'react';
import { HOLD, STAGE_LABEL } from '../cube/cfop';
import { bestCross } from '../cube/cross';
import { COLOR, caseName } from '../panels/Reconstruction';
import { useApp } from '../store/AppStore';
import type { Attempt, Scr } from '../hooks/useAttempt';
import type { useSmartCube } from '../hooks/useSmartCube';
import type { useSmartTimer } from '../hooks/useSmartTimer';
import type { useCableTimer } from '../hooks/useCableTimer';
import { useMetric } from '../hooks/useMetric';
import { FlagHelp } from '../components/FlagHelp';
import { CubeView } from '../cube/CubeView';
import { CubeNet } from '../components/CubeNet';
import { SOLVED, applyAlg } from '../cube/facelets';
import { INF, fmt, fmtSolve } from '../lib/format';
import { nextAverage, summary } from '../lib/stats';
import { dayKey, histogram, practiceDays, streaks } from '../lib/insights';
import { groupStats, smartSolve, smartSolves, startOf } from '../lib/smartStats';
import { usesSmartCube } from '../services/scrambles';
import { ScrambleDraw } from '../components/ScrambleDraw';
import { EvolutionChart } from '../components/Chart';
import { HistogramChart } from '../components/StatsCharts';
import { GoalNow } from '../components/GoalNow';
import { LiveTps } from '../timer/LiveTps';
import { GroupTable, ShareBar } from '../components/SmartStats';
/** O que um widget pode usar. Os dados continuam no Shell: ocultar um widget não desconecta nem interrompe nada. */
export interface WidgetCtx { at: Attempt; scr: Scr; cube: ReturnType<typeof useSmartCube>; timer: ReturnType<typeof useSmartTimer> | ReturnType<typeof useCableTimer>; openDevices(): void; openStats(): void }
/** Para criar um widget, acrescente-o a WIDGETS. `big`: exibido ampliado numa janela. `off`: começa escondido. */
export interface WidgetDef { id: string; title: string; about: string; off?: boolean; body(p: { ctx: WidgetCtx; big: boolean }): ReactNode }

/** O mesmo desenho e o mesmo seletor 2D/3D em todas as modalidades, com ou sem Smart Cube. Ao vivo, começa em 3D. */
function CubeBody({ ctx: { at, cube }, big }: { ctx: WidgetCtx; big: boolean }) {
  const { session, set, patchSettings } = useApp(), live = cube.status === 'connected' && usesSmartCube(session.event), view = set.draw3d ?? live ? '3D' : '2D', h = big ? 440 : '100%';
  if (session.event === '333mbf' && !at.scramble) return <p className="sub">O Multi-Blind não usa scramble do app: cada um embaralha os próprios cubos.</p>;
  return (<div className="w-cube"><div className="w-art">{live ? (view === '3D' ? <CubeView facelets={cube.facelets} height={h} zoom={big} gyro /> : <CubeNet facelets={cube.facelets} height={h} />) : <ScrambleDraw event={session.event} scramble={at.scramble} height={h} view={view} />}</div>
    <div className="row between"><span className="k">{live ? (cube.facelets === SOLVED ? 'Ao vivo · resolvido' : 'Ao vivo') : at.scramble ? 'Após o scramble' : 'Aguardando o scramble'}</span>
      <div className="seg small" role="group" aria-label="Visualização">{(['2D', '3D'] as const).map((v) => <button key={v} className={view === v ? 'on' : ''} aria-pressed={view === v} onClick={() => patchSettings({ draw3d: v === '3D' })}>{v}</button>)}</div></div></div>);
}
const SYNC = { none: '', syncing: 'Sincronizando…', synced: '', diverged: '', missed: 'Movimentos perdidos, ressincronizando…' };
const GAN: Record<string, string> = { hands_on: 'mãos no timer', hands_off: 'mãos removidas', get_set: 'pronto', running: 'cronometrando', stopped: 'parado' };
function DevicesBody({ ctx: { cube, timer, openDevices } }: { ctx: WidgetCtx }) {
  const bt = !!navigator.bluetooth, on = cube.status === 'connected', ton = timer.status === 'connected';
  const cubeEvent = usesSmartCube(useApp().session.event); // fora do 3x3 o Smart Cube não tem uso: só o timer aparece
  const wired = 'wired' in timer; // o timer com cabo entra pelo microfone: não depende do Bluetooth
  const row = (name: string, status: string, state: string, warn: string | undefined, act: ReactNode) => (<div className="dev"><span className="dot" data-on={state} /><div><b>{name}</b><div className="k">{status}</div>{warn && <div className="warn">{warn}</div>}</div>{act}</div>);
  const state = (s: string, lost: boolean) => (s === 'connected' ? 'on' : s === 'connecting' ? 'wait' : lost ? 'bad' : 'off');
  const label = (s: string) => (s === 'connecting' ? 'Conectando…' : 'Desconectado');
  return (<>
    {cubeEvent && row(on && cube.name ? cube.name : 'Smart Cube', on ? `Conectado${cube.battery != null ? ` · bateria ${cube.battery}%` : ''}` : label(cube.status), state(cube.status, cube.lost),
      (cube.needsFlag ? undefined : cube.error) ?? (cube.lost ? 'A conexão caiu. Conecte de novo.' : on && cube.battery != null && cube.battery <= 15 ? 'Bateria baixa' : SYNC[cube.sync] || undefined),
      on ? <button className="btn" onClick={cube.disconnect}>Desconectar</button> : <button className="btn" disabled={!bt || cube.status === 'connecting'} onClick={cube.connect}>Conectar</button>)}
    {cubeEvent && cube.needsFlag && <FlagHelp compact />}
    {row(ton || wired ? timer.name : 'Smart Timer', ton ? (timer.reading ? `Conectado${GAN[timer.view.phase] ? ' · ' + GAN[timer.view.phase] : ''}` : wired ? 'Ouvindo, sem sinal' : 'Pareado, sem leitura') : label(timer.status), ton && !timer.reading ? 'bad' : state(timer.status, timer.lost),
      timer.error ?? (timer.lost ? 'A conexão caiu. Conecte de novo.' : timer.warning),
      ton ? <button className="btn" onClick={timer.disconnect}>Desconectar</button> : <button className="btn" disabled={(!bt && !wired) || timer.status === 'connecting'} onClick={timer.connect}>Conectar</button>)}
    {!bt && <p className="k">Este navegador não tem Web Bluetooth. Use Chrome ou Edge.</p>}
    <button className="link" onClick={openDevices}>Detalhes e compatibilidade</button>
  </>);
}
const Facts = ({ xs }: { xs: [string, ReactNode][] }) => <dl className="facts mini">{xs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
/** Solve com Smart Cube ao vivo: giros e TPS durante a solve; ao terminar, o resultado com as fases do CFOP. */
function LiveBody({ ctx: { at } }: { ctx: WidgetCtx }) {
  const { session } = useApp(), c = at.core, running = c.phase === 'running' && at.method === 'cube';
  const last = session.solves.find((s) => s.id === at.lastId && s.mv), a = useMemo(() => (last ? smartSolve(last)?.a : null), [last]);
  if (at.method !== 'cube') return <p className="sub">Disponível no método Smart Cube (3x3).</p>;
  if (running) return <LiveTps at={at} className="facts live" />;
  if (c.review === 'checking') return <p className="sub">Conferindo o estado final do cubo…</p>;
  if (!last || !a) return <p className="sub">Faça uma solve para ver giros e TPS ao vivo.</p>;
  return (<><Facts xs={[['Tempo', fmtSolve(last)], ['Giros', a.moves], ['TPS', last.t > 0 ? (a.moves / (last.t / 1000)).toFixed(2) : '–']]} />
    <ul className="phases">{a.stages.map((s) => <li key={s.key}><span className={'dot rb-' + s.key} />{STAGE_LABEL[s.key]}{s.key === 'oll' || s.key === 'pll' ? ` ${caseName(s.case)}` : ''}<b>{((s.to - s.from) / 1000).toFixed(2)}</b></li>)}</ul></>);
}
function InfoBody({ ctx, big }: { ctx: WidgetCtx; big: boolean }) {
  const { session } = useApp(), m = useMetric(), s = useMemo(() => summary(session.solves, m.value, m.defs), [session.solves, m]), d = m.defs[0];
  return (<><Facts xs={[['Solves', s.count], ['Melhor', m.single(s.best)], ['Média', m.avg(s.mean)], ['Pior', m.single(s.worst)], ['DNF', s.count - s.ok], d ? [`Melhor ${d.label}`, m.avg(s.avg[d.n].best)] : ['Válidos', s.ok]]} />{big ? <EvolutionChart solves={session.solves} event={session.event} /> : <button className="link" onClick={ctx.openStats}>Abrir estatísticas</button>}</>);
}
/** O que a próxima solve pode fazer com cada média. */
function NextBody() {
  const { session } = useApp(), m = useMetric(), list = session.solves, st = useMemo(() => summary(list, m.value, m.defs), [list, m]), fm = m.kind === 'fm';
  const rows = m.defs.filter((d) => d.n <= 1000).map((d) => { const best = st.avg[d.n].best; return { d, x: nextAverage(list, d, best == null || best === INF ? null : best - (fm ? 0.01 : 10), m.value) }; }).filter((r) => r.x).slice(0, 4);
  if (!rows.length) return <p className="sub">Faltam solves para prever a próxima média.</p>;
  const need = (n: number | null) => (n == null ? 'não dá' : n === INF ? 'qualquer' : m.single(fm ? Math.floor(n) : n));
  return (<><table className="mini-t"><thead><tr><th></th><th>Melhor caso</th><th>Pior caso</th><th>Para recorde</th></tr></thead><tbody>{rows.map(({ d, x }) => <tr key={d.n}><th>{d.label}</th><td>{m.avg(x!.best)}</td><td>{m.avg(x!.worst)}</td><td className="hi">{need(x!.need)}</td></tr>)}</tbody></table>
    <p className="k">Para recorde: tempo da próxima solve que bate a melhor média da sessão.</p></>);
}
function HistBody({ big }: { big: boolean }) {
  const { session } = useApp(), m = useMetric(), v = useMemo(() => session.solves.map((s) => (m.kind === 'mbf' ? m.chart(s) ?? INF : m.value(s))), [session.solves, m]), bins = useMemo(() => histogram(v, 12), [v]);
  return <HistogramChart small={!big} bins={bins} dnf={v.filter((x) => x === INF).length} fmt={(x) => (m.kind === 'time' ? fmt(x) : String(Math.round(x * 100) / 100))} unit={m.kind === 'time' ? 's' : m.unit} />;
}
function GoalBody({ ctx }: { ctx: WidgetCtx }) {
  const { session, set } = useApp(), m = useMetric(), goal = set.goals?.[session.event];
  return goal ? <GoalNow goal={goal} list={session.solves} m={m} /> : <><p className="sub">Nenhuma meta para esta modalidade.</p><button className="btn" onClick={ctx.openStats}>Definir meta</button></>;
}
function TodayBody() {
  const a = useApp(), all = useMemo(() => a.sessions.flatMap((s) => s.solves), [a.sessions]), days = useMemo(() => practiceDays(all), [all]), now = Date.now(), key = dayKey(now), st = streaks(new Set(days.keys()), now);
  const ms = useMemo(() => all.reduce((n, s) => (dayKey(s.ts) === key ? n + s.t : n), 0), [all, key]), min = Math.round(ms / 60000), d = (n: number) => `${n} ${n === 1 ? 'dia' : 'dias'}`;
  return (<><Facts xs={[['Solves hoje', days.get(key) ?? 0], ['Resolvendo', min >= 60 ? `${Math.floor(min / 60)} h ${min % 60}` : `${min} min`], ['Sequência', d(st.current)]]} /><p className="k">Todas as modalidades. Melhor sequência: {d(st.best)}.</p></>);
}
export const CrossColor = ({ any }: { any?: boolean }) => { const { set, patchSettings } = useApp(), v = set.cross ?? 'U'; return <select aria-label="Cor da cruz" value={!any && v === 'any' ? 'U' : v} onChange={(e) => { e.currentTarget.blur(); patchSettings({ cross: e.target.value }); }}>{[...'UDFBRL'].map((f) => <option key={f} value={f}>Cruz {COLOR[f]}</option>)}{any && <option value="any">Qualquer cor</option>}</select>; };
/** Menor cruz possível do scramble atual. A solução fica escondida até a pessoa pedir; depois da solve com Smart Cube, compara. */
function CrossBody({ ctx: { at } }: { ctx: WidgetCtx }) {
  const { session, set } = useApp(), color = set.cross ?? 'U', scr = at.scramble, [open, setOpen] = useState('');
  const best = useMemo(() => { const s = scr && applyAlg(SOLVED, scr); return s ? bestCross(s, color === 'any' ? undefined : color)[0] : null; }, [scr, color]);
  const last = session.solves.at(-1), done = useMemo(() => { const x = last && smartSolve(last); return x ? { mine: x.a.stages[0]?.moves.length ?? 0, best: bestCross(startOf(x.solve, x.moves), x.a.cross)[0]?.length } : null; }, [last]);
  return (<><CrossColor any />
    {!best ? <p className="sub">Aguardando o scramble.</p> : <><p><b className="big-n">{best.length}</b> {best.length === 1 ? 'giro' : 'giros'} na cruz {COLOR[best.color]} ótima</p>
      {open === scr ? <p className="mono wrap">{[best.hold, ...best.moves].filter(Boolean).join(' ') || 'já está pronta'}</p> : <button className="btn" onClick={() => setOpen(scr)}>Mostrar solução</button>}</>}
    {done?.best != null && <p className="k">Na última solve você fez a cruz em {done.mine}; a ótima tinha {done.best}.</p>}</>);
}
function StagesBody() {
  const { session } = useApp(), xs = useMemo(() => smartSolves(session.solves, 100), [session.solves]), g = useMemo(() => groupStats(xs), [xs]);
  return g.length ? <><ShareBar g={g} /><GroupTable g={g} /></> : <p className="sub">Faça solves com o Smart Cube para ver a média de cada fase.</p>;
}
export const holdOf = (color: string) => HOLD['URFDLB'.indexOf(color)];
export const WIDGETS: WidgetDef[] = [
  { id: 'cube', title: 'Cubo', about: 'O cubo ao vivo ou o desenho do scramble, em 2D ou 3D', body: (p) => <CubeBody {...p} /> },
  { id: 'live', title: 'Solve ao vivo', about: 'Smart Cube: giros e TPS durante a solve, e o resultado com as fases do CFOP', body: (p) => <LiveBody ctx={p.ctx} /> },
  { id: 'next', title: 'Próxima média', about: 'Melhor e pior média possíveis, e o tempo que a próxima solve precisa ter para um recorde da sessão', body: () => <NextBody /> },
  { id: 'info', title: 'Resumo', about: 'Números principais; ampliado, mostra o gráfico', body: (p) => <InfoBody {...p} /> },
  { id: 'devices', title: 'Dispositivos', about: 'Smart Cube (só no 3x3) e Smart Timer', body: (p) => <DevicesBody ctx={p.ctx} /> },
  { id: 'evo', title: 'Evolução', about: 'Gráfico das últimas 50 solves com as médias', off: true, body: ({ big }) => <EvoBody big={big} /> },
  { id: 'hist', title: 'Distribuição', about: 'Quantas solves em cada faixa de tempo', off: true, body: ({ big }) => <HistBody big={big} /> },
  { id: 'goal', title: 'Meta', about: 'Progresso até a meta definida em Estatísticas', off: true, body: (p) => <GoalBody ctx={p.ctx} /> },
  { id: 'today', title: 'Hoje', about: 'Solves do dia, tempo resolvendo e dias seguidos de prática', off: true, body: () => <TodayBody /> },
  { id: 'cross', title: 'Cruz ótima', about: 'Menor cruz do scramble atual no 3x3, com a solução escondida até você pedir', off: true, body: (p) => <CrossBody ctx={p.ctx} /> },
  { id: 'stages', title: 'Fases do CFOP', about: 'Smart Cube: tempo médio de cruz, F2L, OLL e PLL', off: true, body: () => <StagesBody /> },
];
export const WIDGETS_OFF = WIDGETS.filter((w) => w.off).map((w) => w.id);
function EvoBody({ big }: { big: boolean }) { const { session } = useApp(); return <EvolutionChart solves={session.solves} event={session.event} last={big ? undefined : 50} />; }
