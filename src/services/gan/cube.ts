import { connectGanCube, type GanCubeConnection } from 'gan-web-bluetooth';
import type { Subscription } from 'rxjs';
import type { CubeEvent } from './normalize';
export interface CubeLink { disconnect(): void; /** pede o estado atual (FACELETS) */ sync(): Promise<void>; /** marca o estado interno do cubo como resolvido */ reset(): Promise<void> }
/** Conecta a um GAN Smart Cube real (Web Bluetooth) e emite eventos normalizados. */
export async function connectCube(onEvent: (e: CubeEvent) => void): Promise<CubeLink> {
  if (!navigator.bluetooth) throw new Error('Web Bluetooth indisponível. Use Chrome ou Edge em localhost ou HTTPS.');
  const conn: GanCubeConnection = await connectGanCube();
  const sub: Subscription = conn.events$.subscribe((e: any) => {
    if (e.type === 'FACELETS') onEvent({ type: 'facelets', facelets: e.facelets, serial: e.serial, at: e.timestamp });
    else if (e.type === 'MOVE') onEvent({ type: 'move', move: e.move, serial: e.serial, localTs: e.localTimestamp, cubeTs: e.cubeTimestamp, at: e.timestamp });
    else if (e.type === 'HARDWARE') onEvent({ type: 'hardware', name: e.hardwareName });
    else if (e.type === 'BATTERY') onEvent({ type: 'battery', level: e.batteryLevel });
    else if (e.type === 'DISCONNECT') onEvent({ type: 'disconnect' });
  });
  await conn.sendCubeCommand({ type: 'REQUEST_HARDWARE' });
  await conn.sendCubeCommand({ type: 'REQUEST_BATTERY' });
  await conn.sendCubeCommand({ type: 'REQUEST_FACELETS' });
  return { disconnect: () => { sub.unsubscribe(); conn.disconnect(); }, sync: () => conn.sendCubeCommand({ type: 'REQUEST_FACELETS' }), reset: () => conn.sendCubeCommand({ type: 'REQUEST_RESET' }) };
}
