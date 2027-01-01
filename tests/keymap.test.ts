import { describe, it, expect } from 'vitest';
import { actionOf, altKeyOf, DEFAULT_KEYS, keyLabel, keyName, keymapOf } from '../src/timer/keymap';
describe('atalhos configuráveis', () => {
  it('padrão N, B, X, D e Delete', () => { expect(actionOf('N', DEFAULT_KEYS)).toBe('next'); expect(actionOf('Delete', DEFAULT_KEYS)).toBe('remove'); expect(actionOf('q', DEFAULT_KEYS)).toBeNull(); });
  it('troca vale; tecla reservada ou repetida é ignorada', () => {
    expect(keymapOf({ next: 'ArrowUp', prev: 'ArrowDown' })).toMatchObject({ next: 'arrowup', prev: 'arrowdown', plus2: 'x' });
    expect(keymapOf({ next: ' ' }).next).toBe('n'); expect(keymapOf({ dnf: 'Escape' }).dnf).toBe('d');
    expect(keymapOf({ next: 'x' })).toEqual(DEFAULT_KEYS); // conflito com +2: volta ao padrão
  });
  it('combinação fixa com Alt não pode ser escolhida; a salva antes (P no +2) volta ao padrão', () => {
    for (const k of ['0', '1', '7', 'c', 'm', 'p', 's', 'z', 'ArrowLeft', 'ArrowRight']) expect(keyName(k), k).toBeNull();
    expect(keymapOf({ next: 'j', prev: 'b', plus2: 'p', dnf: 'd', remove: 'delete' })).toEqual({ ...DEFAULT_KEYS, next: 'j' });
  });
  it('Option no Mac gera símbolo: vale a tecla física', () => {
    expect(altKeyOf({ key: 'Dead', code: 'KeyN' })).toBe('n'); expect(altKeyOf({ key: '∂', code: 'KeyD' })).toBe('d'); expect(altKeyOf({ key: 'Delete', code: 'Delete' })).toBe('Delete'); expect(altKeyOf({ key: 'a', code: 'KeyQ' })).toBe('a');
  });
  it('mostra o Alt', () => { expect(keyLabel('n')).toBe('Alt+N'); expect(keyLabel('delete')).toBe('Alt+Delete'); });
  it('nomes aceitos', () => { expect(keyName('Q')).toBe('q'); expect(keyName('F5')).toBeNull(); expect(keyName('Enter')).toBeNull(); expect(keyName('Backspace')).toBe('backspace'); });
});
