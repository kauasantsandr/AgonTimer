import { describe, it, expect } from 'vitest';
import { applyAlg, applyMove, SOLVED, isSolved } from '../src/cube/facelets';
import { ao, aoSeries, summary } from '../src/lib/stats';
import { fmtAvg } from '../src/lib/format';
import { EVENTS, generateScramble, usesSmartCube } from '../src/services/scrambles';
import { parseTime } from '../src/lib/parseTime';
import type { Solve } from '../src/types';
const S = (t: number, pen: Solve['pen'] = 0): Solve => ({ id: '' + Math.random(), t, pen, scr: '', c: '', ts: 0 });
describe('engine de facelets', () => {
  it('4x cada movimento = identidade', () => { for (const m of 'URFDLB') expect(applyAlg(SOLVED, `${m} ${m} ${m} ${m}`)).toBe(SOLVED); });
  it('X2 = X X e X\' desfaz X', () => { for (const m of 'URFDLB') { expect(applyMove(SOLVED, m + '2')).toBe(applyAlg(SOLVED, m + ' ' + m)); expect(applyAlg(SOLVED, `${m} ${m}'`)).toBe(SOLVED); } });
  it('U horário leva F para L (visto de cima)', () => { const s = applyMove(SOLVED, 'U')!; expect(s.slice(36, 39)).toBe('FFF'); expect(s.slice(9, 12)).toBe('BBB'); });
  it('sexy move tem ordem 6', () => { expect(applyAlg(SOLVED, Array(6).fill("R U R' U'").join(' '))).toBe(SOLVED); });
  it('R só mexe na face R e em U/F/D/B', () => { const s = applyMove(SOLVED, 'R')!; expect(s.slice(36, 45)).toBe('L'.repeat(9)); });
});
describe('médias', () => {
  it('Ao5 remove melhor e pior', () => expect(ao([1000, 2000, 3000, 4000, 9000].map((t) => S(t)), 5)).toBe(3000));
  it('1 DNF no Ao5 é descartado', () => expect(ao([S(1000), S(2000), S(3000), S(4000), S(0, 'DNF')], 5)).toBe(3000));
  it('2 DNFs => DNF', () => expect(ao([S(1000), S(2000), S(3000), S(0, 'DNF'), S(0, 'DNF')], 5)).toBe(Infinity));
  it('+2 conta', () => expect(ao([S(1000), S(2000), S(3000, 2), S(4000), S(5000)], 5)).toBe(11000 / 3));
});
describe('resumo da sessão', () => {
  it('aoSeries é igual a ao() em cada ponto, com DNF, +2 e empates', () => {
    const xs = Array.from({ length: 300 }, (_, i) => S(((i * 7919) % 40) * 100 + 5000, i % 17 === 0 ? 'DNF' : i % 11 === 0 ? 2 : 0));
    for (const n of [5, 12, 50, 100]) aoSeries(xs, n).forEach((v, i) => { const e = ao(xs.slice(0, i + 1), n); if (e == null || e === Infinity) expect(v).toBe(e); else expect(v).toBeCloseTo(e, 6); });
  });
  it('melhores, média e contagem ignoram DNF', () => {
    const r = summary([S(3000), S(1000), S(0, 'DNF'), S(2000), S(4000), S(5000)]); expect(r).toMatchObject({ count: 6, ok: 5, best: 1000, worst: 5000, mean: 3000, single: 5000 });
    expect(r.avg[5]).toEqual({ now: 11000 / 3, best: 3000 }); expect(r.avg[12]).toEqual({ now: null, best: null });
  });
  it('sessão vazia ou só com DNF', () => { expect(summary([])).toMatchObject({ count: 0, best: null, mean: null, single: null }); expect(summary([S(1, 'DNF')])).toMatchObject({ ok: 0, best: null, worst: null, single: Infinity }); });
  it('médias arredondam ao centésimo', () => { expect(fmtAvg(11000 / 3)).toBe('3.67'); expect(fmtAvg(59999)).toBe('1:00.00'); expect(fmtAvg(Infinity)).toBe('DNF'); });
});
describe('scrambles oficiais (cubing.js)', () => {
  it('3x3 gera 20+ movimentos válidos e distintos', async () => {
    const a = await generateScramble('333'), b = await generateScramble('333');
    expect(a).not.toBe(b); expect(a.split(' ').length).toBeGreaterThanOrEqual(18);
    expect(applyAlg(SOLVED, a)).not.toBeNull(); expect(isSolved(applyAlg(SOLVED, a)!)).toBe(false);
  }, 60000);
  it('lista as 17 modalidades da WCA e o FTO; Smart Cube só nas de cubo 3x3 (Blind incluído)', () => {
    expect(EVENTS.filter((e) => e.group === 'wca').map((e) => e.id).sort()).toEqual(['222', '333', '333bf', '333fm', '333mbf', '333oh', '444', '444bf', '555', '555bf', '666', '777', 'clock', 'fto', 'minx', 'pyram', 'skewb', 'sq1']);
    expect(EVENTS.filter((e) => usesSmartCube(e.id)).map((e) => e.id)).toEqual(['333', '333bf', '333oh', 'tr_pll', 'tr_oll', 'tr_zbll', 'tr_ll']); expect(usesSmartCube('inexistente')).toBe(false);
  });
  it('todas as modalidades geram scramble que cabe no limite do servidor (600)', async () => {
    for (const e of EVENTS.filter((x) => x.group !== 'big' && !['guildford', 'miniguild', 'relay'].includes(x.id))) { /* relays longos e cubos grandes: não entram em salas; ver relay.test.ts */ const s = await generateScramble(e.id); expect(s.length, e.id).toBeGreaterThan(5); expect(s.length, e.id).toBeLessThanOrEqual(600); }
  }, 240000);
});
describe('tempo digitado', () => {
  it('aceita dígitos corridos e formato com separador', () => {
    const ok: [string, number][] = [['1234', 12340], ['10234', 62340], ['5', 50], ['12.34', 12340], ['12,3', 12300], [' 9.876 ', 9876], ['1:02.34', 62340], ['10:00', 600000], ['75.5', 75500]];
    for (const [t, ms] of ok) expect(parseTime(t), t).toBe(ms);
  });
  it('rejeita vazio, zero e formatos inválidos', () => { for (const t of ['', '0', '0.00', 'abc', '-5', '1:75', '1:2:3', '1e3', '12.3456']) expect(parseTime(t), t).toBeNull(); });
});
import { moveBetween, turnOf, STICKERS, applyMove as am, SOLVED as S0 } from '../src/cube/facelets';
describe('giro entre dois estados (animação do 3D)', () => {
  it('acha o giro único e nenhum para estados iguais ou distantes', () => {
    const s = am(S0, 'R')!; expect(moveBetween(S0, s)).toBe('R'); expect(moveBetween(s, am(s, "U'")!)).toBe("U'"); expect(moveBetween(s, am(s, 'F2')!)).toBe('F2');
    expect(moveBetween(S0, S0)).toBeNull(); expect(moveBetween(S0, am(am(S0, 'R')!, 'U')!)).toBeNull();
  });
  it('o sentido da rotação 3D bate com a permutação dos facelets', () => {
    for (const mv of ['U', "R'", 'F2', 'D', "L'", 'B']) {
      const { axis, angle } = turnOf(mv)!, c = Math.round(Math.cos(angle)), sn = Math.round(Math.sin(angle));
      const rot = (v: number[]) => { const d = v[0] * axis[0] + v[1] * axis[1] + v[2] * axis[2], x = [axis[1] * v[2] - axis[2] * v[1], axis[2] * v[0] - axis[0] * v[2], axis[0] * v[1] - axis[1] * v[0]]; return v.map((vi, i) => vi * c + x[i] * sn + axis[i] * d * (1 - c) + 0); };
      // cada adesivo da camada vai, pela rotação, para onde a permutação o leva
      const tagged = Array.from({ length: 54 }, (_, i) => String.fromCharCode(48 + i)).join(''), after = am(tagged, mv)!;
      STICKERS.forEach((s, i) => { if (s.pos[0] * axis[0] + s.pos[1] * axis[1] + s.pos[2] * axis[2] !== 1) return;
        const p = rot(s.pos), n = rot(s.normal), j = STICKERS.findIndex((t) => t.pos.join() === p.join() && t.normal.join() === n.join()); expect(after[j]).toBe(tagged[i]); });
    }
  });
});
