import { describe, expect, it } from 'vitest';
import { EVENTS, generateScramble, noScramble } from '../src/services/scrambles';
import { readScramble, sq1Blocked } from '../src/services/readScramble';
const scr = async (event: string, raw: string, opt = {}) => { const r = await readScramble(event, raw, opt); return 'scr' in r ? r.scr : r; };
describe('scramble digitado ou colado', () => {
  it('todo scramble que o app gera é aceito na própria modalidade, sem mudar', async () => {
    for (const e of EVENTS.filter((x) => !noScramble(x.id) && !['kilominx', 'guildford', 'miniguild'].includes(x.id))) { const s = await generateScramble(e.id); expect(await scr(e.id, s), e.id).toBe(s); }
  }, 120_000);
  it('recusa o movimento que não existe no quebra-cabeça e diz qual é', async () => {
    for (const [e, raw, bad] of [['222', 'R U Fw2', 'Fw2'], ['222', "R M U", 'M'], ['333', 'R U 3Fw', '3Fw'], ['333', 'R5 U', 'R5'], ['444', 'R 3Uw2 4Rw', '4Rw'], ['555', 'R UR3+', 'UR3+'], ['pyram', "R Rw", 'Rw'], ['skewb', "R x9 Q", 'Q'], ['clock', "UR3+ R2", 'R2'], ['minx', 'R++ Rw', 'Rw'], ['sq1', '(1,0) / R', 'R'], ['ivy', "R L' U", 'U'], ['tr_pll', 'R U Dww', 'Dww'], ['888', '5Rw 8Rw', '8Rw']] as const)
      expect(await scr(e, raw), `${e} ${raw}`).toMatchObject({ bad });
    for (const x of ['', '  \n ', 'oi']) expect(await scr('333', x)).toHaveProperty('bad');
  });
  it('aceita as notações de cada um, com aspas e espaços arrumados', async () => {
    expect(await scr('333', " R  U’ F2\nD ")).toBe("R U' F2 D"); expect(await scr('333', "Rw2 M' x f")).toBe("Rw2 M' x f"); expect(await scr('666', "3Rw2 Uw' F")).toBe("3Rw2 Uw' F"); expect(await scr('pyram', "R L' u b'")).toBe("R L' u b'");
    expect(await scr('minx', "R++ D-- U\nR-- D++ U'")).toBe("R++ D-- U\nR-- D++ U'"); expect(await scr('sq1', '(1, 0) / (3, 3) /')).toBe('(1, 0) / (3, 3) /');
  });
  it('Square-1: aponta o corte que não gira', async () => { expect(await scr('sq1', '(1, 0) / (1, 0) /')).toMatchObject({ why: 'sq1' }); expect(sq1Blocked(['/', '/', '(3,0)', '/'])).toBeNull(); });
  it('relay: uma linha por cubo, na ordem', async () => {
    const ok = '2x2: R U\n3x3: F Rw\n4x4: Rw2 U'; expect(await scr('relay234', ok)).toBe(ok);
    for (const x of ['2x2: R U\n3x3: F', 'R U\nF\nRw', '3x3: R\n2x2: F\n4x4: U']) expect(await scr('relay234', x)).toMatchObject({ why: 'legs' });
    expect(await scr('relay234', '2x2: R U\n3x3: F\n4x4: 5Rw')).toMatchObject({ bad: '5Rw' }); expect(await scr('relay', '3x3: R\n3x3: U', { relay: '0,2,0,0,0,0' })).toBe('3x3: R\n3x3: U');
  });
  it('no Smart Cube, só giros das faces', async () => { expect(await scr('333', 'R Uw F', { faces: true })).toMatchObject({ bad: 'Uw', why: 'faces' }); expect(await scr('333', "R U2 F'", { faces: true })).toBe("R U2 F'"); });
});
