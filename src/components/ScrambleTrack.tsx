import { useRef } from 'react';
import { undoTrack, type UndoTrack as Track } from '../cube/undoTrack';
import type { Attempt, Scr } from '../hooks/useAttempt';
/** Texto do scramble, ou o aviso de por que não há um. */
export const scrambleText = (at: Attempt, scr: Scr) => at.frozen ? at.scramble || 'sem scramble' : scr.loading ? 'gerando scramble…' : scr.failed ? 'Não foi possível gerar o scramble. Tente "Próximo".' : scr.scramble;
/** Scramble com o progresso ao vivo quando há um Smart Cube seguindo. */
export function ScrambleTrack({ at, scr }: { at: Attempt; scr: Scr }) {
  const t = at.training, text = scrambleText(at, scr);
  if (t.phase === 'idle' || !t.tokens.length) return <div key={text} className={`scr${text.length > 160 ? ' long' : ''}`}>{text}</div>;
  const done = (i: number) => t.phase !== 'scrambling' || i < t.progress;
  return (<div data-off={t.status === 'wrong' || undefined} key={t.tokens.join(' ')} className="scr">{t.tokens.map((x, i) => <span key={i} className={done(i) ? 'done' : i === t.progress ? (t.status === 'wrong' ? 'now wrong' : t.half ? 'now half' : 'now') : ''}>{x} </span>)}</div>);
}
/** Giro errado: o que desfazer, logo abaixo do scramble e com o mesmo marcador de progresso. Montado só enquanto há erro. */
export function UndoTrack({ at }: { at: Attempt }) {
  const t = at.training, ref = useRef<Track | null>(null), u = (ref.current = undoTrack(ref.current, t.undo));
  return (<div className="undo"><span className="undo-l">{t.routing ? 'Calculando outro caminho' : 'Desfaça'}</span>
    <div className="scr" key={u.full.join(' ')}>{u.full.map((m, i) => <span key={i} className={i < u.done ? 'done' : i === u.done ? (u.half ? 'now half' : 'now') : ''}>{m} </span>)}</div>
    <button className="link" onClick={t.rebase}>Recomeçar daqui</button></div>);
}
