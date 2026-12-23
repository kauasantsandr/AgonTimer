import { tl } from '../lib/i18n';
import { useMemo, useRef } from 'react';
import { scramblePieces, stateAfter } from '../cube/scramblePieces';
import { useApp } from '../store/AppStore';
import { useMovePeek } from './MovePeek';
import { undoTrack, type UndoTrack as Track } from '../cube/undoTrack';
import { splitLeg } from '../lib/relay';
import type { Attempt, Scr } from '../hooks/useAttempt';
/** Texto do scramble, ou o aviso de por que não há um. */
export const scrambleText = (at: Attempt, scr: Scr) => at.frozen ? (scr.part ?? at.scramble) || tl`sem scramble` : scr.loading ? tl`gerando scramble…` : scr.failed ? tl`Não foi possível gerar o scramble. Tente "Próximo".` : scr.part ?? scr.scramble;
/** Scramble com o progresso ao vivo quando há um Smart Cube seguindo. Com o mouse em cima de um movimento, mostra o cubo até ali. */
export function ScrambleTrack({ at, scr }: { at: Attempt; scr: Scr }) {
  const t = at.training, text = scrambleText(at, scr), { session } = useApp(), peek = useMovePeek(), ready = !at.running && !!at.scramble && text === (scr.part ?? at.scramble), head = scr.part === text ? splitLeg(text).prefix : ''; // o nome do cubo do relay fica ao lado das setas
  const pieces = useMemo(() => (ready ? scramblePieces(session.event, text).slice(head ? 1 : 0) : [{ text: text.slice(head.length) } as ReturnType<typeof scramblePieces>[number]]), [ready, session.event, text, head]);
  if (t.phase === 'idle' || !t.tokens.length) return <><div key={`${scr.leg} ${text}`} className={`scr${text.length > 160 ? ' long' : ''}`} onPointerLeave={peek.leave}>{pieces.map((p, i) => (p.upTo ? <span key={i} className="mv" {...peek.over(() => ({ event: session.event, upTo: p.upTo! }))}>{p.text}</span> : p.text))}</div>{ready && peek.el}</>;
  const done = (i: number) => t.phase !== 'scrambling' || i < t.progress;
  const state = (i: number) => { const facelets = ready ? stateAfter(t.tokens, i, at.scramble) : null; return facelets ? { facelets } : null; };
  return (<><div data-off={t.status === 'wrong' || undefined} key={t.tokens.join(' ')} className="scr" onPointerLeave={peek.leave}>{t.tokens.map((x, i) => <span key={i} {...peek.over(() => state(i))} className={'mv ' + (done(i) ? 'done' : i === t.progress ? (t.status === 'wrong' ? 'now wrong' : t.half ? 'now half' : 'now') : '')}>{x} </span>)}</div>{ready && peek.el}</>);
}
/** Giro errado: o que desfazer, logo abaixo do scramble e com o mesmo marcador de progresso. Montado só enquanto há erro. */
export function UndoTrack({ at }: { at: Attempt }) {
  const t = at.training, ref = useRef<Track | null>(null), u = (ref.current = undoTrack(ref.current, t.undo));
  return (<div className="undo"><span className="undo-l">{t.routing ? tl`Calculando outro caminho` : tl`Desfaça`}</span>
    <div className="scr" key={u.full.join(' ')}>{u.full.map((m, i) => <span key={i} className={i < u.done ? 'done' : i === u.done ? (u.half ? 'now half' : 'now') : ''}>{m} </span>)}</div>
    <button className="link" onClick={t.rebase}>{tl`Recomeçar daqui`}</button></div>);
}
