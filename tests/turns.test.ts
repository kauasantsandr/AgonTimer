import { describe, expect, it } from 'vitest';
import type { Solve } from '../src/types';
import type { TimedMove } from '../src/cube/training';
import { TrainingMachine } from '../src/cube/training';
import { SOLVED, applyMove } from '../src/cube/facelets';
import { analyze, etpsOf, mergeTimed, perSecond, rate, startState, turnCount } from '../src/cube/cfop';
import { groupStats, smartSolves, tpsSeries } from '../src/lib/smartStats';
import { encodeMoves } from '../src/lib/moves';
import { Drill, CASES, drillStart } from '../src/cube/drill';
/** Como o cubo informa: um R2 chega em dois quartos de volta, com 40 ms entre eles. `stops`: parada antes do giro de cada posição. */
function wire(alg: string, step = 200, stops: Record<number, number> = {}): TimedMove[] { let t = 0; return alg.split(' ').flatMap((m, i) => { if (i) t += step + (stops[i] ?? 0); if (!m.endsWith('2')) return [{ m, t }]; const q = m[0]; return [{ m: q, t: t - 40 }, { m: q, t }]; }).map((x, _, all) => ({ m: x.m, t: x.t - all[0].t })); }
const CROSS = "F R2 B' L D2 F' L2 D B R'", F2L = "U R U R' U' R U R' U2 L' U' L U F' U' F", SUNE = "R U R' U R U2 R'", T = "R U R' U' R' F R2 U' R' U' R U R' F'", FULL = `${CROSS} ${F2L} ${SUNE} U ${T}`, N = FULL.split(' ').length;
describe('meio giro conta 1', () => {
  it('nas seis faces, para os dois lados', () => { for (const f of 'URFDLB') for (const s of ['', "'"]) { const ms = [{ m: f + s, t: 0 }, { m: f + s, t: 40 }]; expect(turnCount(ms)).toBe(1); expect(mergeTimed(ms)).toEqual([{ m: f + '2', t: 40 }]); } expect(turnCount([{ m: 'R2', t: 0 }])).toBe(1); expect(turnCount([{ m: 'R', t: 0 }, { m: 'U', t: 1 }, { m: 'R', t: 2 }])).toBe(3); });
  it('a mesma contagem na análise, ao vivo e nas estatísticas; os giros recebidos não mudam', () => {
    const moves = wire(FULL), copy = JSON.stringify(moves), start = startState(SOLVED, moves), a = analyze(start, moves)!; expect(moves.length).toBeGreaterThan(N); expect(turnCount(moves)).toBe(N); expect(a.moves).toBe(N); expect(a.stages.reduce((n, s) => n + s.moves.length, 0)).toBe(N);
    const m = new TrainingMachine(); m.load("R U R' U'", SOLVED); let s = SOLVED; for (const k of ['R', 'U', "R'", "U'"]) { s = applyMove(s, k)!; m.onMove(k, s, 1); } s = start; for (const x of moves) { s = applyMove(s, x.m)!; m.onMove(x.m, s, x.t); } expect(m.length).toBe(moves.length); expect(m.turns).toBe(N); expect(m.moves).toEqual(moves);
    const solve: Solve = { id: 'n', t: 15000, pen: 0, scr: '', c: '', ts: 1, mv: encodeMoves(moves) }, xs = smartSolves([solve]); expect(groupStats(xs).reduce((n, g) => n + g.moves, 0)).toBe(N); expect(JSON.stringify(moves)).toBe(copy);
  });
  it('gráfico de ritmo: R2 vale um giro', () => { const two = Array.from({ length: 20 }, (_, i) => [{ m: 'UR'[i % 2], t: i * 200 }, { m: 'UR'[i % 2], t: i * 200 + 40 }]).flat(), one = Array.from({ length: 20 }, (_, i) => ({ m: 'UR'[i % 2], t: i * 200 + 40 })); expect(Math.max(...tpsSeries(two).map((p) => p.tps))).toBeLessThan(Math.max(...tpsSeries(one).map((p) => p.tps)) * 1.2); });
  it('no treino de algoritmos', () => { const c = CASES.find((x) => x.id === 'oll:27')!, d = new Drill(c, 'D', drillStart(c.alg, 'D'), 0); let r: unknown = null; wire(SUNE).forEach((m) => { r = d.move(m.m, m.t + 500) ?? r; }); expect(r).toMatchObject({ moves: 7, recog: 500 }); });
});
describe('TPS e ETPS', () => {
  const cut = CROSS.split(' ').length + F2L.split(' ').length, moves = wire(FULL, 200, { [cut]: 1000, [cut + 7]: 800 }), a = analyze(startState(SOLVED, moves), moves)!;
  it('TPS usa o tempo todo; ETPS tira o reconhecimento de cada fase', () => {
    for (const s of a.stages.filter((x) => x.moves.length > 1)) { const dur = s.to - s.from; expect(s.exec + (s.recog ?? 0)).toBe(dur); expect(s.tps).toBeCloseTo(s.moves.length / (dur / 1000)); expect(s.etps).toBeCloseTo(s.moves.length / (s.exec / 1000)); expect(s.etps!).toBeGreaterThanOrEqual(s.tps!); }
    const oll = a.stages.find((s) => s.key === 'oll')!; expect(oll.recog).toBe(1200); expect(oll.exec).toBe(1200); expect(oll.etps).toBeCloseTo(7 / 1.2);
    const end = moves.at(-1)!.t, recog = a.stages.reduce((n, s) => n + (s.recog ?? 0), 0); expect(a.exec).toBe(end - recog); expect(etpsOf(a.moves, a.exec)).toBeCloseTo(a.moves / ((end - recog) / 1000));
  });
  it('reconhecimento não é inventado: a cruz e as fases puladas ficam sem valor', () => { expect(a.stages[0].recog).toBeNull(); const only = wire(T), b = analyze(startState(SOLVED, only), only)!; for (const s of b.stages.filter((x) => !x.moves.length)) expect(s).toMatchObject({ recog: null, tps: null, etps: null }); });
  it('sem tempo ou com um giro só, não há ETPS; nunca infinito', () => { expect(etpsOf(1, 500)).toBeNull(); expect(etpsOf(5, 0)).toBeNull(); expect(perSecond(5, 0)).toBeNull(); expect(rate(null)).toBe('–'); expect(rate(perSecond(50, 10000))).toBe('5.00'); });
  it('solve que não terminou: os giros depois da última fase também contam', () => { const part = moves.slice(0, -5), start = startState(SOLVED, moves), b = analyze(start, part)!; expect(b.complete).toBe(false); expect(b.moves).toBe(turnCount(part)); expect(b.exec).toBeLessThanOrEqual(part.at(-1)!.t); expect(b.exec).toBeGreaterThan(0); });
  it('estatísticas da sessão: o mesmo cálculo por grupo', () => { const g = groupStats(smartSolves([{ id: 'q', t: 20000, pen: 0, scr: '', c: '', ts: 1, mv: encodeMoves(moves) }])), oll = g.find((x) => x.group === 'oll')!, s = a.stages.find((x) => x.key === 'oll')!; expect(oll.tps).toBeCloseTo(s.tps!); expect(oll.etps).toBeCloseTo(s.etps!); });
});
