import type { Attempt, Scr } from '../hooks/useAttempt';
/** Texto do scramble, ou o aviso de por que não há um. */
export const scrambleText = (at: Attempt, scr: Scr) => at.frozen ? at.scramble || 'sem scramble' : scr.loading ? 'gerando scramble…' : scr.failed ? 'Não foi possível gerar o scramble. Tente "Próximo".' : scr.scramble;
/** Scramble com o progresso ao vivo quando há um Smart Cube seguindo. */
export function ScrambleTrack({ at, scr }: { at: Attempt; scr: Scr }) {
  const t = at.training, text = scrambleText(at, scr);
  if (t.phase === 'idle' || !t.tokens.length) return <div key={text} className={`scr${text.length > 160 ? ' long' : ''}`}>{text}</div>;
  const done = (i: number) => t.phase !== 'scrambling' || i < t.progress;
  return (<div key={t.tokens.join(' ')} className="scr">{t.tokens.map((x, i) => <span key={i} className={done(i) ? 'done' : i === t.progress ? (t.status === 'wrong' ? 'now wrong' : t.half ? 'now half' : 'now') : ''}>{x} </span>)}</div>);
}
