import { kindOf } from '../lib/result';
import { usesSmartCube } from '../services/scrambles';
/**
 * Se o widget tem uso na sessão atual; fora dela ele some da coluna, sem mudar a escolha salva.
 * Solve ao vivo: só no método Smart Cube. Dispositivos: não no FMC nem no Multi-Blind (resultado digitado). Desenho: só não no Multi-Blind, que não tem scramble do app.
 */
export const widgetFits = (id: string, event: string, method: string): boolean => widgetForEvent(id, event) && (method === 'cube' || !(id === 'live' || id === 'stages'));
/** Se o widget tem uso na modalidade, em algum método: os do 3x3 não são oferecidos nos outros quebra-cabeças. */
export function widgetForEvent(id: string, event: string): boolean {
  if (id === 'live' || id === 'stages') return usesSmartCube(event);
  if (id === 'cross') return ['333', '333oh'].includes(event);
  if (id === 'next' || id === 'goal' || id === 'cube') return kindOf(event) !== 'mbf';
  if (id === 'devices') return kindOf(event) === 'time';
  return true;
}
