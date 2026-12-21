import { validFacelets } from '../../cube/judge';
/**
 * O MAC do cubo, que salga a chave de criptografia, sem recurso experimental do navegador.
 * O serviço padrão Device Information (0x180A) tem a característica System ID (0x2A23), legível pela API estável
 * (fora da lista de bloqueio do Web Bluetooth). Muitas pilhas BLE a montam a partir do endereço do aparelho, e o
 * cubing.js já a usa como sal nos GAN Gen1. Se os GAN Gen2/3/4 fazem o mesmo, só o hardware diz: por isso cada
 * candidato é conferido com um estado de cubo válido antes de ser aceito (ver connectCube).
 */
export const DEVICE_INFO_SERVICE = '0000180a-0000-1000-8000-00805f9b34fb';
const SYSTEM_ID = '00002a23-0000-1000-8000-00805f9b34fb';
const hex = (b: number) => b.toString(16).toUpperCase().padStart(2, '0');
const mac = (bytes: number[]) => bytes.map(hex).join(':');
export const hexBytes = (id: Uint8Array) => [...id].map(hex).join(' ');

/**
 * Leituras possíveis do System ID como MAC, da mais comum para a menos comum. Não inventa bytes: todos vêm do aparelho.
 * - 8 bytes (formato do padrão): 3 bytes do endereço, 2 de preenchimento, 3 do endereço; em little-endian (o usual) ou não.
 * - 6 bytes: o próprio endereço, invertido (little-endian) ou não.
 */
export function macCandidates(id: Uint8Array): string[] {
  const b = [...id]; let out: string[] = [];
  if (b.length === 8) out = [mac([b[7], b[6], b[5], b[2], b[1], b[0]]), mac([b[0], b[1], b[2], b[5], b[6], b[7]])];
  else if (b.length === 6) out = [mac([...b].reverse()), mac(b)];
  return [...new Set(out)].filter((m) => m !== '00:00:00:00:00:00' && m !== 'FF:FF:FF:FF:FF:FF');
}

const SERVICE_NAMES: Record<string, string> = { '0000180a': 'Device Information', '6e400001': 'GAN Gen2', '8653000a': 'GAN Gen3', '00000010': 'GAN Gen4' };
/** Resultado da leitura do System ID, com o motivo da falha para o diagnóstico no aparelho. */
export interface SystemIdRead { id: Uint8Array | null; detail: string }
const once = async (device: BluetoothDevice): Promise<SystemIdRead> => {
  let step = 'conectar';
  try {
    const server = await device.gatt!.connect();
    step = 'listar serviços';
    const seen = (await server.getPrimaryServices().catch(() => [] as BluetoothRemoteGATTService[])).map((s) => SERVICE_NAMES[s.uuid.slice(0, 8)] ?? s.uuid.slice(0, 8));
    const services = `serviços: ${seen.join(', ') || 'nenhum'}`;
    if (!seen.includes('Device Information')) return { id: null, detail: `o cubo não tem o serviço Device Information (${services})` };
    step = 'abrir o System ID';
    const ch = await (await server.getPrimaryService(DEVICE_INFO_SERVICE)).getCharacteristic(SYSTEM_ID).catch(() => null);
    if (!ch) return { id: null, detail: `o serviço Device Information não tem o System ID (${services})` };
    step = 'ler o System ID';
    const v = await ch.readValue();
    return { id: new Uint8Array(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength)), detail: services };
  } catch (e) { return { id: null, detail: `falha ao ${step}: ${e instanceof Error ? `${e.name}: ${e.message}` : String(e)}` }; }
};
/** Lê o System ID; uma falha de comunicação (não a ausência do dado) ganha uma segunda tentativa. */
export async function readSystemId(device: BluetoothDevice): Promise<SystemIdRead> {
  const r = await once(device);
  if (r.id || !r.detail.startsWith('falha')) return r;
  await new Promise((ok) => setTimeout(ok, 500));
  return once(device);
}

const isPerm = (a: unknown, n: number) => Array.isArray(a) && a.length === n && new Set(a).size === n && a.every((x) => Number.isInteger(x) && x >= 0 && x < n);
const parity = (p: number[]) => { let s = 0; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) s ^= 1; return s; };
/**
 * Um FACELETS só prova que a chave está certa se descreve um cubo possível. Com a chave errada, o cubo nem entende o
 * pedido, e um pacote decifrado errado quase nunca forma permutações válidas com a mesma paridade.
 */
export function isGenuineFacelets(e: { facelets?: unknown; state?: { CP?: unknown; CO?: unknown; EP?: unknown; EO?: unknown } }): boolean {
  if (typeof e.facelets !== 'string' || !validFacelets(e.facelets)) return false;
  const s = e.state; if (!s) return true;
  const { CP, CO, EP, EO } = s as { CP: number[]; CO: number[]; EP: number[]; EO: number[] };
  return isPerm(CP, 8) && isPerm(EP, 12) && Array.isArray(CO) && CO.every((x) => x >= 0 && x <= 2) && Array.isArray(EO) && EO.every((x) => x === 0 || x === 1) && parity(CP) === parity(EP);
}
