import { describe, expect, it } from 'vitest';
import { applyN } from '../src/cube/nxn';
import { onlyURF } from '../src/cube/two';
import { generateScramble } from '../src/services/scrambles';
/** As 24 posições do cubo inteiro. */
const TURNS = ['', 'x', 'x2', "x'", 'z', "z'"].flatMap((a) => ['', 'y', 'y2', "y'"].map((b) => `${a} ${b}`.trim()));
/** O mesmo estado, a menos de virar o cubo inteiro. */
const equal = (a: string, b: string) => TURNS.some((r) => applyN(2, `${b} ${r}`) === applyN(2, a));
describe('2x2 só com U, R e F', () => {
  it('leva ao mesmo estado, com qualquer face', () => {
    let seed = 5; const rnd = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n; };
    for (let i = 0; i < 500; i++) { const a = Array.from({ length: 1 + rnd(12) }, () => 'URFDLB'[rnd(6)] + ['', "'", '2'][rnd(3)]).join(' '), b = onlyURF(a); expect(b).toMatch(/^([URF][2']?( |$))*$/); expect(equal(a, b), `${a} → ${b}`).toBe(true); }
  }, 30000);
  it('não mexe no que já está certo', () => expect(onlyURF("R U2 F' R")).toBe("R U2 F' R"));
  it('scrambles gerados, inclusive no relay e no 2x2 OH', async () => {
    const legs = [...await Promise.all(Array.from({ length: 200 }, () => generateScramble('222'))), await generateScramble('222oh'), ...(await generateScramble('relay', '2,0,0,0,0,0')).split('\n').map((l) => l.replace('2x2: ', ''))];
    for (const s of legs) { expect(s).toMatch(/^[URF][2']?( [URF][2']?)+$/); expect(s.split(' ').length).toBe(11); expect(s).not.toMatch(/([URF])[2']? \1/); }
  }, 30000);
});
