import { kindOf } from '../lib/result';
/**
 * Se o widget tem uso na sessão atual; fora dela ele some da coluna, sem mudar a escolha salva.
 * Solve ao vivo: só no método Smart Cube. Dispositivos: não no FMC nem no Multi-Blind (resultado digitado). Desenho: só não no Multi-Blind, que não tem scramble do app.
 */
export function widgetFits(id: string, event: string, method: string): boolean {
  if (id === 'live' || id === 'stages') return method === 'cube';
  if (id === 'cross') return ['333', '333oh'].includes(event);
  if (id === 'next' || id === 'goal' || id === 'cube') return kindOf(event) !== 'mbf';
  if (id === 'devices') return kindOf(event) === 'time';
  return true;
}
