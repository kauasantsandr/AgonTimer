import { describe, it, expect } from 'vitest';
import { applyAlg, applyMove, SOLVED, isSolved } from '../src/cube/facelets';
import { ao } from '../src/lib/stats';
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
describe('scrambles oficiais (cubing.js)', () => {
  it('3x3 gera 20+ movimentos válidos e distintos', async () => {
    const a = await generateScramble('333'), b = await generateScramble('333');
    expect(a).not.toBe(b); expect(a.split(' ').length).toBeGreaterThanOrEqual(18);
    expect(applyAlg(SOLVED, a)).not.toBeNull(); expect(isSolved(applyAlg(SOLVED, a)!)).toBe(false);
  }, 60000);
  it('lista as 17 modalidades da WCA; Smart Cube só nas de cubo 3x3', () => {
    expect(EVENTS.map((e) => e.id).sort()).toEqual(['222', '333', '333bf', '333fm', '333mbf', '333oh', '444', '444bf', '555', '555bf', '666', '777', 'clock', 'minx', 'pyram', 'skewb', 'sq1']);
    expect(EVENTS.filter((e) => usesSmartCube(e.id)).map((e) => e.id)).toEqual(['333', '333oh']); expect(usesSmartCube('inexistente')).toBe(false);
  });
  it('todas as modalidades geram scramble que cabe no limite do servidor (600)', async () => {
    for (const e of EVENTS) { const s = await generateScramble(e.id); expect(s.length, e.id).toBeGreaterThan(5); expect(s.length, e.id).toBeLessThanOrEqual(600); }
  }, 120000);
});
describe('tempo digitado', () => {
  it('aceita dígitos corridos e formato com separador', () => {
    const ok: [string, number][] = [['1234', 12340], ['10234', 62340], ['5', 50], ['12.34', 12340], ['12,3', 12300], [' 9.876 ', 9876], ['1:02.34', 62340], ['10:00', 600000], ['75.5', 75500]];
    for (const [t, ms] of ok) expect(parseTime(t), t).toBe(ms);
  });
  it('rejeita vazio, zero e formatos inválidos', () => { for (const t of ['', '0', '0.00', 'abc', '-5', '1:75', '1:2:3', '1e3', '12.3456']) expect(parseTime(t), t).toBeNull(); });
});
