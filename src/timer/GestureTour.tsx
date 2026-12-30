import { tl } from '../lib/i18n';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointer } from 'react';
import { Dialog } from '../components/Dialog';
import { useApp } from '../store/AppStore';
import { PENALTY_BY, SWIPE_ACTIONS, penaltyBy, swipeDir, swipeFor, swipesOf, type PenaltyBy, type SwipeDir } from './swipe';
/** Por aparelho, fora dos ajustes: um backup restaurado noutro celular não esconde o guia. */
const KEY = 'agontimer.gestos';
export const tourSeen = () => { try { return localStorage.getItem(KEY) != null; } catch { return true; } };
const markSeen = () => { try { localStorage.setItem(KEY, '1'); } catch { /* sem armazenamento: aparece de novo */ } };
const NOTE: Record<PenaltyBy, string> = { swipe: tl`Tela mais limpa: deslize o dedo para dar +2 ou DNF e excluir.`, both: tl`Os botões ficam embaixo do tempo, e os gestos também funcionam.`, buttons: tl`+2, DNF e Excluir só pelos botões embaixo do tempo.` };
const HOW: Record<SwipeDir, string> = { left: tl`Deslize para a esquerda`, right: tl`Deslize para a direita`, down: tl`Deslize para baixo`, up: tl`Deslize para cima` };
const WAY: Record<SwipeDir, [number, number]> = { left: [-1, 0], right: [1, 0], down: [0, 1], up: [0, -1] };
type Step = { kind: 'choose' | 'start' | 'buttons' | 'end' } | { kind: 'swipe'; dir: SwipeDir };
/** Área de treino de um gesto. Usa a mesma regra do Timer (swipeDir). */
function SwipePad({ dir, done, onDone }: { dir: SwipeDir; done: boolean; onDone(): void }) {
  const from = useRef<{ x: number; y: number; t: number } | null>(null), [miss, setMiss] = useState(false), [x, y] = WAY[dir];
  const up = (e: RPointer) => { const f = from.current; from.current = null; if (!f || done) return; if (swipeDir(e.clientX - f.x, e.clientY - f.y, e.timeStamp - f.t) === dir) onDone(); else setMiss(true); };
  return (<div className="tour-pad" data-done={done || undefined} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); from.current = { x: e.clientX, y: e.clientY, t: e.timeStamp }; }} onPointerUp={up} onPointerCancel={() => { from.current = null; }}>
    {!done && <i className="tour-finger" aria-hidden="true" style={{ '--dx': x, '--dy': y } as CSSProperties} />}
    <p role="status">{done ? tl`✓ Isso mesmo!` : miss ? tl`Quase. Deslize rápido, mais longe e em linha reta.` : tl`Experimente aqui`}</p></div>);
}
/** Área de treino de iniciar e parar. É só uma demonstração: não mede nem grava nada. */
function StartPad({ hold, done, onDone }: { hold: number; done: boolean; onDone(): void }) {
  const [at, setAt] = useState<'idle' | 'hold' | 'ready' | 'run'>('idle'), t = useRef<ReturnType<typeof setTimeout>>(undefined); useEffect(() => () => clearTimeout(t.current), []);
  const down = () => { if (at === 'run') { setAt('idle'); return onDone(); } setAt('hold'); t.current = setTimeout(() => setAt('ready'), hold); }, up = () => { clearTimeout(t.current); setAt((x) => (x === 'ready' ? 'run' : x === 'hold' ? 'idle' : x)); };
  return (<div className="tour-pad" data-done={(done && at === 'idle') || undefined} data-at={at} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); down(); }} onPointerUp={up} onPointerCancel={() => { clearTimeout(t.current); if (at !== 'run') setAt('idle'); }}>
    <p role="status">{at === 'hold' ? tl`Continue segurando…` : at === 'ready' ? tl`Agora solte` : at === 'run' ? tl`Correndo! Toque para parar` : done ? tl`✓ Isso mesmo!` : tl`Segure o dedo aqui`}</p></div>);
}
/** Guia do Timer no celular. Na primeira visita (`first`) começa pela escolha entre gestos e botões. Dá para pular cada passo ou fechar a qualquer hora. */
export function GestureTour({ first, onClose }: { first?: boolean; onClose(): void }) {
  const { set, eff, patchSettings } = useApp(), by = penaltyBy(set.penBy), swipes = swipesOf(set.swipes), [i, setI] = useState(0), [done, setDone] = useState(false);
  const dirs = (['left', 'right', 'down', 'up'] as const).filter((d) => swipeFor(swipes[d], by) !== 'none');
  const steps: Step[] = [...(first ? [{ kind: 'choose' } as const] : []), { kind: 'start' }, ...dirs.map((dir) => ({ kind: 'swipe', dir }) as const), ...(by === 'swipe' ? [] : [{ kind: 'buttons' } as const]), { kind: 'end' }];
  const s = steps[i], last = i === steps.length - 1, close = () => { markSeen(); onClose(); }, go = (n: number) => { setDone(false); setI(n); }, drill = s.kind === 'swipe' || s.kind === 'start';
  const footer = (<><span className="k tour-n">{tl`${i + 1} de ${steps.length}`}</span>{!last && <button className="btn flat" onClick={close}>{tl`Fechar o guia`}</button>}{i > 0 && <button className="btn" onClick={() => go(i - 1)}>{tl`Voltar`}</button>}
    <button className={drill && !done ? 'btn' : 'btn primary'} onClick={() => (last ? close() : go(i + 1))}>{last ? tl`Começar` : s.kind === 'choose' ? tl`Continuar` : drill && !done ? tl`Pular` : tl`Próximo`}</button></>);
  return (<Dialog title={s.kind === 'choose' ? tl`Como você quer usar o Timer?` : s.kind === 'start' ? tl`Iniciar e parar` : s.kind === 'swipe' ? HOW[s.dir] : s.kind === 'buttons' ? tl`Botões embaixo do tempo` : tl`Tudo pronto`} className="tour" onClose={close} footer={footer}>
    {s.kind === 'choose' && <><p className="sub">{tl`Para dar penalidade e excluir a última solve no celular:`}</p>
      <div className="tour-pick" role="radiogroup" aria-label={tl`Penalidade e exclusão`}>{PENALTY_BY.map((x) => <label key={x.id}><input type="radio" name="tour-by" checked={by === x.id} onChange={() => patchSettings({ penBy: x.id })} /><span><b>{x.label}</b><small>{NOTE[x.id]}</small></span></label>)}</div>
      <p className="k">{tl`Dá para mudar depois em Ajustes, Atalhos e gestos.`}</p></>}
    {s.kind === 'start' && <><p className="sub">{tl`Segure o dedo na tela até o tempo ficar verde e solte para iniciar. Toque para parar.`}</p><StartPad hold={Math.max(200, eff.hold)} done={done} onDone={() => setDone(true)} /></>}
    {s.kind === 'swipe' && <><p className="sub">{tl`O que faz: ${SWIPE_ACTIONS.find((x) => x.id === swipes[s.dir])!.label}.`}</p><SwipePad key={s.dir} dir={s.dir} done={done} onDone={() => setDone(true)} /></>}
    {s.kind === 'buttons' && <><p className="sub">{tl`Depois de uma solve, eles corrigem ou excluem a última. Toque de novo em +2 ou DNF para tirar.`}</p><div className="row center" aria-hidden="true"><span className="btn">+2</span><span className="btn">DNF</span><span className="btn">{tl`Excluir`}</span></div></>}
    {s.kind === 'end' && <p className="sub">{tl`Para trocar os gestos ou ver este guia de novo, abra Ajustes, Atalhos e gestos.`}</p>}
  </Dialog>);
}
