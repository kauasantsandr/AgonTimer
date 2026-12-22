/** Atalhos de uma tecla no Timer, configuráveis em Ajustes. Espaço (preparar e iniciar) e Esc (cancelar) são fixos. */
export type KeyAction = 'next' | 'prev' | 'plus2' | 'dnf' | 'remove';
export const KEY_ACTIONS: { id: KeyAction; label: string }[] = [
  { id: 'next', label: 'Próximo scramble' }, { id: 'prev', label: 'Scramble anterior' }, { id: 'plus2', label: '+2 no último solve' },
  { id: 'dnf', label: 'DNF no último solve' }, { id: 'remove', label: 'Excluir o último solve' }];
export const DEFAULT_KEYS: Record<KeyAction, string> = { next: 'n', prev: 'b', plus2: 'p', dnf: 'd', remove: 'delete' };
/** Teclas que não podem virar atalho: são do timer, da navegação ou de botões. */
const RESERVED = new Set([' ', 'escape', 'tab', 'enter', 'shift', 'control', 'alt', 'meta', 'capslock', 'dead', 'unidentified', 'process']);
/** Nome guardado de uma tecla (KeyboardEvent.key em minúsculas), ou null se ela não pode ser atalho. */
export function keyName(key: string): string | null {
  const k = key.toLowerCase();
  if (RESERVED.has(k) || /^f\d+$/.test(k)) return null;
  return [...k].length === 1 || /^(delete|backspace|insert|home|end|pageup|pagedown|arrow(up|down|left|right))$/.test(k) ? k : null;
}
/** Atalhos efetivos: os padrões com as trocas válidas da pessoa. Se duas ações ficarem com a mesma tecla, a troca é ignorada. */
export function keymapOf(custom: Partial<Record<KeyAction, string>> | undefined): Record<KeyAction, string> {
  const out = { ...DEFAULT_KEYS };
  for (const { id } of KEY_ACTIONS) { const k = custom?.[id] && keyName(custom[id]!); if (k) out[id] = k; }
  const used = Object.values(out);
  return used.length === new Set(used).size ? out : { ...DEFAULT_KEYS };
}
/** Ação da tecla apertada, ou null. */
export const actionOf = (key: string, map: Record<KeyAction, string>): KeyAction | null => {
  const k = key.toLowerCase(); return (KEY_ACTIONS.find(({ id }) => map[id] === k)?.id) ?? null;
};
/** Como mostrar a tecla. */
export const keyLabel = (k: string) => ({ delete: 'Delete', backspace: 'Backspace', insert: 'Insert', home: 'Home', end: 'End', pageup: 'Page Up', pagedown: 'Page Down', arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→' } as Record<string, string>)[k] ?? k.toUpperCase();
