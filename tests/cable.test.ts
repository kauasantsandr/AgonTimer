import { describe, expect, it } from 'vitest';
import { CableDecoder, parsePacket } from '../src/services/cable/decoder';
import { CABLE_INITIAL, loseCable, reduceCable } from '../src/services/cable/cableState';
const bytes = (status: string, digits: string) => [status.charCodeAt(0), ...[...digits].map((d) => d.charCodeAt(0)), 64 + [...digits].reduce((a, d) => a + +d, 0), 10, 13];
/** Sinal como sai do cabo: repouso, bit de início, 8 bits (o menos significativo primeiro) e bit de fim. */
function wave(packets: number[][], o: { rate?: number; amp?: number; invert?: boolean; noise?: number; offset?: number; hp?: number; drift?: number } = {}) {
  const rate = o.rate ?? 48000, spb = (rate / 1200) * (o.drift ?? 1), levels: number[] = []; let pos = 0;
  const put = (mark: boolean, bits: number) => { pos += bits * spb; while (levels.length < pos) levels.push(mark !== !!o.invert ? -1 : 1); };
  put(true, 60); for (const p of packets) { for (const b of p) { put(false, 1); for (let i = 0; i < 8; i++) put(!!((b >> i) & 1), 1); put(true, 1); } put(true, 40); }
  let seed = 7, y = 0, px = levels[0]; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1, a = o.hp ? 1 / (1 + (2 * Math.PI * o.hp) / rate) : 1;
  return Float32Array.from(levels, (x) => { y = o.hp ? a * (y + x - px) : x; px = x; return y * (o.amp ?? 0.5) + rnd() * (o.noise ?? 0) + (o.offset ?? 0); });
}
const read = (w: Float32Array, rate = 48000, block = 1024) => { const d = new CableDecoder(rate), out = []; for (let i = 0; i < w.length; i += block) out.push(...d.feed(w.subarray(i, i + block))); return out; };
describe('sinal do timer com cabo', () => {
  const P = [bytes('I', '000000'), bytes('A', '000000'), bytes(' ', '001234'), bytes('S', '109876')], want = [{ status: 'I', ms: 0 }, { status: 'A', ms: 0 }, { status: ' ', ms: 1234 }, { status: 'S', ms: 69876 }];
  it('pacotes de 6 dígitos (milésimos) e de 5 (centésimos)', () => { expect(parsePacket(bytes('S', '109876'))).toEqual({ status: 'S', ms: 69876 }); expect(parsePacket(bytes('S', '10987'))).toEqual({ status: 'S', ms: 69870 }); });
  it('soma, letra, dígito ou fim errado: nada', () => { for (const i of [0, 3, 7, 8, 9]) { const b = bytes('S', '109876'); b[i] ^= 4; expect(parsePacket(b)).toBeNull(); } });
  for (const [name, o] of Object.entries({ limpo: {}, invertido: { invert: true }, '44,1 kHz': { rate: 44100 }, fraco: { amp: 0.03, noise: 0.002 }, 'com ruído': { noise: 0.08 }, 'placa com deslocamento': { offset: 0.3 }, 'entrada que corta graves': { hp: 15 }, 'relógio 2% mais lento': { drift: 1.02 }, 'relógio 2% mais rápido': { drift: 0.98 }, saturado: { amp: 1 } }))
    it(`áudio ${name}`, () => expect(read(wave([...P, ...P], o), (o as { rate?: number }).rate).slice(-4)).toEqual(want));
  it('não depende de onde os blocos cortam', () => { for (const b of [1, 37, 128, 999]) expect(read(wave(P), 48000, b)).toEqual(want); });
  it('voz e chiado não viram pacote', () => { let s = 5; const w = Float32Array.from({ length: 480000 }, (_, i) => Math.sin(i / 20) * 0.3 * Math.sin(i / 3000) + (((s = (s * 16807) % 2147483647) / 2147483647) - 0.5) * 0.4); expect(read(w)).toEqual([]); });
});
/** Sinal da MoYu: bit igual ao repouso = pulso de 1 unidade; diferente = 2 unidades. */
function moyu(times: number[], o: { rate?: number; idle?: boolean; flip?: boolean; noise?: number; hp?: number } = {}) {
  const rate = o.rate ?? 48000, unit = rate / 8000, idle = o.idle ?? false, L: number[] = []; let pos = 0; const put = (v: boolean, n: number) => { pos += n * unit; while (L.length < pos) L.push(v !== !!o.flip ? 1 : -1); };
  put(idle, 300); for (const t of times) { const d = String(t).padStart(6, '0'); for (let i = 5; i >= 0; i--) for (let j = 0; j < 4; j++) { const bit = !!((+d[i] >> j) & 1); put(!idle, bit === idle ? 1 : 2); put(idle, bit === idle ? 2 : 1); } put(idle, 200); }
  let s = 11, y = 0, px = L[0]; const a = o.hp ? 1 / (1 + (2 * Math.PI * o.hp) / rate) : 1; return Float32Array.from(L, (x) => { y = o.hp ? a * (y + x - px) : x; px = x; s = (s * 16807) % 2147483647; return y * 0.4 + (s / 2147483647 - 0.5) * 2 * (o.noise ?? 0); });
}
describe('sinal do timer da MoYu', () => {
  const seq = [0, 0, 0, 130, 260, 1345, 2345, 2345, 2345];
  for (const [name, o] of Object.entries({ 'repouso baixo': {}, 'repouso alto': { idle: true }, invertido: { flip: true }, '44,1 kHz': { rate: 44100 }, 'com ruído': { noise: 0.04 }, 'entrada que corta graves': { hp: 15 } }))
    it(name, () => expect(read(moyu(seq, o), (o as { rate?: number }).rate).map((p) => p.ms)).toEqual(seq.slice(2)));
  it('ruído de sala, em vários volumes, nunca vira tempo', () => { let s = 3; for (const f of [1, 3, 6, 12]) { let x = 0; const w = Float32Array.from({ length: 960000 }, (_, i) => { if (i % f === 0) { s = (s * 16807) % 2147483647; x = (s / 2147483647 - 0.5) * (1 + Math.sin(i / 9000)); } return x; }); expect(read(w)).toEqual([]); } });
  it('o sinal Stackmat não é confundido com o da MoYu', () => expect(read(wave([bytes('I', '000000'), bytes(' ', '000500'), bytes('S', '001234')])).length).toBe(3));
});
describe('estados do timer com cabo', () => {
  const run = (xs: [string, number][], v = CABLE_INITIAL) => { const phases: string[] = [], saves: number[] = []; let missed = 0; for (const [status, ms] of xs) { const r = reduceCable(v, { status, ms }); v = r.view; phases.push(v.phase); if (r.save != null) saves.push(r.save); if (r.missed) missed++; } return { v, phases, saves, missed }; };
  it('ciclo completo grava uma vez', () => { const r = run([['I', 0], ['L', 0], ['C', 0], ['A', 0], [' ', 120], [' ', 340], ['C', 9876], ['S', 9876], ['S', 9876], ['L', 9876], ['I', 0]]); expect(r.phases).toEqual(['idle', 'idle', 'hands_on', 'get_set', 'running', 'running', 'running', 'stopped', 'stopped', 'stopped', 'idle']); expect(r.saves).toEqual([9876]); });
  it('o tempo que já estava no visor ao conectar não é gravado', () => { expect(run([['S', 8000], ['S', 8000], ['I', 0]]).saves).toEqual([]); expect(run([[' ', 8000], [' ', 8000], [' ', 8000]]).saves).toEqual([]); });
  it('timer que só manda zerado e correndo: parou quando o tempo se repete', () => expect(run([['I', 0], [' ', 200], [' ', 400], [' ', 5120], [' ', 5120], [' ', 5120], [' ', 5120], ['I', 0]]).saves).toEqual([5120]));
  it('uma mão encostada com o tempo correndo não para', () => expect(run([['I', 0], [' ', 200], ['L', 400], ['L', 600], [' ', 800]]).phases.at(-1)).toBe('running'));
  it('zerado logo após parar ainda grava; zerado sem tempo final avisa', () => { expect(run([['I', 0], [' ', 200], ['S', 5000], ['I', 0], ['I', 0]])).toMatchObject({ saves: [5000], missed: 0 }); expect(run([['I', 0], [' ', 200], ['I', 0]])).toMatchObject({ saves: [], missed: 1 }); });
  it('dois tempos iguais em solves seguidas valem', () => expect(run([['I', 0], [' ', 9], ['S', 5000], ['S', 5000], ['I', 0], [' ', 9], ['S', 5000], ['S', 5000]]).saves).toEqual([5000, 5000]));
  it('sinal perdido no meio da solve e de volta: ela é gravada; perdido parado, não', () => { const a = run([['I', 0], [' ', 200]]).v; expect(run([[' ', 4000], ['S', 7000], ['S', 7000]], loseCable(a)).saves).toEqual([7000]); const b = run([['I', 0], ['S', 0]]).v; expect(run([['S', 7000], ['S', 7000]], loseCable(b)).saves).toEqual([]); });
});
