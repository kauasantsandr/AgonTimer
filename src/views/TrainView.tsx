import { tl } from '../lib/i18n';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useApp } from '../store/AppStore';
import type { CubeUpdate, useSmartCube } from '../hooks/useSmartCube';
import { CASES, Drill, drillMean, drillStart, logDrill, pickCase, type Case, type DrillSet } from '../cube/drill';
import { etpsOf, perSecond, rate, run } from '../cube/cfop';
import { SOLVED } from '../cube/facelets';
import { CubeView } from '../cube/CubeView';
import { COLOR } from '../panels/Reconstruction';
import { CrossColor, holdOf } from '../widgets/registry';
import { CaseArt } from '../components/SmartStats';
import { FlagHelp } from '../components/FlagHelp';
import { Icon } from '../components/Icon';
import { Ask } from '../components/Dialog';
const s2 = (ms: number) => (ms / 1000).toFixed(2), AUF = ['', 'U', 'U2', "U'"], UNDO: Record<string, string> = { '': '', U: "U' ", U2: 'U2 ', "U'": 'U ' };
const nameOf = (c: Case) => (c.set === 'oll' ? `OLL ${c.name}` : `PLL ${c.name}`);
type Cur = { drill: Drill; auf: string };
/** Treino de algoritmos: o app mostra um caso de OLL ou PLL e o Smart Cube confere a execução. O cubo de verdade pode estar em qualquer estado. */
export function TrainView({ cube, input, ready, first }: { cube: ReturnType<typeof useSmartCube>; /** recebe os giros do cubo enquanto a página está aberta */ input: RefObject<((e: CubeUpdate) => void) | null>; /** false: há uma solve em andamento, e os giros são dela */ ready: boolean; /** caso pedido em Estatísticas */ first: string | null }) {
  const a = useApp(), on = cube.status === 'connected', color = a.set.cross && a.set.cross !== 'any' ? a.set.cross : 'U', log = a.set.drill;
  const [set, setSet] = useState<DrillSet>(first?.startsWith('pll') ? 'pll' : 'oll'), [only, setOnly] = useState<string[]>(first ? [first] : []), [hint, setHint] = useState(false), [ask, setAsk] = useState(false);
  const all = useMemo(() => CASES.filter((c) => c.set === set), [set]), picked = all.filter((c) => only.includes(c.id)), pool = picked.length ? picked : all;
  const make = (last?: string): Cur => { const c = pickCase(pool, a.set.drill, last), auf = AUF[Math.floor(Math.random() * 4)]; return { drill: new Drill(c, color, drillStart(c.alg, color, auf), performance.now()), auf }; };
  const [cur, setCur] = useState<Cur>(() => make()), [, draw] = useState(0), C = useRef(cur); C.current = cur;
  const next = () => { setCur(make(C.current.drill.kase.id)); setHint(false); }, N = useRef(next); N.current = next;
  const mounted = useRef(false), key = `${set}|${only.join()}|${color}`; useEffect(() => { if (mounted.current) N.current(); mounted.current = true; }, [key]);
  const later = useRef<ReturnType<typeof setTimeout>>(undefined); useEffect(() => () => clearTimeout(later.current), [cur]);
  // O reconhecimento conta a partir de quando os giros passam a valer.
  useEffect(() => { if (on && ready) { C.current.drill.retry(performance.now()); draw((x) => x + 1); } }, [on, ready]);
  const save = useRef(a); save.current = a;
  useEffect(() => {
    if (!ready) return;
    input.current = (e) => {
      if (e.type !== 'move') return; const d = C.current.drill, r = d.move(e.move, performance.now()); draw((x) => x + 1);
      if (r) { save.current.patchSettings({ drill: logDrill(save.current.set.drill, d.kase.id, r) }); later.current = setTimeout(() => N.current(), 1500); }
    };
    return () => { input.current = null; };
  }, [ready, input]);
  const { drill: d, auf } = cur, r = d.result, mine = log?.[d.kase.id], front = run(SOLVED, holdOf(color))[22];
  const say = r ? tl`Certo em ${s2(r.recog + r.exec)} s` : !on ? tl`Conecte o Smart Cube para o app conferir a execução.` : !ready ? tl`Termine a solve em andamento para treinar.` : d.off ? tl`Este não era o algoritmo do caso. Tente de novo.` : d.count ? `${d.count} ${d.count === 1 ? tl`giro` : tl`giros`}` : tl`Faça o algoritmo no cubo. Ele pode estar em qualquer estado.`;
  return (<div className="train">
    <div className="row between head"><h2>{tl`Treinar algoritmos`}</h2><div className="row"><div className="seg" role="group" aria-label={tl`Conjunto`}>{(['oll', 'pll'] as const).map((x) => <button key={x} className={set === x ? 'on' : ''} aria-pressed={set === x} onClick={() => { setSet(x); setOnly([]); }}>{x.toUpperCase()}</button>)}</div><CrossColor /></div></div>
    <section className="card drill" data-state={r ? 'ok' : d.off ? 'off' : undefined} aria-label={tl`Caso atual`}>
      <CubeView facelets={d.view} height="100%" zoom={false} />
      <div className="drill-in">
        <h3>{hint || r ? nameOf(d.kase) : set === 'oll' ? tl`Qual é esta OLL?` : tl`Qual é esta PLL?`}</h3>
        <p className="drill-say" role="status">{say}</p>
        {r && <p className="k">{tl`Reconhecimento ${s2(r.recog)} · execução ${s2(r.exec)} · ${r.moves} giros · TPS ${rate(perSecond(r.moves, r.recog + r.exec))} · ETPS ${rate(etpsOf(r.moves, r.exec))}`}</p>}
        {hint && <p className="mono alg">{UNDO[auf]}{d.kase.alg}</p>}
        <div className="row">{!on && !!navigator.bluetooth && <button className="btn primary" disabled={cube.status === 'connecting'} onClick={cube.connect}>{cube.status === 'connecting' ? tl`Conectando…` : tl`Conectar Smart Cube`}</button>}
          <button className="btn" aria-pressed={hint} onClick={() => setHint(!hint)}>{hint ? tl`Esconder algoritmo` : tl`Mostrar algoritmo`}</button>
          {on && <button className="btn" onClick={() => { clearTimeout(later.current); d.retry(performance.now()); draw((x) => x + 1); }}><Icon name="refresh" size={16} />{tl`Tentar de novo`}</button>}
          <button className="btn" onClick={next}>{tl`Outro caso`}</button></div>
        {cube.needsFlag ? <FlagHelp kind={cube.needsFlag} cube compact /> : cube.error && <p className="note">{cube.error}</p>}
        <p className="k">{tl`Segure com a cruz ${COLOR[color]} embaixo e a face ${COLOR[front]} na frente.${mine ? tl` Sua média neste caso: ${s2(drillMean(mine)!)} s em ${mine[0]} ${mine[0] === 1 ? tl`vez` : tl`vezes`}, melhor ${s2(mine[3])} s.` : ''}`}</p>
      </div>
    </section>
    <section aria-label={tl`Casos`}><div className="row between"><p className="k">{picked.length ? tl`Treinando só ${picked.length} ${picked.length === 1 ? tl`caso` : tl`casos`}. Clique para tirar ou incluir.` : tl`Treinando todos: os lentos e os nunca feitos saem mais. Clique para treinar só alguns.`}</p>
      <div className="row">{picked.length > 0 && <button className="btn" onClick={() => setOnly([])}>{tl`Treinar todos`}</button>}{all.some((c) => log?.[c.id]) && <button className="btn" onClick={() => setAsk(true)}>{tl`Zerar tempos`}</button>}</div></div>
      <ul className="cases">{all.map((c) => { const x = drillMean(log?.[c.id]), sel = only.includes(c.id); return <li key={c.id}><button aria-pressed={sel} title={c.alg} onClick={() => setOnly(sel ? only.filter((y) => y !== c.id) : [...only, c.id])}><CaseArt id={c.id} size={56} /><b>{c.name}</b><small>{x == null ? tl`sem tempo` : `${s2(x)} s`}</small></button></li>; })}</ul></section>
    {ask && <Ask q={{ title: tl`Zerar os tempos de ${set.toUpperCase()}?`, text: tl`Apaga as médias deste treino. As suas solves não mudam.`, ok: tl`Zerar`, danger: true, onOk: () => a.patchSettings({ drill: Object.fromEntries(Object.entries(log ?? {}).filter(([id]) => !id.startsWith(set))) }) }} onClose={() => setAsk(false)} />}
  </div>);
}
