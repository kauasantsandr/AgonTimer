import { connectGanCube, type GanCubeConnection } from 'gan-web-bluetooth';
import type { Subscription } from 'rxjs';
import type { CubeEvent } from './normalize';
export interface CubeLink { disconnect(): void; /** pede o estado atual (FACELETS) */ sync(): Promise<void>; /** marca o estado interno do cubo como resolvido */ reset(): Promise<void> }
/** Conecta a um GAN Smart Cube real (Web Bluetooth) e emite eventos normalizados. */
export async function connectCube(onEvent: (e: CubeEvent) => void): Promise<CubeLink> {
  if (!navigator.bluetooth) throw new Error('Web Bluetooth indisponível. Use Chrome ou Edge em localhost ou HTTPS.');
  let conn: GanCubeConnection;
  try { conn = await connectGanCube(); } catch (e) { throw cubeConnectError(e); }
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
/**
 * O cubo cifra os dados com uma chave derivada do seu endereço MAC. A biblioteca o lê dos anúncios BLE por
 * `watchAdvertisements()`, que no Chrome ainda depende de recurso experimental; sem ele, a conexão é impossível.
 * Troca a mensagem da biblioteca por uma explicação para quem usa o app. Os demais erros passam como vieram.
 */
export function cubeConnectError(e: unknown): Error {
  const msg = e instanceof Error ? e.message : String(e);
  if (/Unable to determine cube MAC address/i.test(msg)) return new Error('Não foi possível ler o endereço Bluetooth (MAC) do cubo, que é necessário para decifrar os dados dele. Este navegador não o fornece. Se o cubo estava ligado e perto do aparelho, a conexão do cubo não é possível neste navegador.');
  return e instanceof Error ? e : new Error(msg);
}
