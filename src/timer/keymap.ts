import { tl } from '../lib/i18n';
/** Quais teclas iniciam e param o tempo: só o espaço, ou qualquer uma menos Esc. */
export type KeyMode = 'space' | 'any';
export const START_KEY: KeyMode = 'space', STOP_KEY: KeyMode = 'any';
const NEVER = /^(escape|f\d+|audio.*|media.*|launch.*|browser.*|unidentified|process)$/, NOT_START = /^(tab|shift|control|alt|altgraph|meta|os|capslock|numlock|scrolllock|contextmenu|printscreen|pause)$/;
type Key = Pick<KeyboardEvent, 'key' | 'code'>;
/** Teclas de navegação e modificadoras não iniciam: elas são usadas para outras coisas com o timer parado. */
export const startsWith = (e: Key, mode: KeyMode = START_KEY) => e.code === 'Space' || (mode === 'any' && !NEVER.test(e.key.toLowerCase()) && !NOT_START.test(e.key.toLowerCase()));
export const stopsWith = (e: Key, mode: KeyMode = STOP_KEY) => e.code === 'Space' || (mode === 'any' && !NEVER.test(e.key.toLowerCase()));
/** Atalhos de uma tecla no Timer, configuráveis em Ajustes. Esc (cancelar) é fixo. Quando qualquer tecla inicia, eles ficam desligados. */
export type KeyAction = 'next' | 'prev' | 'plus2' | 'dnf' | 'remove';
export const KEY_ACTIONS: { id: KeyAction; label: string }[] = [
  { id: 'next', label: tl`Próximo scramble` }, { id: 'prev', label: tl`Scramble anterior` }, { id: 'plus2', label: tl`+2 no último solve` },
  { id: 'dnf', label: tl`DNF no último solve` }, { id: 'remove', label: tl`Excluir o último solve` }];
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
