import { describe, it, expect } from 'vitest';
import { accentVars, cubeColors, SCHEMES } from '../src/lib/appearance';
describe('aparência', () => {
  it('esquema japonês troca o oposto do branco e o amarelo vai para trás', () => { const c = cubeColors({ scheme: 'japanese' }); expect([c.U, c.D, c.B]).toEqual(['#ffffff', '#0051ba', '#ffd500']); });
  it('padrão é o ocidental; trocas da pessoa só com cor válida', () => {
    expect(cubeColors(undefined)).toEqual(SCHEMES.western.colors);
    expect(cubeColors({ custom: { F: '#00FF00', R: 'vermelho' as string } })).toMatchObject({ F: '#00ff00', R: SCHEMES.western.colors.R });
    expect(cubeColors({ scheme: 'xyz' as never }).D).toBe('#ffd500');
  });
  it('destaque desconhecido volta ao azul', () => expect(accentVars('nada', 'light')).toEqual({ ac: '#4a5bff', on: '#ffffff' }));
});
