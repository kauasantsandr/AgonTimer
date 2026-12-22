import { cubeClockAllowed, usesSmartCube } from '../services/scrambles';
/** Métodos de medição, em ordem alfabética. Smart Cube só onde ele serve (`event` ausente: todos). */
export const MethodOptions = ({ event }: { event?: string }) => (<><option value="keys">Cronômetro</option><option value="type">Digitar tempo</option>{(!event || usesSmartCube(event)) && <option value="cube">Smart Cube</option>}<option value="gan">Smart Timer</option><option value="p2" disabled>Timer com cabo (P2) · em breve</option></>);
/** Quem mede no método Smart Cube, em ordem alfabética. */
export const SourceOptions = ({ event }: { event?: string }) => (<><option value="keys">Cronômetro</option>{(!event || cubeClockAllowed(event)) && <option value="cube">Smart Cube (1º giro até resolver)</option>}<option value="gan">Smart Timer</option></>);
