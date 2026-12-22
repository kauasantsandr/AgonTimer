import { ModeOfOperation } from 'aes-js';
/**
 * Protocolo Bluetooth do QiYi Smart Timer (nomes "QY-Timer…" e "QY-Adapter…"). Os fatos vêm da leitura do suporte existente no csTimer; o código é próprio.
 * Mensagem: nº de envio (4 bytes), nº confirmado (4), comando (2), tamanho (2), dados e CRC-16/MODBUS (2), tudo com o byte mais alto primeiro.
 * Ela é completada com 0x01 até múltiplo de 16, cifrada em AES-128 ECB com chave fixa e enviada em blocos: o 1º leva 0, tamanho+2, 0x40, 0; os outros, só o índice.
 */
export const QIYI_SERVICE = '0000fd50-0000-1000-8000-00805f9b34fb', QIYI_WRITE = '00000001-0000-1001-8001-00805f9b07d0', QIYI_READ = '00000002-0000-1001-8001-00805f9b07d0', QIYI_COMPANY = 0x0504;
export const isQiyi = (name: string | undefined | null) => /^QY-(Timer|Adapter)/i.test(name?.trim() ?? '');
const aes = () => new ModeOfOperation.ecb(Array(16).fill(0x77)), u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255], u16 = (n: number) => [(n >> 8) & 255, n & 255];
const r32 = (b: ArrayLike<number>, i: number) => ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
export function crc16modbus(b: ArrayLike<number>): number { let c = 0xffff; for (let i = 0; i < b.length; i++) { c ^= b[i]; for (let k = 0; k < 8; k++) c = c & 1 ? (c >> 1) ^ 0xa001 : c >> 1; } return c; }
export interface QiyiMessage { sn: number; ack: number; cmd: number; data: number[] }
export function encode({ sn, ack, cmd, data }: QiyiMessage): Uint8Array[] {
  const m = [...u32(sn), ...u32(ack), ...u16(cmd), ...u16(data.length), ...data]; m.push(...u16(crc16modbus(m))); const size = m.length; while (m.length % 16) m.push(1);
  const c = aes().encrypt(Uint8Array.from(m)), out: Uint8Array[] = [];
  for (let i = 0; i < c.length; i += 16) out.push(Uint8Array.from([...(i ? [i >> 4] : [0, size + 2, 0x40, 0]), ...c.subarray(i, i + 16)]));
  return out;
}
/** Junta os blocos recebidos. Devolve a mensagem completa, 'invalid' se ela chegou corrompida, ou null enquanto falta algo. */
export class QiyiReader {
  private next = 0; private size = 0; private buf: number[] = [];
  push(b: Uint8Array): QiyiMessage | 'invalid' | null {
    if (b[0] === 0) { this.buf = []; this.next = 0; this.size = b[1] - 2; } // um 1º bloco sempre recomeça
    if (b[0] !== this.next) { this.reset(); return 'invalid'; }
    const c = b.subarray(b[0] === 0 ? 4 : 1); if (!c.length || c.length % 16) { this.reset(); return 'invalid'; }
    this.buf.push(...aes().decrypt(c)); this.next++; if (this.buf.length < this.size) return null;
    const m = this.buf.slice(0, this.size); this.reset(); const len = (m[10] << 8) | m[11];
    if (m.length < 14 || m.length < len + 14 || crc16modbus(m.slice(0, len + 12)) !== ((m[len + 12] << 8) | m[len + 13])) return 'invalid';
    return { sn: r32(m, 0), ack: r32(m, 4), cmd: (m[8] << 8) | m[9], data: m.slice(12, len + 12) };
  }
  private reset() { this.next = 0; this.size = 0; this.buf = []; }
}
/** Endereço do aparelho, que o cumprimento precisa levar. O nome termina com os 2 últimos bytes; os outros são fixos por modelo. */
export function macFromName(name: string): string | null { const m = /^QY-(Timer|Adapter).*-([0-9A-F]{2})([0-9A-F]{2})$/i.exec(name.trim()); return m ? `CC:${m[1].toLowerCase() === 'adapter' ? 'A8' : 'A1'}:00:00:${m[2]}:${m[3]}`.toUpperCase() : null; }
export const hello = (name: string, mac: string): QiyiMessage => ({ sn: 1, ack: 0, cmd: 1, data: [...(/^QY-Timer-V2-/i.test(name) ? [0, 0, 0, 0, 0, 36, 5, 0, 4, 77, 20] : [0, 0, 0, 0, 0, 33, 8, 0, 1, 5, 90]), ...mac.split(':').reverse().map((x) => parseInt(x, 16))] });
export type QiyiReport = { type: 'time'; ms: number } | { type: 'state'; state: 'idle' | 'inspection' | 'get_set' | 'running' | 'finished' | 'stopped' | 'disconnect'; ms: number };
const STATES = ['idle', 'inspection', 'get_set', 'running', 'finished', 'stopped', 'disconnect'] as const;
/** Aviso do timer (comando 0x1003): o tempo gravado, ou a mudança de estado. */
export function report(m: QiyiMessage): QiyiReport | null {
  const d = m.data; if (m.cmd !== 0x1003) return null;
  if (d[0] === 1 && d[1] === 1 && d.length >= 12) return { type: 'time', ms: r32(d, 8) };
  if (d[0] === 4 && d[1] === 4 && STATES[d[4]]) return { type: 'state', state: STATES[d[4]], ms: d.length >= 9 ? r32(d, 5) : 0 };
  return null;
}
