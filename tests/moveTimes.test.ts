import { describe, it, expect } from 'vitest';
import { moveTimes, type Stamp } from '../src/lib/moveTimes';
import { TrainingMachine } from '../src/cube/training';
import { applyMove, SOLVED } from '../src/cube/facelets';
import { encodeMoves } from '../src/lib/moves';
const C = (cube: number | null, local: number | null = null): Stamp => ({ cube, local });
describe('tempo a partir dos movimentos', () => {
  it('usa o relógio do cubo', () => expect(moveTimes([C(1e6, 5), C(1000100, 900), C(1000300, 950)])).toEqual({ ms: 300, at: [0, 100, 300] }));
  it('sem horário no último ou no primeiro movimento não há tempo', () => { expect(moveTimes([C(1e6, 5), C(1000100, 10), C(null)])).toEqual({ ms: null, at: [0, 100, 150] }); expect(moveTimes([C(null), C(1000, 5), C(1200, 10)])).toEqual({ ms: null, at: [0, 50, 250] }); });
  it('ausência no meio é interpolada e não muda o total', () => expect(moveTimes([C(100), C(null), C(null), C(400)])).toEqual({ ms: 300, at: [0, 100, 200, 300] }));
  it('sem relógio do cubo usa só o local, sem misturar', () => { expect(moveTimes([C(null, 10), C(null, 60), C(null, 110)]).ms).toBe(100); expect(moveTimes([C(1e6, 10), C(1000050, 60), C(null, 110)]).ms).toBe(100); });
  it('relógio voltando, parado ou inválido nunca dá tempo negativo', () => { for (const s of [[C(500), C(600), C(100)], [C(5), C(5), C(5)], [C(NaN), C(1), C(2)], [C(0), C(1), C(Infinity)], []]) { const r = moveTimes(s); expect(r.ms).toBeNull(); expect(r.at.every((x) => Number.isFinite(x) && x >= 0)).toBe(true); } });
});
describe('TrainingMachine com movimento recuperado sem horário', () => {
  const run = (stamp: (i: number) => Stamp) => { const m = new TrainingMachine(); m.load("R U F", SOLVED); let s = SOLVED, r = null as ReturnType<TrainingMachine['onMove']>; for (const x of ['R', 'U', 'F']) { s = applyMove(s, x)!; m.onMove(x, s, 0); } ["F'", "U'", "R'"].forEach((x, i) => { s = applyMove(s, x)!; r = m.onMove(x, s, stamp(i)); }); return { m, r: r! }; };
  it('no fim: solve detectado, sequência preservada, tempo nulo', () => { const { m, r } = run((i) => (i === 2 ? C(null) : C(1e6 + i * 100, i))); expect(m.phase).toBe('solved'); expect(r.ms).toBeNull(); expect(encodeMoves(r.moves)).toBe("F'@0 U'@100 R'@150"); });
  it('no meio: tempo exato', () => expect(run((i) => (i === 1 ? C(null) : C(1e6 + i * 100, i))).r.ms).toBe(200));
});
