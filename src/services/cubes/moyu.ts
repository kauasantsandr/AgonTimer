import { ModeOfOperation } from 'aes-js';
import type { CubeEvent } from '../gan/normalize';
import type { CubeLink } from '../gan/cube';
import { SOLVED } from '../../cube/facelets';
import { Mirror, answer, channel, macBytes } from './mirror';
/**
 * Smart Cubes da MoYu. Os que se anunciam como "MG…" e "AiCube…" falam o protocolo da GAN e vão pela biblioteca; aqui ficam os outros dois:
 * "WCU_MY3…" (cifrado, com o endereço do cubo na chave) e "MHC…" (aberto, que só avisa os giros). Os fatos vêm da leitura do csTimer; o código é próprio.
 */
const W = '0783b03e-7735-b5a0-1760-a305d2795cb', M = (n: number) => `0000100${n}-0000-1000-8000-00805f9b34fb`;
export const MOYU_SERVICE = W + '0', MHC_SERVICE = M(0);
export const isMoyu = (name: string) => /^WCU_MY3/i.test(name), isMhc = (name: string) => /^MHC/i.test(name);
export function moyuMac(name: string): string | null { const m = /^WCU_MY32_([0-9A-F]{2})([0-9A-F]{2})$/i.exec(name); return m ? `CF:30:16:00:${m[1]}:${m[2]}`.toUpperCase() : null; }
export type Secret = { key: number[]; iv: number[] };
/** Mesmo esquema da GAN Gen2: o primeiro e o último bloco de 16 bytes, sobrepostos, em AES-128 CBC. */
export function codec({ key, iv }: Secret, mac: string) {
  const salt = macBytes(mac).reverse(), mix = (x: number[]) => x.map((v, i) => (i < 6 ? (v + salt[i]) % 255 : v)), k = mix(key), v = mix(iv);
  const run = (b: number[], dir: 'encrypt' | 'decrypt') => { const r = Uint8Array.from(b), at = (o: number) => r.set(new ModeOfOperation.cbc(k, v)[dir](r.subarray(o, o + 16)), o), o = r.length - 16; if (dir === 'encrypt') { at(0); if (o) at(o); } else { if (o) at(o); at(0); } return Array.from(r); };
  return { encode: (b: number[]) => run(b, 'encrypt'), decode: (b: number[]) => run(b, 'decrypt') };
}
const FACES = 'FBUDLR';
/** `n` bits a partir do bit `at`. */ const bits = (b: number[], at: number, n: number) => { let x = 0; for (let i = at; i < at + n; i++) x = x * 2 + ((b[i >> 3] >> (7 - (i & 7))) & 1); return x; };
/** 6 faces na ordem FBUDLR, com 8 adesivos de 3 bits cada: o centro não vem. */
export const moyuState = (b: number[]) => [...'URFDLB'].map((c) => { const f = FACES.indexOf(c), s = Array.from({ length: 8 }, (_, j) => FACES[bits(b, 8 + f * 24 + j * 3, 3)] ?? '?'); return s.slice(0, 4).join('') + c + s.slice(4).join(''); }).join('');
export async function connectMoyu(device: BluetoothDevice, mac: string, secret: Secret, onEvent: (e: CubeEvent) => void, wait = 3000): Promise<CubeLink | null> {
  const cube = new Mirror(onEvent), first = answer(wait), c = codec(secret, mac); let count = -1, clock = 0, drift = 0;
  const ask = (op: number) => ch.write(c.encode([op, ...Array(19).fill(0)]));
  const ch = await channel(device, MOYU_SERVICE, [W + '1'], W + '2', (raw) => {
    if (raw.length < 16) return; const b = c.decode(raw), now = performance.now();
    if (b[0] === 163 && b.length >= 20) { if (cube.state(moyuState(b), b[19])) { count = b[19]; first.got(); } }
    else if (b[0] === 164) { if (count >= 0 && b[1] <= 100) onEvent({ type: 'battery', level: b[1] }); }
    else if (b[0] === 165 && count >= 0 && b.length >= 16) {
      const n = b[11], d = (n - count) & 255; if (!d || d >= 128) return; const k = Math.min(d, 5), list = Array.from({ length: k }, (_, i) => ({ m: bits(b, 96 + i * 5, 5), gap: bits(b, 8 + i * 16, 16) }));
      if (list.some((x) => x.m >= 12)) return; count = n; if (d > 5) cube.lost();
      // Cada giro traz o intervalo desde o anterior; depois de uma pausa longa, o relógio é acertado pelo do navegador.
      const end = clock + drift + list.reduce((a, x) => a + x.gap, 0); if (!clock || Math.abs(now - end) > 2000) clock += now - end;
      for (let i = k - 1; i >= 0; i--) { clock += list[i].gap; cube.move(FACES[list[i].m >> 1] + (list[i].m & 1 ? "'" : ''), n - i, clock, i ? null : now); }
      drift = now - clock;
    }
  }, () => onEvent({ type: 'disconnect' }));
  try { await ask(161); await ask(163); await ask(164); } catch (e) { ch.close(); throw e; }
  if (!(await first.wait)) { ch.close(); return null; }
  onEvent({ type: 'hardware', device: device.name });
  return { disconnect: ch.close, sync: async () => { await ask(163); }, reset: async () => cube.reset() };
}
/** O MHC não informa o estado: o app parte do cubo resolvido e acompanha os giros. Se não estava resolvido, use "Marcar como resolvido" com ele pronto. */
export async function connectMhc(device: BluetoothDevice, onEvent: (e: CubeEvent) => void): Promise<CubeLink> {
  const cube = new Mirror(onEvent), turn = Array(6).fill(0) as number[];
  const ch = await channel(device, MHC_SERVICE, [M(3)], null, (b) => {
    const n = b[0]; if (b.length < 1 + n * 6) return; const now = performance.now();
    for (let i = 0; i < n; i++) {
      const o = 1 + i * 6, ts = ((b[o + 1] * 256 + b[o]) * 65536 + b[o + 3] * 256 + b[o + 2]) / 65.536, f = b[o + 4]; if (f > 5) continue;
      // a face gira em passos de 36 unidades, 9 por quarto de volta, com sinal; o giro vale quando ela passa do meio do caminho
      const from = turn[f], to = from + Math.round(((b[o + 5] << 24) >> 24) / 36); turn[f] = (to + 9) % 9;
      const p = from >= 5 && to <= 4 ? "'" : from <= 4 && to >= 5 ? '' : null; if (p != null) cube.move('DLBRFU'[f] + p, cube.serial + 1, ts, i === n - 1 ? now : null);
    }
  }, () => { cube.stop(); onEvent({ type: 'disconnect' }); });
  cube.state(SOLVED, 0); onEvent({ type: 'hardware', device: device.name });
  return { disconnect: () => { cube.stop(); ch.close(); }, sync: async () => cube.settle(), reset: async () => cube.reset() };
}
