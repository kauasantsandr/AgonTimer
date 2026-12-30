import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ModeOfOperation } from 'aes-js'; // dependência da própria gan-web-bluetooth
import { BluetoothOffError, bluetoothError } from '../src/services/gan/bluetooth';
import { connectCube, cubeConnectError, CubeMacError, flagsUrl } from '../src/services/gan/cube';
import { isGenuineFacelets, macCandidates } from '../src/services/gan/mac';
import type { CubeEvent } from '../src/services/gan/normalize';
import { SOLVED } from '../src/cube/facelets';
/**
 * Usa a biblioteca gan-web-bluetooth REAL contra um cubo GAN Gen2 simulado, com a criptografia do protocolo.
 * Prova o fluxo de conexão sem watchAdvertisements; não prova que um cubo real informa o MAC no System ID.
 */
const GEN2 = '6e400001-b5a3-f393-e0a9-e50e24dc4179', CMD = '28be4a4a-cd67-11e9-a32f-2a2ae2dbcce4', DIS = '0000180a-0000-1000-8000-00805f9b34fb';
const KEY = [0x01, 0x02, 0x42, 0x28, 0x31, 0x91, 0x16, 0x07, 0x20, 0x05, 0x18, 0x54, 0x42, 0x11, 0x12, 0x53];
const IV = [0x11, 0x03, 0x32, 0x28, 0x21, 0x01, 0x76, 0x27, 0x20, 0x95, 0x78, 0x14, 0x32, 0x12, 0x02, 0x43];
const MAC = 'AB:CD:EF:12:34:56', LE = [0x56, 0x34, 0x12, 0xef, 0xcd, 0xab]; // endereço em little-endian, como no ar
/** Mesma conta da biblioteca (gan-cube-encrypter.ts), feita aqui para o cubo simulado. */
function crypt(mac: string, data: Uint8Array, dir: 'encrypt' | 'decrypt') {
  const salt = mac.split(':').map((h) => parseInt(h, 16)).reverse(), k = [...KEY], v = [...IV];
  for (let i = 0; i < 6; i++) { k[i] = (KEY[i] + salt[i]) % 0xff; v[i] = (IV[i] + salt[i]) % 0xff; }
  const r = new Uint8Array(data), run = (o: number) => r.set(new ModeOfOperation.cbc(k, v)[dir](r.subarray(o, o + 16)), o);
  if (dir === 'encrypt') { run(0); run(r.length - 16); } else { run(r.length - 16); run(0); }
  return r;
}
/** FACELETS Gen2 do cubo resolvido: tipo 4, serial, cantos e arestas na ordem, sem orientação. */
function solvedPacket() {
  let bits = '0100' + '00000001';
  for (let i = 0; i < 7; i++) bits += i.toString(2).padStart(3, '0'); bits += '0'.repeat(14);
  for (let i = 0; i < 11; i++) bits += i.toString(2).padStart(4, '0'); bits = bits.padEnd(160, '0');
  return Uint8Array.from({ length: 20 }, (_, i) => parseInt(bits.slice(i * 8, i * 8 + 8), 2));
}
class Char extends EventTarget { value?: DataView; async startNotifications() {} async stopNotifications() {} }
let device: any, requests: RequestDeviceOptions[], sysReads: number;
function cube(systemId: number[] | null, opts: { advertise?: boolean } = {}) {
  const state = new Char(); sysReads = 0; requests = [];
  const command = { writeValue: async (b: Uint8Array) => {
    if (crypt(MAC, b, 'decrypt')[0] !== 0x04) return; // com a chave errada, o cubo não entende o pedido
    setTimeout(() => { const p = crypt(MAC, solvedPacket(), 'encrypt'); state.value = new DataView(p.buffer); state.dispatchEvent(new Event('characteristicvaluechanged')); });
  } };
  const gen2 = { uuid: GEN2, getCharacteristic: async (u: string) => (u === CMD ? command : state) };
  const dis = { uuid: DIS, getCharacteristic: async () => ({ readValue: async () => { sysReads++; if (!systemId) throw new Error('NotFoundError'); return new DataView(new Uint8Array(systemId).buffer); } }) };
  const server = { connected: true, disconnect() { this.connected = false; }, getPrimaryServices: async () => (systemId ? [gen2, dis] : [gen2]), getPrimaryService: async (u: string) => { if (u === DIS && systemId) return dis; throw new Error('NotFoundError'); } };
  device = Object.assign(new EventTarget(), { name: 'GANicXS_TEST', gatt: { get connected() { return server.connected; }, connect: async () => { server.connected = true; return server; }, disconnect: () => server.disconnect() } });
  if (opts.advertise) device.watchAdvertisements = async () => setTimeout(() => {
    const e = Object.assign(new Event('advertisementreceived'), { manufacturerData: new Map([[0x0001, new DataView(new Uint8Array([0, 0, 0, ...LE]).buffer)]]) });
    device.dispatchEvent(e);
  });
  vi.stubGlobal('navigator', { bluetooth: { requestDevice: async (o: RequestDeviceOptions) => { requests.push(o); return device; } } });
}
const open = async (verifyMs = 200) => { const ev: CubeEvent[] = []; const link = await connectCube((e) => ev.push(e), verifyMs); await new Promise((r) => setTimeout(r, 20)); return { ev, link }; };
beforeEach(() => vi.spyOn(console, 'log').mockImplementation(() => {}));
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('Smart Cube sem recurso experimental (biblioteca real, cubo Gen2 simulado)', () => {
  it('sem watchAdvertisements, o MAC vem do System ID, é conferido e a conexão segue normal', async () => {
    cube([...LE.slice(0, 3), 0xfe, 0xff, ...LE.slice(3)]);
    const { ev, link } = await open();
    expect(ev).toContainEqual(expect.objectContaining({ type: 'facelets', facelets: SOLVED }));
    expect(requests).toHaveLength(1); expect(requests[0].optionalServices).toContain(DIS); expect(requests[0].optionalServices).toContain(GEN2);
    link.disconnect();
  });
  it('a leitura errada do System ID é descartada e a seguinte vale, sem abrir o seletor de novo', async () => {
    cube([0xab, 0xcd, 0xef, 0xff, 0xfe, 0x12, 0x34, 0x56]); // mesmo endereço, gravado na ordem inversa
    const { ev } = await open();
    expect(ev).toContainEqual(expect.objectContaining({ type: 'facelets', facelets: SOLVED })); expect(requests).toHaveLength(1);
  });
  it('System ID que não leva ao MAC certo: pede a flag e não emite eventos', async () => {
    cube([1, 2, 3, 4, 5, 6, 7, 8]); const ev: CubeEvent[] = [];
    await expect(connectCube((e) => ev.push(e), 50)).rejects.toMatchObject({ name: 'CubeMacError', needsFlag: true }); expect(ev).toEqual([]);
  });
  it('cubo sem System ID e navegador sem a flag: pede a flag', async () => {
    cube(null); await expect(connectCube(() => {}, 50)).rejects.toMatchObject({ name: 'CubeMacError', needsFlag: true, message: expect.stringMatching(/ative um recurso do navegador/) });
  });
  it('com watchAdvertisements disponível, o caminho da biblioteca segue igual e o System ID nem é lido', async () => {
    cube([1, 2, 3, 4, 5, 6, 7, 8], { advertise: true });
    const { ev } = await open();
    expect(ev).toContainEqual(expect.objectContaining({ type: 'facelets', facelets: SOLVED })); expect(sysReads).toBe(0);
  });
  it('devolve o requestDevice original do navegador', async () => {
    cube([...LE.slice(0, 3), 0, 0, ...LE.slice(3)]); const original = navigator.bluetooth.requestDevice;
    await open(); expect(navigator.bluetooth.requestDevice).toBe(original);
  });
});

describe('macCandidates e isGenuineFacelets', () => {
  it('8 bytes: little-endian primeiro, depois a ordem direta; 6 bytes: invertido e direto', () => {
    expect(macCandidates(new Uint8Array([...LE.slice(0, 3), 0xfe, 0xff, ...LE.slice(3)]))[0]).toBe(MAC);
    expect(macCandidates(new Uint8Array(LE))).toEqual([MAC, '56:34:12:EF:CD:AB']);
    expect(macCandidates(new Uint8Array(4))).toEqual([]); expect(macCandidates(new Uint8Array(6))).toEqual([]);
  });
  it('só aceita estado de cubo possível', () => {
    const id = { CP: [0, 1, 2, 3, 4, 5, 6, 7], CO: [0, 0, 0, 0, 0, 0, 0, 0], EP: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], EO: Array(12).fill(0) };
    expect(isGenuineFacelets({ facelets: SOLVED, state: id })).toBe(true);
    expect(isGenuineFacelets({ facelets: SOLVED, state: { ...id, CP: [1, 1, 2, 3, 4, 5, 6, 7] } })).toBe(false);
    expect(isGenuineFacelets({ facelets: SOLVED, state: { ...id, CP: [1, 0, 2, 3, 4, 5, 6, 7] } })).toBe(false); // paridade
    expect(isGenuineFacelets({ facelets: 'U'.repeat(54) })).toBe(false);
  });
});

describe('cubeConnectError e flagsUrl', () => {
  const lib = new Error('Unable to determine cube MAC address, connection is not possible!');
  it('Bluetooth desligado pelo navegador: no Brave, ensina a flag; nos outros, só explica', () => {
    const off = new Error('Web Bluetooth API globally disabled.');
    expect(bluetoothError(off, true)).toMatchObject({ name: 'BluetoothOffError', needsFlag: true }); expect(bluetoothError(off, false)).toMatchObject({ name: 'BluetoothOffError', needsFlag: false });
    expect(cubeConnectError(off)).toBeInstanceOf(BluetoothOffError); const other = new Error('User cancelled'); expect(bluetoothError(other, true)).toBe(other);
  });
  it('sem a flag, pede para ativá-la', () => { const e = cubeConnectError(lib, null, '', false); expect(e).toBeInstanceOf(CubeMacError); expect(e).toMatchObject({ needsFlag: true }); });
  it('com a flag ativa, o problema é o cubo: não pede a flag', () => { const e = cubeConnectError(lib, null, '', true); expect(e).toMatchObject({ needsFlag: false, message: expect.stringMatching(/acordar o cubo/) }); });
  it('mantém os outros erros como vieram', () => {
    const original = new Error('User cancelled the requestDevice() chooser.');
    expect(cubeConnectError(original)).toBe(original);
    expect(cubeConnectError('falhou').message).toBe('falhou');
  });
  it('endereço da flag conforme o navegador', () => {
    const f = '://flags/#enable-experimental-web-platform-features';
    expect(flagsUrl('Mozilla/5.0 (Windows NT 10.0) Chrome/150.0 Safari/537.36')).toBe('chrome' + f);
    expect(flagsUrl('Mozilla/5.0 (Linux; Android 14) Chrome/150.0 Mobile Safari/537.36')).toBe('chrome' + f);
    expect(flagsUrl('Mozilla/5.0 (Windows NT 10.0) Chrome/150.0 Safari/537.36 Edg/150.0')).toBe('edge' + f);
    expect(flagsUrl('Mozilla/5.0 (Linux; Android 14) Chrome/150.0 Mobile Safari/537.36 EdgA/150.0')).toBe('edge' + f);
    expect(flagsUrl('Mozilla/5.0 (Windows NT 10.0) Chrome/150.0 Safari/537.36 OPR/120.0')).toBe('opera' + f);
    expect(flagsUrl('Mozilla/5.0 (Linux; Android 14) Chrome/150.0 Mobile Safari/537.36', 'brave-web-bluetooth-api', true)).toBe('brave://flags/#brave-web-bluetooth-api');
  });
});
