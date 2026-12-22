import type { Session, Settings } from '../types';
import { cubeClockAllowed } from '../services/scrambles';
/** Método de medição, escolhido por sessão: teclado ou toque, digitação, Smart Timer, timer com cabo (P2) ou Smart Cube. */
export type Method = 'keys' | 'type' | 'gan' | 'p2' | 'cube';
/** Fonte do tempo no método Smart Cube. */
export type TimeSource = 'keys' | 'gan' | 'p2' | 'cube';
/** Inspeção na tentativa: ligada nos ajustes, fora do Blind (a memorização conta no tempo) e com alguém para iniciar (o cubo como fonte começa no 1º giro). */
export const inspects = (set: Pick<Settings, 'inspOn'>, event: string, source: TimeSource): boolean => !!set.inspOn && source !== 'cube' && !/bf$/.test(event);
/** Sessões sem método próprio seguem o ajuste global. Smart Cube só vale em modalidades com 3x3. */
export function methodOf(s: Pick<Session, 'method'>, set: Pick<Settings, 'entry'>, trainable: boolean): Method {
  const m = s.method ?? set.entry ?? 'keys';
  return m === 'cube' && !trainable ? 'keys' : m;
}
/** Fonte do tempo no Smart Cube; sem escolha, o próprio cubo. Onde o cubo não pode medir (Blind), a escolha "cube" vale como cronômetro. */
export function sourceOf(s: Pick<Session, 'clock' | 'event'>, set: Pick<Settings, 'clock'> = {}): TimeSource { const c = s.clock ?? set.clock ?? 'cube'; return c === 'cube' && !cubeClockAllowed(s.event) ? 'keys' : c; }
