import type { Settings } from '../types';
import { usesSmartCube } from '../services/scrambles';
/** O cubo conectado aparece grande no centro do timer. */
export const cubeOnStage = (set: Pick<Settings, 'cubeStage'>, event: string, connected: boolean) => connected && set.cubeStage !== false && usesSmartCube(event);
/** Durante a solve com Smart Cube, a tela fica só com o cubo, o tempo e o TPS. */
export const soloSolve = (set: Pick<Settings, 'cubeFocus'>, at: { running: boolean; method: string }, connected: boolean) => connected && at.running && at.method === 'cube' && set.cubeFocus !== false;
