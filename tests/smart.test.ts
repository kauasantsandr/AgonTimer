import { describe, expect, it } from 'vitest';
import { SOLVED, applyAlg, applyMove, isSolved } from '../src/cube/facelets';
import { applyN, solvedN, stickersOf } from '../src/cube/nxn';
import { bestCross } from '../src/cube/cross';
import { HOLD, crossDone, f2lDone, invert, ollCase, ollDone, pllCase, renamer, run, turn } from '../src/cube/cfop';
import { CASES, Drill, drillStart, logDrill, pickCase } from '../src/cube/drill';
import { caseStats, groupStats, pauses, smartSolves, tpsSeries } from '../src/lib/smartStats';
import { avgDefs, cleanAvgs } from '../src/lib/averages';
import { ao, aoSeries, nextAverage } from '../src/lib/stats';
import { metric } from '../src/lib/result';
import { INF } from '../src/lib/format';
import type { Solve } from '../src/types';
let seed = 11; const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
const scramble = (k = 20) => Array.from({ length: k }, () => 'URFDLB'[rnd(6)] + ['', '2', "'"][rnd(3)]).join(' ');
describe('cubo NxN', () => {
  it('no 3x3 dá o mesmo que o motor do Smart Cube, inclusive largos e rotações', () => { for (let i = 0; i < 30; i++) { const a = scramble(); expect(applyN(3, a)).toBe(applyAlg(SOLVED, a)); } for (const t of ["r'", 'x', "y'", 'z2']) expect(applyN(3, t)).toBe(turn(SOLVED, t)); expect(applyN(3, 'Rw')).toBe(turn(SOLVED, 'r')); });
  it('2x2 a 7x7: quatro giros iguais voltam ao começo; as metades opostas giram o cubo inteiro', () => {
    for (let n = 2; n <= 7; n++) { expect(stickersOf(n).length).toBe(6 * n * n); for (const t of ['R', 'Uw', 'Fw'].slice(0, n > 2 ? 3 : 1)) expect(applyN(n, `${t} ${t} ${t} ${t}`)).toBe(solvedN(n)); }
    expect(applyN(4, "Rw Lw'")).toBe(applyN(4, 'x')); expect(applyN(6, "3Uw 3Dw'")).toBe(applyN(6, 'y')); expect(applyN(7, "3Fw2 3Fw2")).toBe(solvedN(7)); expect(applyN(4, '2R')).toBeNull(); expect(applyN(3, 'M')).toBeNull();
  });
});
describe('cruz ótima', () => {
  it('a solução monta a cruz da cor, com o tamanho anunciado, e nunca passa de 8', () => {
    for (let i = 0; i < 40; i++) { const s = applyAlg(SOLVED, scramble())!, all = bestCross(s); expect(all.length).toBe(6); for (const x of all) { expect(x.raw.length).toBe(x.length); expect(x.length).toBeLessThanOrEqual(8); expect(crossDone(applyAlg(s, x.raw.join(' '))!, 'URFDLB'.indexOf(x.color))).toBe(true); expect(crossDone(run(run(s, x.hold), x.moves.join(' ')), 3)).toBe(true); } }
  });
  it('é mesmo a menor: nada mais curto resolve', () => {
    const M = [...'URFDLB'].flatMap((f) => [f, f + '2', f + "'"]);
    for (let i = 0; i < 6; i++) { const s = applyAlg(SOLVED, scramble(4))!, [x] = bestCross(s, 'D'); let layer = new Set([s]); for (let d = 0; d < Math.min(3, x.length); d++) { for (const y of layer) expect(crossDone(y, 3)).toBe(false); layer = new Set([...layer].flatMap((y) => M.map((m) => applyMove(y, m)!))); } }
    expect(bestCross(SOLVED, 'D')[0]).toMatchObject({ length: 0, moves: [] });
  });
});
describe('treino de algoritmos', () => {
  const toRaw = (alg: string, down: string) => { // o que o cubo informa quando a pessoa executa `alg` com a cruz `down` embaixo: só giros de face, pelo centro
    const out: string[] = []; let frame = run(SOLVED, HOLD['URFDLB'.indexOf(down)]); const C: Record<string, string> = {}, WIDE: Record<string, [string, string]> = { r: ['L', 'x'], l: ['R', "x'"], f: ['B', 'z'], u: ['D', 'y'], d: ['U', "y'"], b: ['F', "z'"], M: ["R L'", "x'"], E: ["U D'", "y'"], S: ["F' B", 'z'] };
    const at = (f: string) => frame['URFDLB'.indexOf(f) * 9 + 4], suf = (m: string, s: string) => (s === '2' ? m[0] + '2' : s === "'" ? (m.endsWith("'") ? m[0] : m + "'") : m); void C;
    for (const t of alg.split(/\s+/)) { const b = t[0], s = t.slice(1); if ('xyz'.includes(b)) { frame = run(frame, t); continue; } const w = WIDE[b]; if (!w) { out.push(at(b) + s); continue; } for (const m of w[0].split(' ')) { const y = suf(m, s); out.push(at(y[0]) + y.slice(1)); } frame = run(frame, suf(w[1], s)); }
    return out;
  };
  it('todo caso é resolvido pelo próprio algoritmo, em qualquer cor de cruz e com giro de U antes', () => {
    for (const c of CASES) for (const down of ['U', 'D', 'F']) for (const auf of ['', 'U']) {
      const d = new Drill(c, down, drillStart(c.alg, down, auf), 1000); expect((c.set === 'oll' ? ollCase : pllCase)(d.view), c.id).toBe(c.name); expect(f2lDone(d.view, 3)).toBe(true);
      const undo = auf ? "U' " : ''; let r = null, t = 2000; for (const m of toRaw(undo + c.alg, down)) r = d.move(m, (t += 100)) ?? r;
      expect(r, `${c.id} ${down} ${auf}`).not.toBeNull(); expect(r!.recog).toBe(1100);
    }
  });
  it('algoritmo errado não conta, e desfazer volta ao início', () => {
    const c = CASES.find((x) => x.id === 'pll:T')!, d = new Drill(c, 'D', drillStart(c.alg, 'D'), 0); for (const m of ['R', 'U', "U'", "R'"]) d.move(m, 5); expect(d.count).toBe(0); for (const m of "R U R' U R U2 R'".split(' ')) d.move(m, 9); expect(d.result).toBeNull(); expect(d.off).toBe(true); d.retry(10); expect(d.cur).toBe(d.start);
  });
  it('sorteio não repete o caso e prefere os lentos', () => {
    const pool = CASES.slice(0, 3), log = logDrill(logDrill(logDrill(undefined, pool[0].id, { recog: 100, exec: 900, moves: 9 }), pool[1].id, { recog: 100, exec: 900, moves: 9 }), pool[2].id, { recog: 2000, exec: 4000, moves: 9 });
    let slow = 0; for (let i = 0; i < 300; i++) if (pickCase(pool, log, undefined, () => rnd(1000) / 1000).id === pool[2].id) slow++; expect(slow).toBeGreaterThan(150); for (let i = 0; i < 30; i++) expect(pickCase(pool, log, pool[2].id).id).not.toBe(pool[2].id);
  });
});
describe('números do Smart Cube', () => {
  const T = "R U R' U' R' F R2 U' R' U' R U R' F'", SUNE = "R U R' U R U2 R'";
  const mk = (id: string, alg: string, step: number): Solve => { const m = alg.split(' '); return { id, t: m.length * step, pen: 0, scr: '', c: '', ts: 1, mv: m.map((x, i) => `${x}@${i * step + (i >= 7 ? 1000 : 0)}`).join(' ') }; };
  it('separa fases, casos e pausas', () => {
    const xs = smartSolves([mk('a', T, 100), mk('b', `${SUNE} ${T}`, 100), { id: 'c', t: 1, pen: 0, scr: '', c: '', ts: 1 }]); expect(xs.length).toBe(2);
    const g = groupStats(xs); expect(g.map((x) => x.group)).toEqual(['cross', 'f2l', 'oll', 'pll']); expect(g.reduce((n, x) => n + x.share, 0)).toBeCloseTo(1); expect(caseStats(xs, 'pll')).toMatchObject([{ name: 'T', n: 2 }]); expect(caseStats(xs, 'oll')).toMatchObject([{ n: 1 }]);
    const p = pauses(xs[1].moves, xs[1].a); expect(p).toMatchObject([{ i: 7, ms: 1100, stage: 'pll' }]); expect(tpsSeries(xs[1].moves).length).toBe(60);
  });
  it('reconhece casos de última camada sorteados', () => { for (let i = 0; i < 60; i++) { const o = CASES[rnd(57)], p = CASES[57 + rnd(21)], s = run(drillStart(p.alg, 'D', ['', 'U', 'U2', "U'"][rnd(4)]), ['', 'U'][rnd(2)]); expect(ollDone(s, 3)).toBe(true); expect(pllCase(s)).toBe(p.name); expect(ollCase(drillStart(o.alg, 'D', 'U2'))).toBe(o.name); } expect(isSolved(run(SOLVED, invert(SUNE) + ' ' + SUNE))).toBe(true); expect(renamer('z2')('U')).toBe('D'); });
});
describe('médias escolhidas', () => {
  const S = (t: number, pen: Solve['pen'] = 0): Solve => ({ id: String(t), t, pen, scr: '', c: '', ts: 0 });
  it('limpa a lista, usa o padrão sem escolha e não mexe no FMC', () => { expect(cleanAvgs([1000, 5, 5, 2, 1.5, 'x', 99999])).toEqual([5, 1000]); const T = metric('333'); expect(avgDefs(T, undefined).map((d) => d.label)).toEqual(['Ao5', 'Ao12', 'Ao50', 'Ao100']); expect(avgDefs(T, [3, 1000])).toEqual([{ n: 3, label: 'Mo3', mean: true }, { n: 1000, label: 'Ao1000' }]); expect(avgDefs(metric('333fm'), [1000])[0].label).toBe('Mo3'); expect(avgDefs(T, [])).toEqual([]); });
  it('médias longas batem com a conta direta, com DNF', () => { const xs = Array.from({ length: 900 }, () => S(8000 + rnd(9000), rnd(25) ? 0 : 'DNF')); for (const n of [200, 500]) { const s = aoSeries(xs, n); for (const i of [n - 2, n - 1, n + 60, 899]) { const e = ao(xs.slice(0, i + 1), n); if (e == null || e === INF) expect(s[i]).toBe(e); else expect(s[i]).toBeCloseTo(e, 6); } } });
  it('Ao5000 em 12 mil solves é rápida', () => { const xs = Array.from({ length: 12000 }, () => S(8000 + rnd(9000))), t = performance.now(); aoSeries(xs, 5000); expect(performance.now() - t).toBeLessThan(1500); });
  it('próxima média: limites e o tempo necessário conferem com a média real', () => {
    const xs = [S(10000), S(12000), S(11000), S(15000)], d = { n: 5, label: 'Ao5' }; const x = nextAverage(xs, d, 11500)!; expect(x.best).toBe(11000); expect(x.worst).toBeCloseTo(38000 / 3); expect(ao([...xs, S(x.need!)], 5)).toBeCloseTo(11500);
    expect(nextAverage(xs, d, 10900)!.need).toBeNull(); expect(nextAverage(xs, d, 13000)!.need).toBe(INF); expect(nextAverage(xs.slice(1), d, 1)).toBeNull(); expect(nextAverage([S(9000), S(10000)], { n: 3, label: 'Mo3', mean: true }, 10000)!.need).toBe(11000);
  });
});
