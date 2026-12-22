import { cubeClockAllowed, usesSmartCube } from '../services/scrambles';
/** Métodos de medição, em ordem alfabética. Smart Cube só onde ele serve (`event` ausente: todos). */
export const MethodOptions = ({ event }: { event?: string }) => (<><option value="keys">Cronômetro</option><option value="type">Digitar tempo</option>{(!event || usesSmartCube(event)) && <option value="cube">Smart Cube</option>}<option value="gan">Smart Timer</option><option value="p2">Timer com cabo (P2)</option></>);
/** Quem mede no método Smart Cube, em ordem alfabética. */
export const SourceOptions = ({ event }: { event?: string }) => (<><option value="keys">Cronômetro</option>{(!event || cubeClockAllowed(event)) && <option value="cube">Smart Cube (1º giro até resolver)</option>}<option value="gan">Smart Timer</option><option value="p2">Timer com cabo (P2)</option></>);
/** O que o seletor compacto da tela do Timer mostra fechado; a lista aberta traz os nomes completos. */
export const METHOD_NAME = { keys: 'Cronômetro', type: 'Digitar tempo', cube: 'Smart Cube', gan: 'Smart Timer', p2: 'Timer com cabo' };
export const SOURCE_NAME = { keys: 'cronômetro', cube: 'cubo', gan: 'Smart Timer', p2: 'cabo P2' };
