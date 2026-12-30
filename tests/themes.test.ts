import { describe, expect, it } from 'vitest';
import { addTheme, pickTheme, removeTheme, renameTheme, switchMode, themesOf } from '../src/lib/themes';
import { backupText, readImport } from '../src/lib/backup';
import type { Settings } from '../src/types';
const base: Settings = { theme: 'dark', insp: false, hold: 300, name: 'A', serverUrl: '' }, on = (s: Settings, p: Partial<Settings>): Settings => ({ ...s, ...p });
const black = { bg: '#000000', panel: '#000000', accent: '#ff0000' }, mine = on(base, { look: { colors: black, side: 'right', radius: 4 }, pbColor: '#ffee00' });
const names = (s: Settings) => themesOf(s).list.map((t) => t.name);
describe('claro e escuro', () => {
  it('o claro não herda o fundo preto; fica o destaque, e as posições são comuns', () => { const l = on(mine, switchMode(mine, 'light')); expect(l.theme).toBe('light'); expect(l.look).toEqual({ colors: { accent: '#ff0000' }, side: 'right', radius: 4 }); expect(l.pbColor).toBeUndefined(); });
  it('cada modo guarda o seu, e mudar uma posição num vale no outro', () => {
    let s = on(mine, switchMode(mine, 'light')); s = on(s, { look: { ...s.look, colors: { bg: '#ffffff' }, side: 'top' } }); s = on(s, switchMode(s, 'dark'));
    expect(s.look).toEqual({ colors: black, side: 'top', radius: 4 }); expect(s.pbColor).toBe('#ffee00'); s = on(s, switchMode(s, 'light')); expect(s.look?.colors).toEqual({ bg: '#ffffff' }); expect(switchMode(s, 'light')).toEqual({});
  });
  it('quem já estava no claro com fundo preto ilegível: as cores voltam ao escuro e o claro fica limpo', () => { const s = on(mine, { theme: 'light' }), d = on(s, switchMode(s, 'dark')); expect(d.look?.colors).toEqual(black); expect(on(d, switchMode(d, 'light')).look?.colors).toEqual({ accent: '#ff0000' }); });
  it('fundo escuro legível no claro não se perde', () => { const c = { bg: '#000000', text: '#ffffff' }, s = on(base, { theme: 'light', look: { colors: c } }), d = on(s, switchMode(s, 'dark')); expect(on(d, switchMode(d, 'light')).look?.colors).toEqual(c); });
});
describe('perfis de tema', () => {
  it('o novo é uma cópia, e editar um não muda o outro, nos dois modos', () => {
    let s = on(mine, addTheme(mine, 'B', 'b')); expect(names(s)).toEqual(['Meu tema', 'B']); expect(s.look?.colors).toEqual(black);
    s = on(s, { look: { ...s.look, colors: { bg: '#112233' } } }); s = on(s, switchMode(s, 'light')); s = on(s, { look: { ...s.look, colors: { bg: '#eeeeff' } } });
    s = on(s, pickTheme(s, 'meu')); expect(s.theme).toBe('light'); expect(s.look?.colors).toEqual({ accent: '#ff0000' }); s = on(s, switchMode(s, 'dark')); expect(s.look?.colors).toEqual(black);
    s = on(s, pickTheme(s, 'b')); expect(s.look?.colors).toEqual({ bg: '#112233' }); expect(on(s, switchMode(s, 'light')).look?.colors).toEqual({ bg: '#eeeeff' });
  });
  it('renomear e excluir; o último não sai', () => { let s = on(mine, addTheme(mine, 'B', 'b')); s = on(s, renameTheme(s, 'C')); expect(names(s)).toEqual(['Meu tema', 'C']); s = on(s, { look: {} }); s = on(s, removeTheme(s)); expect(names(s)).toEqual(['Meu tema']); expect(s.look?.colors).toEqual(black); expect(removeTheme(s)).toEqual({}); });
  it('vão no backup, e o que é inválido fica de fora', () => {
    let s = on(mine, switchMode(mine, 'light')); s = on(s, addTheme(s, 'B', 'b')); const back = (set: unknown) => readImport(backupText({ sessions: [{ id: 's', name: 'a', event: '333', solves: [] }], cur: 's', set } as never)).set as Settings;
    const r = on(base, back(s)); expect(on(r, switchMode(r, 'dark')).look?.colors).toEqual(black); expect(on(r, pickTheme(r, 'meu')).look?.colors).toEqual({ accent: '#ff0000' });
    const bad = back({ ...base, alt: { look: { colors: { bg: 'url(x)' } }, pbColor: 1 }, themes: [{ id: 'a b', name: 'x' }, { id: 'ok', name: ' N ', dark: 3 }, { id: 'ok', name: 'dup' }, null] }); expect(bad.alt).toEqual({ look: {} }); expect(bad.themes).toEqual([{ id: 'ok', name: 'N' }]);
  });
  it('arquivo antigo, sem o outro modo, não mistura com o daqui', () => { const f = readImport(JSON.stringify({ sessions: [{ id: 's', name: 'a', event: '333', solves: [] }], set: { theme: 'light' } })).set!; expect('alt' in f && f.alt === undefined).toBe(true); });
});
