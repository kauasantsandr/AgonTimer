import { ModeOfOperation } from 'aes-js';
import type { CubeEvent } from '../gan/normalize';
import type { CubeLink } from '../gan/cube';
import { SOLVED, applyMove } from '../../cube/facelets';
import { crc16modbus } from '../qiyi/protocol';
import { Mirror, answer, channel, macBytes } from './mirror';
/**
 * Smart Cube da QiYi ("QY-QYSC…") e o Tornado V4 da X-Man. Os fatos do protocolo vêm da leitura do csTimer; o código é próprio.
 * Mensagem: 0xfe, tamanho (sem o preenchimento), comando, dados e CRC-16/MODBUS (byte baixo primeiro), completada com zeros até múltiplo de 16 e cifrada em AES-128 ECB com chave fixa.
 */
export const QIYI_CUBE_SERVICE = '0000fff0-0000-1000-8000-00805f9b34fb', CHAR = '0000fff6-0000-1000-8000-00805f9b34fb';
export const isQiyiCube = (name: string) => /^(QY-QYSC|XMD-TornadoV4-i)/i.test(name);
/** O nome termina com os 2 últimos bytes do endereço; os outros são fixos. */
export function qiyiMac(name: string): string | null { const m = /^(?:QY-QYSC|XMD-TornadoV4-i)-.-([0-9A-F]{2})([0-9A-F]{2})$/i.exec(name); return m ? `CC:A3:00:00:${m[1]}:${m[2]}`.toUpperCase() : null; }
export function seal(key: number[], data: number[]): Uint8Array { const m = [0xfe, data.length + 4, ...data], c = crc16modbus(m); m.push(c & 255, c >> 8); while (m.length % 16) m.push(0); return new ModeOfOperation.ecb(key).encrypt(m); }
/** Mensagem decifrada e sem o preenchimento, ou null se chegou corrompida. */
export function unseal(key: number[], b: number[]): number[] | null { if (!b.length || b.length % 16) return null; const d = Array.from(new ModeOfOperation.ecb(key).decrypt(b)), m = d.slice(0, d[1]); return m[0] === 0xfe && m.length > 6 && crc16modbus(m.slice(0, -2)) === (m.at(-2)! | (m.at(-1)! << 8)) ? m : null; }
const i32 = (m: number[], i: number) => (m[i] << 24) | (m[i + 1] << 16) | (m[i + 2] << 8) | m[i + 3];
export const stateOf = (b: number[]) => Array.from({ length: 54 }, (_, i) => 'LRDUFB'[(b[i >> 1] >> ((i % 2) * 4)) & 15] ?? '?').join('');
/** 1 a 12: a face, e ímpar é anti-horário. */ const moveOf = (n: number) => (n >= 1 && n <= 12 ? 'LRDUFB'[(n - 1) >> 1] + (n & 1 ? "'" : '') : null);
/** O relógio do cubo anda 1,6 por ms. */ const ms = (ts: number) => Math.trunc(ts / 1.6);
export async function connectQiyiCube(device: BluetoothDevice, mac: string, key: number[], onEvent: (e: CubeEvent) => void, wait = 3000): Promise<CubeLink | null> {
  const cube = new Mirror(onEvent), hello = answer(wait); let last = 0, ready = false, battery = -1;
  const ch = await channel(device, QIYI_CUBE_SERVICE, [CHAR], CHAR, (b) => {
    const m = unseal(key, b); if (!m || (m[2] !== 2 && m[2] !== 3) || m.length < 36) return;
    void ch.write(seal(key, m.slice(2, 7))).catch(() => {}); // sem a confirmação, o cubo repete o aviso
    const ts = i32(m, 3);
    // Falha conhecida do cubo: resolvido com giros rápidos de camadas do meio, ele manda um estado errado, mas liga o byte 91, que só vale 1 no cubo resolvido.
    const f = m[2] === 3 && m.length >= 94 && m[91] === 1 ? SOLVED : stateOf(m.slice(7, 34));
    if (m[2] === 2) { if (!cube.state(f, cube.serial)) return; last = ts; ready = true; hello.got(); }
    else {
      if (!ready || ts < last || (ts === last && (!cube.raw || f === cube.raw))) return; // repetido
      // Mesmo horário e outro estado: um segundo giro no mesmo instante, ou só a correção do estado (aí o giro já foi contado).
      const mv0 = moveOf(m[34]), again = ts === last && !(mv0 && applyMove(cube.raw!, mv0) === f), todo: [string | null, number][] = again ? [] : [[mv0, ts]];
      for (let k = 1; k < 10; k++) { const at = 91 - 5 * k, t = i32(m, at); if (at + 4 >= m.length || t <= last) break; todo.push([moveOf(m[at + 4]), t]); } // os últimos giros vêm junto: repõem os que se perderam
      last = ts; const now = performance.now();
      for (const [mv, t] of todo.reverse()) if (mv) cube.move(mv, cube.serial + 1, ms(t), t === ts ? now : null);
      if (cube.raw !== f) { cube.lost(); cube.state(f, cube.serial); }
    }
    if (m[35] !== battery) { battery = m[35]; onEvent({ type: 'battery', level: battery }); }
  }, () => { cube.stop(); onEvent({ type: 'disconnect' }); });
  try { await ch.write(seal(key, [0x00, 0x6b, 0x01, 0x00, 0x00, 0x22, 0x06, 0x00, 0x02, 0x08, 0x00, ...macBytes(mac).reverse()])); } catch (e) { ch.close(); throw e; }
  if (!(await hello.wait)) { ch.close(); return null; }
  onEvent({ type: 'hardware', device: device.name });
  return { disconnect: () => { cube.stop(); ch.close(); }, sync: async () => cube.settle(), reset: async () => cube.reset() }; // cada aviso já traz o estado inteiro: não há o que pedir, só esperar o último
}
