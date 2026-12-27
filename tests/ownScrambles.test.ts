import { describe, expect, it } from 'vitest';
import { puzzles } from 'cubing/puzzles';
import { IVY_FACES, IVY_SOLVED, applyIvy, ivyTable } from '../src/cube/ivy';
import { applyN, solvedN } from '../src/cube/nxn';
import { bigScramble, gigaAlg, gigaScramble } from '../src/services/ownScrambles';
import { EVENTS, generateScramble } from '../src/services/scrambles';
import { readScramble } from '../src/services/readScramble';
import { drawParts } from '../src/components/ScrambleDraw';
describe('cubos grandes', () => {
  it('do 8x8 ao 13x13: tamanho certo, todas as camadas usadas e desenho possível', () => {
    for (let n = 8; n <= 13; n++) { const s = bigScramble(n), m = s.split(' '); expect(m).toHaveLength(20 * (n - 2)); expect(applyN(n, s)).toHaveLength(6 * n * n); expect(applyN(n, s)).not.toBe(solvedN(n)); expect(Math.max(...m.map((x) => (/w/.test(x) ? parseInt(x) || 2 : 1)))).toBe(Math.floor(n / 2)); }
  });
  it('6x6: 80 giros, com 3 camadas só por U, R e F (3Dw, 3Lw e 3Bw são do 7x7), também no relay', async () => {
    for (let k = 0; k < 20; k++) for (const s of [await generateScramble('666'), (await generateScramble('relay', '0,0,0,0,1,0')).replace('6x6: ', '')]) {
      const m = s.split(' '); expect(m).toHaveLength(80); expect(m.filter((x) => !/^([URFDLB]w?|3[URF]w)['2]?$/.test(x))).toEqual([]); expect(m.some((x) => x[0] === '3')).toBe(true);
    }
  });
  it('não repete a mesma camada sem mudar de eixo', () => { const ax = (x: string) => 'UDRLFB'.indexOf(x.replace(/^\d+/, '')[0]) >> 1; for (let k = 0; k < 20; k++) { let seen = new Set<string>(), last = -1; for (const x of bigScramble(8).split(' ')) { const a = ax(x), id = x.replace(/['2]$/, ''); if (a !== last) { seen = new Set(); last = a; } expect(seen.has(id)).toBe(false); seen.add(id); } } });
  it('camadas com dois algarismos e voltas completas', () => { expect(applyN(22, '10Rw 10Rw 10Rw2')).toBe(solvedN(22)); expect(applyN(12, '6Uw')).toBe(applyN(12, "6Dw y")); });
});
describe('Ivy Cube', () => {
  it('cada giro volta em três e o inverso desfaz', () => { for (const m of 'RLDB') { expect(applyIvy(`${m} ${m} ${m}`)).toBe(IVY_SOLVED); expect(applyIvy(`${m} ${m}'`)).toBe(IVY_SOLVED); expect([...applyIvy(m)!].filter((c, i) => c !== IVY_SOLVED[i])).toHaveLength(6); } expect(applyIvy('R2')).toBeNull(); });
  it('R, horário visto de fora: a folha de cima vai para trás, a de trás para a direita', () => { const leaf = (s: string, f: string) => s['URFDLB'.indexOf(f) * 3 + 2], s = applyIvy('R')!; expect([leaf(s, 'R'), leaf(s, 'B'), leaf(s, 'U')]).toEqual(['B', 'U', 'R']); });
  it('29160 estados, no máximo a 8 giros; em cada face, as quinas são opostas', () => { const t = ivyTable(); expect(t.size).toBe(29160); expect(Math.max(...t.values())).toBeLessThanOrEqual(8); for (const f of IVY_FACES) expect(f.at[0] + f.at[1]).toBe(3); });
  it('scramble de 6 giros ou mais, sem repetir o mesmo lado', async () => { for (let i = 0; i < 40; i++) { const m = (await generateScramble('ivy')).split(' '); expect(m.length).toBeGreaterThanOrEqual(6); m.forEach((x, k) => expect(x[0]).not.toBe(m[k - 1]?.[0])); expect(ivyTable().get(applyIvy(m.join(' '))!)).toBeGreaterThanOrEqual(2); } });
});
describe('Gigaminx', () => {
  it('no Megaminx, onde R++ existe, a conversão dá o mesmo estado', async () => { const kp = (await puzzles.megaminx.kpuzzle()).defaultPattern(); for (const m of ['R++', 'R--', 'D++', 'D--', "R++ D-- U' R-- D++ U"]) expect(kp.applyAlg(gigaAlg(m)).isIdentical(kp.applyAlg(m)), m).toBe(true); });
  it('o desenho aceita o scramble inteiro', async () => { const s = gigaScramble(), kp = (await puzzles.gigaminx.kpuzzle()).defaultPattern(); expect(s.split('\n')).toHaveLength(10); expect(kp.applyAlg(drawParts('gigaminx', s)[0].alg).isIdentical(kp)).toBe(false); expect(kp.applyAlg(gigaAlg('r++ r--')).isIdentical(kp)).toBe(true); });
});
it('todo scramble próprio tem desenho e é aceito ao fixar', async () => { for (const e of EVENTS.filter((x) => x.own)) { const s = await generateScramble(e.id); expect(await readScramble(e.id, s), e.id).toEqual({ scr: s }); expect(drawParts(e.id, s)[0].puzzle).toBe(e.size ? `${e.size}x${e.size}x${e.size}` : e.id); } });
