import { LOCALE, tl } from '../lib/i18n';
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
import { countSolves, dayKey, dayTime, histogram, practiceDays, spanOf, streaks, type Span } from '../lib/insights';
import { groupStats, smartSolve, smartSolves, startOf } from '../lib/smartStats';
import { eventLabel, usesSmartCube } from '../services/scrambles';
import { goalKey } from '../lib/relay';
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
function CubeBody({ ctx: { at, scr, cube }, big }: { ctx: WidgetCtx; big: boolean }) {
  const { session, set, patchSettings } = useApp(), live = cube.status === 'connected' && usesSmartCube(session.event), view = set.draw3d ?? live ? '3D' : '2D', h = big ? 440 : '100%';
  if (session.event === '333mbf' && !at.scramble) return <p className="sub">{tl`O Multi-Blind não usa scramble do app: cada um embaralha os próprios cubos.`}</p>;
  return (<div className="w-cube"><div className="w-art">{live ? (view === '3D' ? <CubeView facelets={cube.facelets} height={h} zoom={big} gyro /> : <CubeNet facelets={cube.facelets} height={h} />) : <ScrambleDraw event={session.event} scramble={scr.part ?? at.scramble} height={h} view={view} />}</div>
    <div className="row between"><span className="k">{live ? (cube.facelets === SOLVED ? tl`Ao vivo · resolvido` : tl`Ao vivo`) : at.scramble ? tl`Após o scramble` : tl`Aguardando o scramble`}</span>
      <div className="seg small" role="group" aria-label={tl`Visualização`}>{(['2D', '3D'] as const).map((v) => <button key={v} className={view === v ? 'on' : ''} aria-pressed={view === v} onClick={() => patchSettings({ draw3d: v === '3D' })}>{v}</button>)}</div></div></div>);
}
const SYNC = { none: '', syncing: tl`Sincronizando…`, synced: '', diverged: '', missed: tl`Movimentos perdidos, ressincronizando…` };
const GAN: Record<string, string> = { hands_on: tl`mãos no timer`, hands_off: tl`mãos removidas`, get_set: tl`pronto`, running: tl`cronometrando`, stopped: tl`parado` };
function DevicesBody({ ctx: { cube, timer, openDevices } }: { ctx: WidgetCtx }) {
  const bt = !!navigator.bluetooth, on = cube.status === 'connected', ton = timer.status === 'connected';
  const cubeEvent = usesSmartCube(useApp().session.event); // fora do 3x3 o Smart Cube não tem uso: só o timer aparece
  const wired = 'wired' in timer; // o timer com cabo entra pelo microfone: não depende do Bluetooth
  const row = (name: string, status: string, state: string, warn: string | undefined, act: ReactNode) => (<div className="dev"><span className="dot" data-on={state} /><div><b>{name}</b><div className="k">{status}</div>{warn && <div className="warn">{warn}</div>}</div>{act}</div>);
  const state = (s: string, lost: boolean) => (s === 'connected' ? 'on' : s === 'connecting' ? 'wait' : lost ? 'bad' : 'off');
  const label = (s: string) => (s === 'connecting' ? tl`Conectando…` : tl`Desconectado`);
  return (<>
    {cubeEvent && row(on && cube.name ? cube.name : 'Smart Cube', on ? tl`Conectado${cube.battery != null ? tl` · bateria ${cube.battery}%` : ''}` : label(cube.status), state(cube.status, cube.lost),
      (cube.needsFlag ? undefined : cube.error) ?? (cube.lost ? tl`A conexão caiu. Conecte de novo.` : on && cube.battery != null && cube.battery <= 15 ? tl`Bateria baixa` : SYNC[cube.sync] || undefined),
      on ? <button className="btn" onClick={cube.disconnect}>{tl`Desconectar`}</button> : <button className="btn" disabled={!bt || cube.status === 'connecting'} onClick={cube.connect}>{tl`Conectar`}</button>)}
    {cubeEvent && cube.needsFlag && <FlagHelp compact />}
    {row(ton || wired ? timer.name : 'Smart Timer', ton ? (timer.reading ? tl`Conectado${GAN[timer.view.phase] ? ' · ' + GAN[timer.view.phase] : ''}` : wired ? tl`Ouvindo, sem sinal` : tl`Pareado, sem leitura`) : label(timer.status), ton && !timer.reading ? 'bad' : state(timer.status, timer.lost),
      timer.error ?? (timer.lost ? tl`A conexão caiu. Conecte de novo.` : timer.warning),
      ton ? <button className="btn" onClick={timer.disconnect}>{tl`Desconectar`}</button> : <button className="btn" disabled={(!bt && !wired) || timer.status === 'connecting'} onClick={timer.connect}>{tl`Conectar`}</button>)}
    {!bt && <p className="k">{tl`Este navegador não tem Web Bluetooth. Use Chrome ou Edge.`}</p>}
    <button className="link" onClick={openDevices}>{tl`Detalhes e compatibilidade`}</button>
  </>);
}
const Facts = ({ xs }: { xs: [string, ReactNode][] }) => <dl className="facts mini">{xs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
/** Solve com Smart Cube ao vivo: giros e TPS durante a solve; ao terminar, o resultado com as fases do CFOP. */
function LiveBody({ ctx: { at } }: { ctx: WidgetCtx }) {
  const { session } = useApp(), c = at.core, running = c.phase === 'running' && at.method === 'cube';
  const last = session.solves.find((s) => s.id === at.lastId && s.mv), a = useMemo(() => (last ? smartSolve(last)?.a : null), [last]);
  if (at.method !== 'cube') return <p className="sub">{tl`Disponível no método Smart Cube (3x3).`}</p>;
  if (running) return <LiveTps at={at} className="facts live" />;
  if (c.review === 'checking') return <p className="sub">{tl`Conferindo o estado final do cubo…`}</p>;
  if (!last || !a) return <p className="sub">{tl`Faça uma solve para ver giros e TPS ao vivo.`}</p>;
  return (<><Facts xs={[[tl`Tempo`, fmtSolve(last)], [tl`Giros`, a.moves], ['TPS', last.t > 0 ? (a.moves / (last.t / 1000)).toFixed(2) : '–']]} />
    <ul className="phases">{a.stages.map((s) => <li key={s.key}><span className={'dot rb-' + s.key} />{STAGE_LABEL[s.key]}{s.key === 'oll' || s.key === 'pll' ? ` ${caseName(s.case)}` : ''}<b>{((s.to - s.from) / 1000).toFixed(2)}</b></li>)}</ul></>);
}
function InfoBody({ ctx, big }: { ctx: WidgetCtx; big: boolean }) {
  const { session } = useApp(), m = useMetric(), s = useMemo(() => summary(session.solves, m.value, m.defs), [session.solves, m]), d = m.defs[0];
  return (<><Facts xs={[['Solves', s.count], [tl`Melhor`, m.single(s.best)], [tl`Média`, m.avg(s.mean)], [tl`Pior`, m.single(s.worst)], ['DNF', s.count - s.ok], d ? [tl`Melhor ${d.label}`, m.avg(s.avg[d.n].best)] : [tl`Válidos`, s.ok]]} />{big ? <EvolutionChart solves={session.solves} event={session.event} /> : <button className="link" onClick={ctx.openStats}>{tl`Abrir estatísticas`}</button>}</>);
}
/** O que a próxima solve pode fazer com cada média. */
function NextBody() {
  const { session } = useApp(), m = useMetric(), list = session.solves, st = useMemo(() => summary(list, m.value, m.defs), [list, m]), fm = m.kind === 'fm';
  const rows = m.defs.filter((d) => d.n <= 1000).map((d) => { const best = st.avg[d.n].best; return { d, x: nextAverage(list, d, best == null || best === INF ? null : best - (fm ? 0.01 : 10), m.value) }; }).filter((r) => r.x).slice(0, 4);
  if (!rows.length) return <p className="sub">{tl`Faltam solves para prever a próxima média.`}</p>;
  const need = (n: number | null) => (n == null ? tl`não dá` : n === INF ? tl`qualquer` : m.single(fm ? Math.floor(n) : n));
  return (<><table className="mini-t"><thead><tr><th></th><th>{tl`Melhor caso`}</th><th>{tl`Pior caso`}</th><th>{tl`Para recorde`}</th></tr></thead><tbody>{rows.map(({ d, x }) => <tr key={d.n}><th>{d.label}</th><td>{m.avg(x!.best)}</td><td>{m.avg(x!.worst)}</td><td className="hi">{need(x!.need)}</td></tr>)}</tbody></table>
    <p className="k">{tl`Para recorde: tempo da próxima solve que bate a melhor média da sessão.`}</p></>);
}
function HistBody({ big }: { big: boolean }) {
  const { session } = useApp(), m = useMetric(), v = useMemo(() => session.solves.map((s) => (m.kind === 'mbf' ? m.chart(s) ?? INF : m.value(s))), [session.solves, m]), bins = useMemo(() => histogram(v, 12), [v]);
  return <HistogramChart small={!big} bins={bins} dnf={v.filter((x) => x === INF).length} fmt={(x) => (m.kind === 'time' ? fmt(x) : String(Math.round(x * 100) / 100))} unit={m.kind === 'time' ? 's' : m.unit} />;
}
function GoalBody({ ctx }: { ctx: WidgetCtx }) {
  const { session, set } = useApp(), m = useMetric(), goal = set.goals?.[goalKey(session)];
  return goal ? <GoalNow goal={goal} list={session.solves} m={m} /> : <><p className="sub">{tl`Nenhuma meta para esta modalidade.`}</p><button className="btn" onClick={ctx.openStats}>{tl`Definir meta`}</button></>;
}
function TodayBody() {
  const a = useApp(), all = useMemo(() => a.sessions.flatMap((s) => s.solves), [a.sessions]), days = useMemo(() => practiceDays(all), [all]), now = Date.now(), key = dayKey(now), st = streaks(new Set(days.keys()), now);
  const ms = useMemo(() => all.reduce((n, s) => (dayKey(s.ts) === key ? n + s.t : n), 0), [all, key]), min = Math.round(ms / 60000), d = (n: number) => `${n} ${n === 1 ? tl`dia` : tl`dias`}`;
  return (<><Facts xs={[[tl`Solves hoje`, days.get(key) ?? 0], [tl`Resolvendo`, min >= 60 ? `${Math.floor(min / 60)} h ${min % 60}` : `${min} min`], [tl`Sequência`, d(st.current)]]} /><p className="k">{tl`Todas as modalidades. Melhor sequência: ${d(st.best)}.`}</p></>);
}
const SPANS: [Span, string][] = [['day', tl`Dia`], ['week', tl`Semana`], ['month', tl`Mês`], ['custom', tl`Período`]];
/** Quantos solves em um dia, semana, mês ou período escolhido, somando todas as sessões. As setas andam para trás e para frente. */
function CountBody() {
  const a = useApp(), pref = a.set.count ?? { by: 'day' as Span }, now = Date.now(), today = dayKey(now), [back, setBack] = useState(0), save = (p: Partial<typeof pref>) => a.patchSettings({ count: { ...pref, ...p } });
  const custom = pref.by === 'custom', from0 = pref.from ?? '', to0 = pref.to ?? '', { from, to } = pref.by === 'custom' ? { from: from0, to: to0 } : spanOf(pref.by, now, back);
  const c = useMemo(() => countSolves(a.sessions, from, to), [a.sessions, from, to]), date = (k: string, o: Intl.DateTimeFormatOptions) => new Date(dayTime(k)).toLocaleDateString(LOCALE, o), short = { day: '2-digit', month: 'short' } as const;
  const label = pref.by === 'day' ? (back === 0 ? tl`Hoje` : back === 1 ? tl`Ontem` : date(from, { weekday: 'short', ...short, year: 'numeric' })) : pref.by === 'week' ? `${date(from, short)} a ${date(to, short)}` : pref.by === 'month' ? date(from, { month: 'long', year: 'numeric' }) : '';
  return (<div className="count"><div className="seg small" role="group" aria-label={tl`Contar por`}>{SPANS.map(([id, l]) => <button key={id} className={pref.by === id ? 'on' : ''} aria-pressed={pref.by === id} onClick={() => { setBack(0); save({ by: id }); }}>{l}</button>)}</div>
    {custom ? <div className="count-dates"><label>{tl`De`}<input type="date" value={from0} max={to0 || today} onChange={(e) => save({ from: e.target.value })} /></label><label>{tl`Até`}<input type="date" value={to0} min={from0 || undefined} max={today} onChange={(e) => save({ to: e.target.value })} /></label></div>
      : <div className="count-nav"><button className="icon" aria-label={tl`Período anterior`} onClick={() => setBack(back + 1)}>←</button><b>{label}</b><button className="icon" aria-label={tl`Período seguinte`} disabled={!back} onClick={() => setBack(back - 1)}>→</button></div>}
    <p><b className="big-n">{c.total.toLocaleString(LOCALE)}</b> {c.total === 1 ? 'solve' : 'solves'}{c.days > 1 && <span className="k"> {tl`· ${Math.round(c.total / c.days).toLocaleString(LOCALE)} por dia de prática`}</span>}</p>
    {c.events.length > 0 && <ul>{c.events.map(([e, n]) => <li key={e}>{eventLabel(e)}<b>{n.toLocaleString(LOCALE)}</b></li>)}</ul>}</div>);
}
export const CrossColor = ({ any }: { any?: boolean }) => { const { set, patchSettings } = useApp(), v = set.cross ?? 'U'; return <select aria-label={tl`Cor da cruz`} value={!any && v === 'any' ? 'U' : v} onChange={(e) => { e.currentTarget.blur(); patchSettings({ cross: e.target.value }); }}>{[...'UDFBRL'].map((f) => <option key={f} value={f}>{tl`Cruz ${COLOR[f]}`}</option>)}{any && <option value="any">{tl`Qualquer cor`}</option>}</select>; };
/** Menor cruz possível do scramble atual. A solução fica escondida até a pessoa pedir; depois da solve com Smart Cube, compara. */
function CrossBody({ ctx: { at } }: { ctx: WidgetCtx }) {
  const { session, set } = useApp(), color = set.cross ?? 'U', scr = at.scramble, [open, setOpen] = useState('');
  const best = useMemo(() => { const s = scr && applyAlg(SOLVED, scr); return s ? bestCross(s, color === 'any' ? undefined : color)[0] : null; }, [scr, color]);
  const last = session.solves.at(-1), done = useMemo(() => { const x = last && smartSolve(last); return x ? { mine: x.a.stages[0]?.moves.length ?? 0, best: bestCross(startOf(x.solve, x.moves), x.a.cross)[0]?.length } : null; }, [last]);
  return (<><CrossColor any />
    {!best ? <p className="sub">{tl`Aguardando o scramble.`}</p> : <><p><b className="big-n">{best.length}</b> {tl`${best.length === 1 ? tl`giro` : tl`giros`} na cruz ${COLOR[best.color]} ótima`}</p>
      {open === scr ? <p className="mono wrap">{[best.hold, ...best.moves].filter(Boolean).join(' ') || tl`já está pronta`}</p> : <button className="btn" onClick={() => setOpen(scr)}>{tl`Mostrar solução`}</button>}</>}
    {done?.best != null && <p className="k">{tl`Na última solve você fez a cruz em ${done.mine}; a ótima tinha ${done.best}.`}</p>}</>);
}
function StagesBody() {
  const { session } = useApp(), xs = useMemo(() => smartSolves(session.solves, 100), [session.solves]), g = useMemo(() => groupStats(xs), [xs]);
  return g.length ? <><ShareBar g={g} /><GroupTable g={g} /></> : <p className="sub">{tl`Faça solves com o Smart Cube para ver a média de cada fase.`}</p>;
}
export const holdOf = (color: string) => HOLD['URFDLB'.indexOf(color)];
export const WIDGETS: WidgetDef[] = [
  { id: 'cube', title: tl`Cubo`, about: tl`O cubo ao vivo ou o desenho do scramble, em 2D ou 3D`, body: (p) => <CubeBody {...p} /> },
  { id: 'live', title: tl`Solve ao vivo`, about: tl`Smart Cube: giros e TPS durante a solve, e o resultado com as fases do CFOP`, body: (p) => <LiveBody ctx={p.ctx} /> },
  { id: 'next', title: tl`Próxima média`, about: tl`Melhor e pior média possíveis, e o tempo que a próxima solve precisa ter para um recorde da sessão`, body: () => <NextBody /> },
  { id: 'info', title: tl`Resumo`, about: tl`Números principais; ampliado, mostra o gráfico`, body: (p) => <InfoBody {...p} /> },
  { id: 'devices', title: tl`Dispositivos`, about: tl`Smart Cube (só no 3x3) e Smart Timer`, body: (p) => <DevicesBody ctx={p.ctx} /> },
  { id: 'evo', title: tl`Evolução`, about: tl`Gráfico das últimas 50 solves com as médias`, off: true, body: ({ big }) => <EvoBody big={big} /> },
  { id: 'hist', title: tl`Distribuição`, about: tl`Quantas solves em cada faixa de tempo`, off: true, body: ({ big }) => <HistBody big={big} /> },
  { id: 'goal', title: tl`Meta`, about: tl`Progresso até a meta definida em Estatísticas`, off: true, body: (p) => <GoalBody ctx={p.ctx} /> },
  { id: 'today', title: tl`Hoje`, about: tl`Solves do dia, tempo resolvendo e dias seguidos de prática`, off: true, body: () => <TodayBody /> },
  { id: 'count', title: tl`Solves por data`, about: tl`Quantos solves em um dia, semana, mês ou período escolhido`, off: true, body: () => <CountBody /> },
  { id: 'cross', title: tl`Cruz ótima`, about: tl`Menor cruz do scramble atual no 3x3, com a solução escondida até você pedir`, off: true, body: (p) => <CrossBody ctx={p.ctx} /> },
  { id: 'stages', title: tl`Fases do CFOP`, about: tl`Smart Cube: tempo médio de cruz, F2L, OLL e PLL`, off: true, body: () => <StagesBody /> },
];
export const WIDGETS_OFF = WIDGETS.filter((w) => w.off).map((w) => w.id);
function EvoBody({ big }: { big: boolean }) { const { session } = useApp(); return <EvolutionChart solves={session.solves} event={session.event} last={big ? undefined : 50} />; }
