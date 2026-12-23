import { tl } from '../lib/i18n';
import { cubeClockAllowed, usesSmartCube } from '../services/scrambles';
/** Métodos de medição, em ordem alfabética. Smart Cube só onde ele serve (`event` ausente: todos). */
export const MethodOptions = ({ event }: { event?: string }) => (<><option value="keys">{tl`Cronômetro`}</option><option value="type">{tl`Digitar tempo`}</option>{(!event || usesSmartCube(event)) && <option value="cube">Smart Cube</option>}<option value="gan">Smart Timer</option><option value="p2">{tl`Timer com cabo (P2)`}</option></>);
/** Quem mede no método Smart Cube, em ordem alfabética. */
export const SourceOptions = ({ event }: { event?: string }) => (<><option value="keys">{tl`Cronômetro`}</option>{(!event || cubeClockAllowed(event)) && <option value="cube">{tl`Smart Cube (1º giro até resolver)`}</option>}<option value="gan">Smart Timer</option><option value="p2">{tl`Timer com cabo (P2)`}</option></>);
/** O que o seletor compacto da tela do Timer mostra fechado; a lista aberta traz os nomes completos. */
export const METHOD_NAME = { keys: tl`Cronômetro`, type: tl`Digitar tempo`, cube: 'Smart Cube', gan: 'Smart Timer', p2: tl`Timer com cabo` };
export const SOURCE_NAME = { keys: tl`cronômetro`, cube: tl`cubo`, gan: 'Smart Timer', p2: tl`cabo P2` };
