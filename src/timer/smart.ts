import type { SessionSettings, Settings } from '../types';
import { isHidden } from './hide';
import { usesSmartCube } from '../services/scrambles';
/** O cubo conectado aparece grande no centro do timer. */
export const cubeOnStage = (set: Pick<Settings, 'cubeStage'>, event: string, connected: boolean) => connected && set.cubeStage !== false && usesSmartCube(event);
/** Solve com a sessão, a barra e o scramble escondidos: o tempo vai para o centro exato da janela. */
export const wideSolve = (set: SessionSettings & Pick<Settings, 'hide' | 'focus' | 'cubeStage'>, at: { running: boolean }, event: string, connected: boolean) => at.running && !cubeOnStage(set, event, connected) && ['session', 'bar', 'scramble'].every((id) => isHidden(set, id));
/** Durante a solve com Smart Cube, a tela fica só com o cubo, o tempo e o TPS. */
export const soloSolve = (set: Pick<Settings, 'cubeFocus'>, at: { running: boolean; method: string }, connected: boolean) => connected && at.running && at.method === 'cube' && set.cubeFocus !== false;
