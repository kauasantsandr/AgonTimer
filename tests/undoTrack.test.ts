import { describe, expect, it } from 'vitest';
import { ScrambleTracker } from '../src/cube/scrambleTracker';
import { SOLVED, applyMove } from '../src/cube/facelets';
import { undoTrack, type UndoTrack } from '../src/cube/undoTrack';
describe('marcador do desfazer', () => {
  it('avança a cada giro desfeito e mostra a metade de um 180°', () => {
    let t = undoTrack(null, ["U'", 'R2', "F'"]); expect(t).toEqual({ full: ["U'", 'R2', "F'"], done: 0, half: false });
    t = undoTrack(t, ['R2', "F'"]); expect(t.done).toBe(1); t = undoTrack(t, ['R', "F'"]); expect(t).toMatchObject({ done: 1, half: true }); t = undoTrack(t, ["F'"]); expect(t).toMatchObject({ done: 2, half: false }); expect(t.full).toHaveLength(3);
  });
  it('outro erro no meio recomeça a lista', () => { const t = undoTrack(undoTrack(null, ["U'", "R'"]), ["R'"]); expect(undoTrack(t, ["F'", "R'"])).toEqual({ full: ["F'", "R'"], done: 0, half: false }); });
  it('com o rastreador real, desfazer até o fim volta ao scramble', () => {
    const k = new ScrambleTracker('R F U', SOLVED); let s = SOLVED, u: UndoTrack | null = null; const go = (m: string) => { s = applyMove(s, m)!; k.onState(s, m); u = k.status === 'wrong' ? undoTrack(u, k.undo) : null; };
    go('R'); go('D'); go('L'); expect(u).toMatchObject({ full: ["L'", "D'"], done: 0 }); go("L'"); expect(u).toMatchObject({ full: ["L'", "D'"], done: 1 }); go("D'"); expect(u).toBeNull(); expect(k.progress).toBe(1);
  });
});
