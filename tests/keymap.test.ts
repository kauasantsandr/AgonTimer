import { describe, it, expect } from 'vitest';
import { actionOf, DEFAULT_KEYS, keyName, keymapOf } from '../src/timer/keymap';
describe('atalhos configuráveis', () => {
  it('padrão N, B, P, D e Delete', () => { expect(actionOf('N', DEFAULT_KEYS)).toBe('next'); expect(actionOf('Delete', DEFAULT_KEYS)).toBe('remove'); expect(actionOf('x', DEFAULT_KEYS)).toBeNull(); });
  it('troca vale; tecla reservada ou repetida é ignorada', () => {
    expect(keymapOf({ next: 'ArrowRight', prev: 'ArrowLeft' })).toMatchObject({ next: 'arrowright', prev: 'arrowleft', plus2: 'p' });
    expect(keymapOf({ next: ' ' }).next).toBe('n'); expect(keymapOf({ dnf: 'Escape' }).dnf).toBe('d');
    expect(keymapOf({ next: 'p' })).toEqual(DEFAULT_KEYS); // conflito com +2: volta ao padrão
  });
  it('nomes aceitos', () => { expect(keyName('Q')).toBe('q'); expect(keyName('F5')).toBeNull(); expect(keyName('Enter')).toBeNull(); expect(keyName('Backspace')).toBe('backspace'); });
});
