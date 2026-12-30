import { afterEach, describe, expect, it, vi } from 'vitest';
import { connectCube } from '../src/services/gan/cube';
import { KEYS } from '../src/services/cubes/keys';
import { qiyiMac, seal, stateOf, unseal } from '../src/services/cubes/qiyi';
import { codec, moyuMac } from '../src/services/cubes/moyu';
import { CubeTracker } from '../src/cube/tracker';
import { SOLVED, applyAlg, rebase } from '../src/cube/facelets';
import type { CubeEvent } from '../src/services/gan/normalize';
/** Cubos simulados, com chaves inventadas: provam a nossa leitura do protocolo, não um cubo real. */
const QK = Array.from({ length: 16 }, (_, i) => i * 7 + 1), MK = { key: QK, iv: [...QK].reverse() }, real = { ...KEYS };
class Char extends EventTarget { value?: DataView; sent: number[][] = []; constructor(public reply?: (b: number[]) => void) { super(); } async startNotifications() {} async writeValue(b: Uint8Array) { this.sent.push([...b]); this.reply?.([...b]); } say(b: ArrayLike<number>) { this.value = new DataView(Uint8Array.from(b).buffer); this.dispatchEvent(new Event('characteristicvaluechanged')); } }
function bluetooth(name: string, chars: (uuid: string) => Char) {
  const server = { connected: true, disconnect() { this.connected = false; }, getPrimaryService: async () => ({ getCharacteristic: async (u: string) => chars(u) }) }, asked: any[] = [];
  const device = Object.assign(new EventTarget(), { name, gatt: { connect: async () => { server.connected = true; return server; } } });
  vi.stubGlobal('navigator', { bluetooth: { requestDevice: async (o: unknown) => { asked.push(o); return device; } } }); return { asked, device, server };
}
const follow = () => { const ev: CubeEvent[] = [], t = new CubeTracker(); return { ev, t, on: (e: CubeEvent) => { ev.push(e); if (e.type === 'move') t.move(e.move, e.serial); if (e.type === 'facelets') t.facelets(e.facelets, e.serial); } }; };
const tick = () => new Promise((r) => setTimeout(r, 5)), be = (n: number) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
afterEach(() => { vi.unstubAllGlobals(); Object.assign(KEYS, real); });
describe('Smart Cube da QiYi', () => {
  const pack = (f: string) => { const n = [...f].map((c) => 'LRDUFB'.indexOf(c)); return Array.from({ length: 27 }, (_, i) => n[i * 2] | (n[i * 2 + 1] << 4)); };
  const code = (m: string) => 'LRDUFB'.indexOf(m[0]) * 2 + (m[1] === "'" ? 1 : 2);
  const note = (ts: number, alg: string, hist: [string, number][] = []) => { const b = [3, ...be(ts), ...pack(applyAlg(SOLVED, alg)!), code(alg.split(' ').at(-1)!), 77], out = b.concat(Array(89 - b.length).fill(255)); hist.forEach(([m, t], i) => out.splice(84 - 5 * i, 5, ...be(t), code(m))); return seal(QK, out); };
  const setup = async (name = 'QY-QYSC-S-12AB') => {
    KEYS.qiyi = QK; const c: Char = new Char((b) => { const m = unseal(QK, b)!; if (m[2] === 0 && m.slice(13, 19).join() === [0xab, 0x12, 0, 0, 0xa3, 0xcc].join()) setTimeout(() => c.say(seal(QK, [2, ...be(1600), ...pack(SOLVED), 0, 77]))); });
    const bt = bluetooth(name, () => c), f = follow(); return { c, bt, f, link: connectCube(f.on, 60) };
  };
  it('exemplos da documentação do protocolo: estado, giro, histórico e CRC', async () => {
    const hex = (s: string) => s.split(' ').map((x) => parseInt(x, 16)), key = real.qiyi!, solved = '33 33 33 33 13 11 11 11 11 44 44 44 44 24 22 22 22 22 00 00 00 00 50 55 55 55 55';
    expect(stateOf(hex(solved))).toBe(SOLVED); expect(unseal(key, [...seal(key, hex('02 00 02 45 2c'))])).toEqual(hex('fe 09 02 00 02 45 2c ef 1b'));
    const c: Char = new Char((b) => { if (unseal(key, b)![2] === 0) setTimeout(() => c.say(seal(key, hex(`02 00 00 00 01 ${solved} 00 64`)))); }), bt = bluetooth('QY-QYSC-S-2513', () => c), f = follow(); await connectCube(f.on, 60);
    expect(bt.asked[0].filters).toContainEqual({ namePrefix: 'QY-QYSC' }); expect(f.ev).toContainEqual({ type: 'battery', level: 100 });
    c.say(seal(key, hex(`03 00 06 98 e5 ${solved} 08 64 ${Array(40).fill('ff').join(' ')} 00 03 00 c6 01 00 03 04 ee 02 00 06 94 ab 07 01`)));
    expect(f.ev.filter((e) => e.type === 'move').map((e) => e.move)).toEqual(["L'", 'L', "U'", 'U']); expect(f.t.state).toBe(SOLVED);
  });
  it('endereço pelo nome', () => { expect(qiyiMac('QY-QYSC-S-12AB')).toBe('CC:A3:00:00:12:AB'); expect(qiyiMac('XMD-TornadoV4-i-3-00ff')).toBe('CC:A3:00:00:00:FF'); expect(qiyiMac('QY-QYSC')).toBeNull(); });
  it('conecta, segue os giros no relógio do cubo, confirma cada aviso e ignora o repetido', async () => {
    const { c, f, link } = await setup(); await link; expect(f.t.state).toBe(SOLVED); expect(f.ev).toContainEqual({ type: 'battery', level: 77 });
    c.say(note(3200, 'R')); c.say(note(3200, 'R')); c.say(note(4800, "R U'")); await tick();
    const mv = f.ev.filter((e) => e.type === 'move'); expect(mv.map((e) => e.move)).toEqual(['R', "U'"]); expect(mv.map((e) => e.cubeTs)).toEqual([2000, 3000]); expect(f.t.state).toBe(applyAlg(SOLVED, "R U'")); expect(unseal(QK, c.sent.at(-1)!)!.slice(2, 7)).toEqual([3, ...be(4800)]);
  });
  it('giros perdidos voltam pelo histórico, em ordem; sem histórico, vale o estado', async () => {
    const { c, f, link } = await setup(); await link; c.say(note(4800, "R U F'", [['U', 4000], ['R', 3200]])); expect(f.ev.filter((e) => e.type === 'move').map((e) => e.move)).toEqual(['R', 'U', "F'"]); expect(f.t.state).toBe(applyAlg(SOLVED, "R U F'"));
    c.say(note(9000, "R U F' D L")); expect(f.t.state).toBe(applyAlg(SOLVED, "R U F' D L"));
  });
  it('marcar como resolvido continua valendo quando giros se perdem; pacote corrompido é ignorado', async () => {
    const { c, f, link } = await setup(), l = await link; c.say(note(3200, 'R')); await l.reset(); await l.sync(); await tick(); expect(f.t.state).toBe(SOLVED); c.say(note(4800, 'R U')); expect(f.t.state).toBe(applyAlg(SOLVED, 'U'));
    const bad = note(5600, 'R U F'); bad[3] ^= 1; c.say(bad); expect(f.t.state).toBe(applyAlg(SOLVED, 'U')); c.say(note(9000, 'R U F D')); expect(f.t.state).toBe(applyAlg(SOLVED, 'U F D'));
    c.say(note(12000, 'R U F D L B')); expect(f.t.state).toBe(applyAlg(SOLVED, 'U F D L B'));
  });
  it('estado visto a partir de outro começo', () => { const z = applyAlg(SOLVED, "R U2 F' L D B")!; expect(rebase(z, z)).toBe(SOLVED); expect(rebase(applyAlg(z, "U R' B2 L")!, z)).toBe(applyAlg(SOLVED, "U R' B2 L")); expect(rebase('U'.repeat(54), z)).toBeNull(); });
  it('byte 91 ligado: o cubo está resolvido, mesmo que o estado enviado diga outra coisa', async () => {
    const { c, f, link } = await setup(); await link; const flagged = (b: Uint8Array) => { const m = unseal(QK, [...b])!.slice(2, -2); m[89] = 1; return seal(QK, m); };
    c.say(note(3200, 'R')); c.say(flagged(note(4800, 'R L'))); expect(f.t.state).toBe(SOLVED);
    c.say(flagged(note(4800, 'R L'))); expect(f.ev.filter((e) => e.type === 'move')).toHaveLength(2); c.say(note(6400, 'U')); expect(f.t.state).toBe(applyAlg(SOLVED, 'U')); expect(f.t.synced).toBe(true);
  });
  it('conferência final: espera o giro do AUF que ainda está chegando; sem ele, responde no prazo', async () => {
    const { c, f, link } = await setup(), l = await link, states = () => f.ev.filter((e) => e.type === 'facelets').map((e) => e.facelets); c.say(note(3200, 'U')); const n = states().length;
    await l.sync(); await tick(); expect(states()).toHaveLength(n); c.say(note(3300, "U U'")); await new Promise((r) => setTimeout(r, 80)); expect(states().slice(n)).toEqual([SOLVED]);
    c.say(note(4800, "U U' R")); await l.sync(); await new Promise((r) => setTimeout(r, 1150)); expect(states().slice(n + 1)).toEqual([applyAlg(SOLVED, 'R')]);
    await l.sync(); l.disconnect(); await new Promise((r) => setTimeout(r, 1150)); expect(states()).toHaveLength(n + 2);
  });
  it('dois giros no mesmo instante contam os dois', async () => {
    const { c, f, link } = await setup(); await link; c.say(note(3200, 'R')); c.say(note(3200, "R L'")); c.say(note(3200, "R L'")); expect(f.ev.filter((e) => e.type === 'move').map((e) => e.move)).toEqual(['R', "L'"]); expect(f.t.state).toBe(applyAlg(SOLVED, "R L'"));
  });
  it('no Windows, cubo sem nome: procurado pelo fabricante e reconhecido pelo serviço', async () => {
    KEYS.qiyi = QK; const c: Char = new Char((b) => { if (unseal(QK, b)![2] === 0) setTimeout(() => c.say(seal(QK, [2, ...be(1600), ...pack(SOLVED), 0, 77]))); });
    const gap = Object.assign(new Char(), { readValue: async () => new DataView(new TextEncoder().encode('QY-QYSC-S-12AB').buffer) }), bt = bluetooth('', (u) => (u.startsWith('00002a00') ? gap : c)); (navigator as any).userAgentData = { platform: 'Windows' };
    const f = follow(); await connectCube(f.on, 60); expect(f.t.synced).toBe(true); expect(unseal(QK, c.sent[0])!.slice(13, 19)).toEqual([0xab, 0x12, 0, 0, 0xa3, 0xcc]);
    expect(bt.asked[0].filters).toContainEqual({ manufacturerData: [{ companyIdentifier: 0x0504 }] }); expect(bt.asked).toHaveLength(1);
  });
  it('sem resposta e sem anúncios, pede a flag; desconexão avisa', async () => { const { link } = await setup('QY-QYSC-S-9999'); await expect(link).rejects.toMatchObject({ name: 'CubeMacError', needsFlag: true }); const x = await setup(); await x.link; x.bt.device.dispatchEvent(new Event('gattserverdisconnected')); expect(x.f.ev.at(-1)).toEqual({ type: 'disconnect' }); });
});
describe('Smart Cubes da MoYu', () => {
  const pack = (s: string) => { const out = Array(20).fill(0); let i = 0; for (; i * 8 < s.length; i++) out[i] = parseInt(s.slice(i * 8, i * 8 + 8).padEnd(8, '0'), 2); return out; }, b = (n: number, w: number) => n.toString(2).padStart(w, '0');
  const state = (f: string, n: number) => { let s = b(163, 8); for (const c of 'FBUDLR') { const k = 'URFDLB'.indexOf(c) * 9; [...f.slice(k, k + 9)].forEach((x, j) => { if (j !== 4) s += b('FBUDLR'.indexOf(x), 3); }); } return pack(s + b(n, 8)); };
  const moves = (n: number, l: [string, number][]) => { const p = Array.from({ length: 5 }, (_, i) => l[i] ?? ['F', 0]) as [string, number][]; return pack(b(165, 8) + p.map((x) => b(x[1], 16)).join('') + b(n, 8) + p.map((x) => b('FBUDLR'.indexOf(x[0][0]) * 2 + (x[0][1] ? 1 : 0), 5)).join('')); };
  it('WCU: conecta pelo endereço do nome e repõe até 5 giros; além disso, um novo estado corrige', async () => {
    KEYS.moyu = MK; expect(moyuMac('WCU_MY32_12AB')).toBe('CF:30:16:00:12:AB'); const c = codec(MK, 'CF:30:16:00:12:AB'), read = new Char(); let now = state(SOLVED, 250);
    const write = new Char((x) => { if (c.decode(x)[0] === 163) setTimeout(() => read.say(c.encode(now))); }), bt = bluetooth('WCU_MY32_12AB', (u) => (u.endsWith('b1') ? read : write)), f = follow(), l = await connectCube(f.on, 60);
    expect(bt.asked[0].filters).toContainEqual({ namePrefix: 'WCU_MY3' }); expect(f.t.state).toBe(SOLVED);
    read.say(c.encode(moves(251, [['R', 500]]))); read.say(c.encode(moves(251, [['R', 500]]))); read.say(c.encode(moves(253, [["U'", 120], ['F', 80], ['R', 500]]))); const mv = f.ev.filter((e) => e.type === 'move');
    expect(mv.map((e) => e.move)).toEqual(['R', 'F', "U'"]); expect(mv[2].cubeTs! - mv[0].cubeTs!).toBeCloseTo(200); expect(f.t.state).toBe(applyAlg(SOLVED, "R F U'"));
    read.say(c.encode(moves(4, [['D', 9], ['D', 9], ['D', 9], ['D', 9], ['D', 9]]))); expect(f.t.synced).toBe(false); now = state(applyAlg(SOLVED, 'L B')!, 4); await l.sync(); await tick(); expect(f.t.state).toBe(applyAlg(SOLVED, 'L B')); expect(f.t.synced).toBe(true);
  });
  it('MHC: parte do resolvido e conta o giro quando a face passa do meio', async () => {
    const ch = new Char(); bluetooth('MHC-1', () => ch); const f = follow(); await connectCube(f.on); const say = (sec: number, face: number, d: number) => ch.say([1, sec, 0, 0, 0, face, (d * 36) & 255]);
    say(1, 5, 3); say(2, 5, 3); say(3, 5, 3); expect(f.ev.filter((e) => e.type === 'move')).toMatchObject([{ move: 'U', cubeTs: 2000 }]); say(4, 4, -3); say(5, 4, -3); expect(f.t.state).toBe(applyAlg(SOLVED, "U F'"));
  });
});
