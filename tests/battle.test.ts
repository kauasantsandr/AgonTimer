import { describe, it, expect } from 'vitest';
import { battleRound, rankResults } from '../src/lib/battle';
import type { RoomResult, RoomState } from '../src/services/multiplayer';
import type { Session, Solve } from '../src/types';
const solve = (t: number, scr: string): Solve => ({ id: scr + t, t, pen: 0, scr, c: '', ts: 0 });
const ses = (event: string, ...solves: Solve[]): Session => ({ id: event, name: event, event, solves });
const room = (x: Partial<RoomState> = {}): RoomState => ({ code: 'ABCD', name: 'T', event: '222', mode: 'free', isPublic: true, host: 'a', round: 2, scramble: 'R U', results: [], chat: [],
  members: [{ id: 'a', name: 'A', spectator: false, sharing: false }, { id: 'e', name: 'E', spectator: true, sharing: false }], ...x });
const res = (name: string, ms: number, pen: RoomResult['pen'] = 0, round = 2): RoomResult => ({ round, user: name, name, ms, pen });
describe('rodada de Battle', () => {
  it('não existe fora de sala, sem scramble ou para espectador', () => { expect(battleRound(null, 'a', [])).toBeNull(); expect(battleRound(room({ scramble: null }), 'a', [])).toBeNull(); expect(battleRound(room(), 'e', [])).toBeNull(); });
  it('só aceita solve da mesma modalidade e do scramble da rodada', () => {
    expect(battleRound(room(), 'a', [ses('222', solve(1000, 'F')), ses('333', solve(2000, 'R U'))])!.solve).toBeUndefined();
    expect(battleRound(room(), 'a', [ses('222', solve(1000, 'R U'), solve(3000, 'F'))])!.solve!.t).toBe(1000);
  });
  it('"sent" considera só a rodada atual', () => { expect(battleRound(room({ results: [res('a', 1, 0, 1)] }), 'a', [])!.sent).toBe(false); expect(battleRound(room({ results: [res('a', 1)] }), 'a', [])!.sent).toBe(true); });
  it('classificação soma +2 e deixa DNF por último', () => expect(rankResults([res('dnf', 100, 'DNF'), res('mais2', 9000, 2), res('ok', 10000), res('dnf2', 50, 'DNF')]).map((r) => r.name)).toEqual(['ok', 'mais2', 'dnf', 'dnf2']));
});
