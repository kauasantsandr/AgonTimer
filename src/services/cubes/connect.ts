import { tl } from '../../lib/i18n';
import type { CubeEvent } from '../gan/normalize';
import type { CubeLink } from '../gan/cube';
import { QIYI_COMPANY } from '../qiyi/protocol';
import { KEYS } from './keys';
import { QIYI_CUBE_SERVICE, connectQiyiCube, isQiyiCube, qiyiMac } from './qiyi';
import { MHC_SERVICE, MOYU_SERVICE, connectMhc, connectMoyu, isMhc, isMoyu, moyuMac } from './moyu';
/** Até o Chrome 129, pedir o fabricante 0 derrubava a conexão (crbug 356891475). Os cubos da MoYu sem conta vinculada usam o 0. */
const zeroOk = () => { const b = (navigator as { userAgentData?: { brands?: { brand: string; version: string }[] } }).userAgentData?.brands; return !b?.some((x) => /^(Google Chrome|Chromium)$/.test(x.brand) && parseInt(x.version) < 130); };
/** No Windows, o cubo pode aparecer sem nome: ali a QiYi também é procurada pelo código de fabricante. Só ali, porque navegador sem esse filtro recusa a busca inteira. */
const onWindows = () => (navigator as { userAgentData?: { platform?: string } }).userAgentData?.platform === 'Windows';
const GAP = '00001800-0000-1000-8000-00805f9b34fb', GAP_NAME = '00002a00-0000-1000-8000-00805f9b34fb';
/** Os cubos de outras marcas, para o mesmo seletor dos GAN. */
export function otherCubes() {
  const names = [...(KEYS.qiyi ? ['QY-QYSC', 'XMD-TornadoV4-i'] : []), ...(KEYS.moyu ? ['WCU_MY3'] : []), 'MHC'];
  const makers = [...(KEYS.qiyi ? [QIYI_COMPANY] : []), ...(KEYS.moyu ? Array.from({ length: 256 }, (_, i) => i << 8).filter((x) => x || zeroOk()) : [])];
  const unnamed = KEYS.qiyi && onWindows() ? [{ manufacturerData: [{ companyIdentifier: QIYI_COMPANY }] }] : [];
  return { filters: [...names.map((namePrefix) => ({ namePrefix })), ...unnamed] as BluetoothLEScanFilter[], exclude: unnamed.length ? [{ namePrefix: 'QY-Timer' }, { namePrefix: 'QY-Adapter' }] : [], services: [GAP, QIYI_CUBE_SERVICE, MOYU_SERVICE, MHC_SERVICE], makers };
}
export const isOtherCube = (name: string | undefined) => { const n = name?.trim() ?? ''; return isQiyiCube(n) || isMoyu(n) || isMhc(n); };
/**
 * Aparelho escolhido sem um nome conhecido: é da QiYi se tiver o serviço dela. Devolve o nome que o próprio cubo informar ('' se nenhum), ou null se não for da QiYi.
 * Desconecta no fim: conectado, o cubo para de se anunciar, e o endereço pode ter de vir dos anúncios.
 */
export async function unnamedQiyi(device: BluetoothDevice): Promise<string | null> {
  if (!KEYS.qiyi || !device.gatt || /^(GAN|MG|AiCube)/i.test(device.name?.trim() ?? '')) return null;
  try {
    const server = await device.gatt.connect();
    try {
      await server.getPrimaryService(QIYI_CUBE_SERVICE);
      try { const v = await (await (await server.getPrimaryService(GAP)).getCharacteristic(GAP_NAME)).readValue(); return new TextDecoder().decode(v).replace(/\0/g, '').trim(); } catch { return ''; }
    } finally { server.disconnect(); }
  } catch { return null; }
}
/** Primeiro o endereço que o nome do cubo já diz; se ele não responder, o dos anúncios. null: nenhum serviu. */
export async function connectOther(device: BluetoothDevice, onEvent: (e: CubeEvent) => void, advertised: (d: BluetoothDevice) => Promise<string | null>, wait?: number, /** nome lido de um cubo QiYi que apareceu sem nome */ found?: string): Promise<CubeLink | null> {
  const name = found ?? device.name?.trim() ?? ''; if (isMhc(name)) return connectMhc(device, onEvent);
  const qiyi = found != null || isQiyiCube(name), open = (mac: string) => (qiyi ? connectQiyiCube(device, mac, KEYS.qiyi!, onEvent, wait) : connectMoyu(device, mac, KEYS.moyu!, onEvent, wait));
  if (qiyi ? !KEYS.qiyi : !KEYS.moyu) throw new Error(tl`Este cubo ainda não é compatível.`);
  const known = qiyi ? qiyiMac(name) : moyuMac(name), link = known && (await open(known)); if (link) return link;
  const heard = await advertised(device); return heard && heard !== known ? open(heard) : null;
}
