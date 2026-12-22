import type { Session, Settings } from '../types';
import { cubeClockAllowed } from '../services/scrambles';
/** Método de medição, escolhido por sessão: teclado ou toque, digitação, Smart Timer ou Cubo Smart. */
export type Method = 'keys' | 'type' | 'gan' | 'cube';
/** Fonte do tempo no método Cubo Smart. */
export type TimeSource = 'keys' | 'gan' | 'cube';
/** A inspeção está desativada nesta versão. O núcleo e as configurações a suportam: ligar aqui a traz de volta. */
export const INSPECTION = false;
/** Sessões antigas seguem o ajuste global. Cubo Smart só vale em modalidades com 3x3. */
export function methodOf(s: Pick<Session, 'method'>, set: Pick<Settings, 'entry'>, trainable: boolean): Method {
  const m = s.method ?? set.entry ?? 'keys';
  return m === 'cube' && !trainable ? 'keys' : m;
}
/** Fonte do tempo no Cubo Smart. Onde o cubo não pode medir (Blind), a escolha "cube" vale como teclado. */
export const sourceOf = (s: Pick<Session, 'clock' | 'event'>): TimeSource => (s.clock === 'cube' && !cubeClockAllowed(s.event) ? 'keys' : s.clock ?? 'keys');
