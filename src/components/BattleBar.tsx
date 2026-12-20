import type { BattleRound } from '../lib/battle';
import { fmtSolve } from '../lib/format';
import { EVENTS } from '../services/scrambles';
/** Faixa do Timer durante uma rodada de Battle. */
export function BattleBar({ b, event, onPlay, onSubmit, onBack }: { b: BattleRound; event: string; onPlay(): void; onSubmit(): void; onBack(): void }) {
  const label = EVENTS.find((e) => e.id === b.event)?.label ?? b.event;
  return (<div className="note row" style={{ marginTop: 0 }}>
    <span>Battle {b.code} · {label} · rodada {b.round}: {b.sent ? 'resultado enviado' : b.solve ? `seu tempo é ${fmtSolve(b.solve)}` : event === b.event ? 'use o scramble da sala abaixo' : 'em andamento em outra modalidade'}</span>
    {!b.sent && b.solve && <button className="btn" onClick={onSubmit}>Enviar {fmtSolve(b.solve)}</button>}
    {!b.sent && !b.solve && event !== b.event && <button className="btn" onClick={onPlay}>Resolver a rodada</button>}
    <button className="btn" onClick={onBack}>Ir para a sala</button>
  </div>);
}
