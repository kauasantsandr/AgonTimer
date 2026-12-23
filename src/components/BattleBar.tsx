import { tl } from '../lib/i18n';
import type { BattleRound } from '../lib/battle';
import { fmtSolve } from '../lib/format';
import { eventLabel } from '../services/scrambles';
/** Faixa do Timer durante uma rodada de Battle. */
export function BattleBar({ b, event, onPlay, onSubmit, onBack }: { b: BattleRound; event: string; onPlay(): void; onSubmit(): void; onBack(): void }) {
  const label = eventLabel(b.event);
  return (<div className="battlebar">
    <span>{tl`Battle ${b.code} · ${label} · rodada ${b.round}: ${b.sent ? tl`resultado enviado` : b.solve ? tl`seu tempo é ${fmtSolve(b.solve)}` : event === b.event ? tl`use o scramble da sala abaixo` : tl`em andamento em outra modalidade`}`}</span>
    {!b.sent && b.solve && <button className="btn" onClick={onSubmit}>{tl`Enviar ${fmtSolve(b.solve)}`}</button>}
    {!b.sent && !b.solve && event !== b.event && <button className="btn" onClick={onPlay}>{tl`Resolver a rodada`}</button>}
    <button className="btn" onClick={onBack}>{tl`Ir para a sala`}</button>
  </div>);
}
