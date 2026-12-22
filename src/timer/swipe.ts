import type { KeyAction } from './keymap';
/** Gestos no Timer pelo celular. Cada direção faz uma ação: as dos atalhos de teclado, mais as que só fazem sentido na tela pequena. */
export type SwipeDir = 'right' | 'left' | 'down' | 'up';
export type SwipeAction = KeyAction | 'ok' | 'pen' | 'session' | 'widgets' | 'none';
export const SWIPE_DIRS: { id: SwipeDir; label: string }[] = [{ id: 'right', label: 'Da esquerda para a direita' }, { id: 'left', label: 'Da direita para a esquerda' }, { id: 'down', label: 'De cima para baixo' }, { id: 'up', label: 'De baixo para cima' }];
/** Em ordem alfabética, com "Nada" no fim. */
export const SWIPE_ACTIONS: { id: SwipeAction; label: string }[] = [
  { id: 'plus2', label: '+2 na última solve' }, { id: 'session', label: 'Abrir a sessão' }, { id: 'widgets', label: 'Abrir os widgets' }, { id: 'dnf', label: 'DNF na última solve' }, { id: 'remove', label: 'Excluir a última solve' },
  { id: 'pen', label: 'Penalidade da última solve' }, { id: 'next', label: 'Próximo scramble' }, { id: 'prev', label: 'Scramble anterior' }, { id: 'ok', label: 'Tirar a penalidade' }, { id: 'none', label: 'Nada' }];
export const DEFAULT_SWIPES: Record<SwipeDir, SwipeAction> = { right: 'prev', left: 'next', down: 'pen', up: 'widgets' };
export type Swipes = Partial<Record<SwipeDir, SwipeAction>>;
/** Gestos efetivos: os padrões com as trocas válidas da pessoa. */
export function swipesOf(custom: Swipes | undefined): Record<SwipeDir, SwipeAction> {
  const out = { ...DEFAULT_SWIPES };
  for (const { id } of SWIPE_DIRS) if (SWIPE_ACTIONS.some((a) => a.id === custom?.[id])) out[id] = custom![id]!;
  return out;
}
/** O dedo precisa sair do lugar logo: depois deste prazo a pessoa está segurando para iniciar, e tremer não vira gesto. */
export const SWIPE_START = 350, SWIPE_SLACK = 24;
const FAR = 56, SLOW = 900;
/** Direção de um movimento completo, ou null se foi curto, lento ou torto demais. */
export function swipeDir(dx: number, dy: number, ms: number): SwipeDir | null {
  const x = Math.abs(dx), y = Math.abs(dy); if (ms > SLOW || Math.max(x, y) < FAR || Math.max(x, y) < 1.6 * Math.min(x, y)) return null;
  return x > y ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
}
