import { tl } from '../../lib/i18n';
import { connectGanCube, type GanCubeConnection } from 'gan-web-bluetooth';
import type { Subscription } from 'rxjs';
import type { CubeEvent } from './normalize';
import { connectOther, isOtherCube, otherCubes, unnamedQiyi } from '../cubes/connect';
import { bluetoothError, isBrave } from './bluetooth';
import { DEVICE_INFO_SERVICE, hexBytes, isGenuineFacelets, macCandidates, readSystemId } from './mac';
export interface CubeLink { disconnect(): void; /** pede o estado atual (FACELETS) */ sync(): Promise<void>; /** marca o estado interno do cubo como resolvido */ reset(): Promise<void> }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/**
 * Conecta a um Smart Cube real (Web Bluetooth) e emite eventos normalizados. Um seletor só: os de outras marcas (services/cubes) saem deste caminho assim que são escolhidos.
 *
 * O MAC do cubo salga a chave de criptografia. A biblioteca o tenta primeiro pelos anúncios BLE
 * (`watchAdvertisements()`, experimental no Chrome): esse caminho segue intacto. Sem ele, o MAC vem do System ID
 * que o próprio cubo informa (mac.ts), e cada leitura possível só é aceita se o cubo responder com um estado válido.
 */
export async function connectCube(onEvent: (e: CubeEvent) => void, verifyMs = 3000): Promise<CubeLink> {
  if (!navigator.bluetooth) throw new Error(tl`Web Bluetooth indisponível. Use Chrome ou Edge em localhost ou HTTPS.`);
  const bt = navigator.bluetooth as Bluetooth & { requestDevice: (o?: RequestDeviceOptions) => Promise<BluetoothDevice> };
  const own = Object.prototype.hasOwnProperty.call(bt, 'requestDevice'), original = bt.requestDevice;
  let chosen: BluetoothDevice | null = null;
  // A biblioteca chama requestDevice sozinha. Aqui ela também pede o serviço Device Information e, ao tentar outra
  // leitura do System ID, recebe o aparelho já escolhido, sem abrir o seletor de novo.
  let other: BluetoothDevice | null = null, found: string | undefined; const more = otherCubes();
  bt.requestDevice = async (o?: RequestDeviceOptions) => {
    chosen ??= await original.call(bt, { ...o, filters: [...((o as { filters?: BluetoothLEScanFilter[] })?.filters ?? []), ...more.filters], optionalServices: [...(o?.optionalServices ?? []), DEVICE_INFO_SERVICE, ...more.services], optionalManufacturerData: [...(o?.optionalManufacturerData ?? []), ...more.makers], ...(more.exclude.length ? { exclusionFilters: more.exclude } : {}) } as RequestDeviceOptions);
    if (!isOtherCube(chosen.name) && attempt === 0) found = (await unnamedQiyi(chosen)) ?? undefined;
    if (found != null || isOtherCube(chosen.name)) { other = chosen; throw new Error('outra marca'); } return chosen; // o erro só tira a biblioteca da GAN do caminho
  };
  let systemId: Uint8Array | null = null, detail = '', candidates: string[] | null = null, attempt = 0, fromSystemId = false;
  const candidate = async (device: BluetoothDevice) => {
    if (!candidates) { ({ id: systemId, detail } = await readSystemId(device)); candidates = systemId ? macCandidates(systemId) : []; }
    fromSystemId = attempt < candidates.length; return candidates[attempt] ?? null;
  };
  // Na 1ª tentativa vem o MAC dos anúncios (lido como no csTimer) ou o já salvo deste cubo; a biblioteca ainda tenta o dela
  // antes da chamada final (fallback). Nas seguintes, já vai o próximo candidato do System ID.
  const provider = async (device: BluetoothDevice, fallback?: boolean) => (fallback || attempt > 0 ? candidate(device) : advertisedMac(device));
  try {
    for (; ; attempt++) {
      fromSystemId = false;
      let conn: GanCubeConnection;
      try { conn = await connectGanCube(provider); } catch (e) {
        if (!other) throw cubeConnectError(e, systemId, detail, undefined, (chosen as BluetoothDevice | null)?.name);
        const link = await connectOther(other, onEvent, advertisedMac, verifyMs, found); if (!link) throw macError('o cubo não respondeu'); return link;
      }
      if (!fromSystemId || await confirms(conn, verifyMs)) return wire(conn, onEvent);
      await conn.disconnect().catch(() => {});
      if (attempt + 1 >= candidates!.length) throw macError(`System ID ${hexBytes(systemId!)} não levou a uma chave válida`);
      await sleep(300);
    }
  } finally { if (own) bt.requestDevice = original; else delete (bt as Partial<typeof bt>).requestDevice; }
}
const MAC_KEY = 'cubing.ganMac';
const savedMacs = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(MAC_KEY) ?? '{}'); } catch { return {}; } };
/**
 * Porte do `waitForAdvs` do csTimer. A diferença para a biblioteca: ignora anúncios sem dados do fabricante e segue
 * escutando. No Windows o primeiro anúncio costuma vir vazio, e a biblioteca desiste nele. O MAC achado fica salvo por
 * nome do cubo (como o `giiMacMap` do csTimer, sem o pedido manual).
 */
async function advertisedMac(device: BluetoothDevice, ms = 10000): Promise<string | null> {
  const mac = await new Promise<string | null>((resolve) => {
    const platform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform;
    if (typeof device.watchAdvertisements !== 'function' || platform === 'Linux' || platform === 'Chrome OS') return resolve(null);
    const ac = new AbortController();
    const end = (m: string | null) => { device.removeEventListener('advertisementreceived', on); ac.abort(); clearTimeout(t); resolve(m); };
    const on = (ev: Event) => {
      for (const [, dv] of (ev as BluetoothAdvertisingEvent).manufacturerData ?? []) {
        if (dv.byteLength < 6) continue;
        const b = Array.from({ length: 6 }, (_, i) => dv.getUint8(dv.byteLength - 1 - i));
        return end(b.map((x) => x.toString(16).padStart(2, '0')).join(':').toUpperCase());
      }
    };
    const t = setTimeout(() => end(null), ms);
    device.addEventListener('advertisementreceived', on);
    device.watchAdvertisements({ signal: ac.signal }).catch(() => end(null));
  });
  const name = device.name ?? device.id, map = savedMacs();
  if (mac) { if (map[name] !== mac) { map[name] = mac; try { localStorage.setItem(MAC_KEY, JSON.stringify(map)); } catch { /* cota */ } } return mac; }
  return map[name] ?? null;
}
/** A chave só está certa se o cubo entende o pedido de estado e responde com um cubo possível. */
function confirms(conn: GanCubeConnection, ms: number): Promise<boolean> {
  return new Promise((resolve) => {
    let sub: Subscription | undefined, finished = false;
    const done = (ok: boolean) => { if (finished) return; finished = true; clearTimeout(t); sub?.unsubscribe(); resolve(ok); };
    const t = setTimeout(() => done(false), ms);
    sub = conn.events$.subscribe((e: any) => { if (e.type === 'FACELETS' && isGenuineFacelets(e)) done(true); });
    conn.sendCubeCommand({ type: 'REQUEST_FACELETS' }).catch(() => done(false));
  });
}
async function wire(conn: GanCubeConnection, onEvent: (e: CubeEvent) => void): Promise<CubeLink> {
  const sub: Subscription = conn.events$.subscribe((e: any) => {
    if (e.type === 'FACELETS') onEvent({ type: 'facelets', facelets: e.facelets, serial: e.serial, at: e.timestamp });
    else if (e.type === 'MOVE') onEvent({ type: 'move', move: e.move, serial: e.serial, localTs: e.localTimestamp, cubeTs: e.cubeTimestamp, at: e.timestamp });
    else if (e.type === 'HARDWARE') onEvent({ type: 'hardware', name: e.hardwareName, device: conn.deviceName });
    else if (e.type === 'BATTERY') onEvent({ type: 'battery', level: e.batteryLevel });
    else if (e.type === 'GYRO' && e.quaternion) onEvent({ type: 'gyro', q: e.quaternion, at: e.timestamp });
    else if (e.type === 'DISCONNECT') onEvent({ type: 'disconnect' });
  });
  await conn.sendCubeCommand({ type: 'REQUEST_HARDWARE' });
  await conn.sendCubeCommand({ type: 'REQUEST_BATTERY' });
  await conn.sendCubeCommand({ type: 'REQUEST_FACELETS' });
  return { disconnect: () => { sub.unsubscribe(); conn.disconnect(); }, sync: () => conn.sendCubeCommand({ type: 'REQUEST_FACELETS' }), reset: () => conn.sendCubeCommand({ type: 'REQUEST_RESET' }) };
}
/** O navegador lê os anúncios Bluetooth (watchAdvertisements), o que no Chrome/Edge depende da flag experimental. */
export const advertisementsEnabled = () => { const D = (globalThis as { BluetoothDevice?: { prototype: object } }).BluetoothDevice; return !!D && 'watchAdvertisements' in D.prototype; };
/** Endereço da flag no navegador em uso. Sites não podem abrir esse endereço por link: a pessoa copia e cola. */
export function flagsUrl(userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '', flag = 'enable-experimental-web-platform-features', brave = isBrave()): string {
  const scheme = brave ? 'brave' : /\bEdgA?\//.test(userAgent) ? 'edge' : /\bOPR\//.test(userAgent) ? 'opera' : 'chrome';
  return `${scheme}://flags/#${flag}`;
}
/** Falta o MAC do cubo. `needsFlag`: o navegador está sem a flag, e ativá-la resolve. */
export class CubeMacError extends Error { constructor(message: string, readonly needsFlag: boolean) { super(message); this.name = 'CubeMacError'; } }
function macError(detail: string, flag = advertisementsEnabled()): CubeMacError {
  if (detail) console.info('[AgonTimer] MAC do cubo:', detail);
  return flag
    ? new CubeMacError(tl`Não foi possível ler o endereço do cubo. Gire uma face para acordar o cubo, deixe-o perto do aparelho e tente de novo.`, false)
    : new CubeMacError(tl`Para conectar o Smart Cube, ative um recurso do navegador (só uma vez).`, true);
}
/** Troca a mensagem em inglês da biblioteca, quando nenhum caminho deu o MAC, por uma explicação. Os demais erros passam como vieram. */
export function cubeConnectError(e: unknown, systemId: Uint8Array | null = null, detail = '', flag = advertisementsEnabled(), name = ''): Error {
  const msg = e instanceof Error ? e.message : String(e);
  if (/Unable to determine cube MAC address/i.test(msg)) return macError(systemId ? `System ID ${hexBytes(systemId)} em formato desconhecido` : detail, flag);
  if (/Can't find target BLE services/i.test(msg)) return new Error(tl`Este aparelho não é um Smart Cube compatível. Nome informado: ${name || '?'}`);
  return bluetoothError(e);
}
