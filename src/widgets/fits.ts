import { kindOf } from '../lib/result';
/**
 * Se o widget tem uso na sessão atual; fora dela ele some da coluna, sem mudar a escolha salva.
 * Solve ao vivo: só no método Cubo Smart. Dispositivos e desenho do scramble: não no FMC nem no Multi-Blind (resultado digitado).
 */
export function widgetFits(id: string, event: string, method: string): boolean {
  if (id === 'live') return method === 'cube';
  if (id === 'devices' || id === 'cube') return kindOf(event) === 'time';
  return true;
}
