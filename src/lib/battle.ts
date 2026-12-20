import type { Session, Solve } from '../types';
import type { RoomResult, RoomState } from '../services/multiplayer';
import { val } from './format';
export interface BattleRound { code: string; round: number; event: string; scramble: string; /** solve local feito com o scramble da rodada */ solve?: Solve; sent: boolean }
/** Rodada em andamento para este participante. null fora de sala, sem scramble ou como espectador. */
export function battleRound(room: RoomState | null, me: string, sessions: Session[]): BattleRound | null {
  if (!room?.scramble || !room.members.some((m) => m.id === me && !m.spectator)) return null;
  const { code, round, event, scramble } = room;
  const solve = sessions.filter((s) => s.event === event).flatMap((s) => s.solves).filter((s) => s.scr === scramble).at(-1);
  return { code, round, event, scramble, solve, sent: room.results.some((x) => x.round === round && x.user === me) };
}
export const resultValue = (r: RoomResult) => val({ t: r.ms, pen: r.pen });
/** Melhor primeiro, com +2 somado e DNF por último. */
export const rankResults = (rs: RoomResult[]) => rs.slice().sort((a, b) => { const x = resultValue(a), y = resultValue(b); return x === y ? 0 : x - y; });
