import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { connectTimer, type TimerEvent } from '../src/services/gan/timer';
import { QiyiReader, crc16modbus, encode, hello, isQiyi, macFromName, report, type QiyiMessage } from '../src/services/qiyi/protocol';
/** Timer simulado, com o protocolo descrito em protocol.ts. Não substitui teste com o aparelho. */
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const state = (k: number, ms = 0): QiyiMessage => ({ sn: 9, ack: 0, cmd: 0x1003, data: [4, 4, 0, 5, k, ...u32(ms)] }), time = (ms: number, sn = 10): QiyiMessage => ({ sn, ack: 0, cmd: 0x1003, data: [1, 1, 0, 12, 0, 0, 0, 0, ...u32(ms), ...u32(0)] });
const join = (bs: Uint8Array[]) => { const r = new QiyiReader(); let m: ReturnType<QiyiReader['push']> = null; for (const b of bs) m = r.push(b); return m; };
describe('protocolo da QiYi', () => {
  it('CRC-16/MODBUS: valor de referência', () => expect(crc16modbus([...'123456789'].map((c) => c.charCodeAt(0)))).toBe(0x4b37));
  it('ida e volta, com mais de um bloco', () => { for (const m of [state(3), time(12345), hello('QY-Timer-A-1B2C', 'CC:A1:00:00:1B:2C')]) { const b = encode(m); expect(b.length).toBe(Math.ceil((m.data.length + 14) / 16)); expect(join(b)).toEqual(m); } });
  it('bloco corrompido, fora de ordem ou cortado é recusado, e a leitura segue', () => {
    const r = new QiyiReader(), b = encode(time(5000)), bad = Uint8Array.from(b[0]); bad[9] ^= 1; expect([r.push(bad), r.push(b[1])]).toEqual([null, 'invalid']); expect(r.push(b[1])).toBe('invalid'); expect(r.push(b[0].subarray(0, 12))).toBe('invalid'); r.push(b[0]); expect(r.push(b[1])).toEqual(time(5000));
  });
  it('endereço pelo nome', () => { expect(macFromName('QY-Timer-A-1B2C')).toBe('CC:A1:00:00:1B:2C'); expect(macFromName('QY-Adapter-00-FFEE')).toBe('CC:A8:00:00:FF:EE'); expect(macFromName('QY-Timer')).toBeNull(); expect(isQiyi('GAN-Timer')).toBe(false); });
  it('o cumprimento leva o endereço invertido, e a V2 tem cabeçalho próprio', () => { expect(hello('QY-Timer-A-1B2C', 'CC:A1:00:00:1B:2C').data.slice(-6)).toEqual([0x2c, 0x1b, 0, 0, 0xa1, 0xcc]); expect(hello('QY-Timer-V2-1B2C', 'CC:A1:00:00:1B:2C').data).not.toEqual(hello('QY-Timer-A-1B2C', 'CC:A1:00:00:1B:2C').data); });
  it('avisos', () => { expect(report(time(61234))).toEqual({ type: 'time', ms: 61234 }); expect(report(state(3, 70))).toEqual({ type: 'state', state: 'running', ms: 70 }); expect(report({ ...state(3), cmd: 2 })).toBeNull(); });
});
class Char extends EventTarget { value?: DataView; sent: Uint8Array[] = []; async startNotifications() {} async writeValue(b: Uint8Array) { this.sent.push(Uint8Array.from(b)); } }
let read: Char, write: Char, device: EventTarget & { name: string }, options: any;
const from = (m: QiyiMessage) => { for (const b of encode(m)) { read.value = new DataView(Uint8Array.from(b).buffer); read.dispatchEvent(new Event('characteristicvaluechanged')); } };
const open = async () => { const ev: TimerEvent[] = [], link = await connectTimer((e) => ev.push(e)); return { ev, link }; };
describe('QiYi Smart Timer simulado', () => {
  beforeEach(() => {
    vi.useFakeTimers(); read = new Char(); write = new Char();
    const server = { connected: true, disconnect() { this.connected = false; }, getPrimaryService: async () => ({ getCharacteristic: async (u: string) => (u.startsWith('00000001') ? write : read) }) };
    device = Object.assign(new EventTarget(), { name: 'QY-Timer-A-1B2C', gatt: { connect: async () => server } }); vi.stubGlobal('navigator', { bluetooth: { requestDevice: async (o: any) => { options = o; return device; } } });
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  it('o mesmo seletor mostra GAN e QiYi, e o cumprimento é enviado', async () => { const { link } = await open(); expect(options.filters.map((f: any) => f.namePrefix)).toEqual(['GAN', 'gan', 'Gan', 'QY-Timer', 'QY-Adapter']); expect(link.name).toBe('QY-Timer-A-1B2C'); expect(join(write.sent)).toEqual(hello('QY-Timer-A-1B2C', 'CC:A1:00:00:1B:2C')); });
  it('solve completa: um tempo só, confirmado ao timer, mesmo com avisos repetidos', async () => {
    const { ev } = await open(); write.sent = []; from(state(0)); from(state(2)); from(state(3)); from(state(3, 500)); from(state(5, 9870)); from(time(9876)); from(time(9876)); await vi.advanceTimersByTimeAsync(2000);
    expect(ev).toEqual([{ type: 'state', state: 'idle' }, { type: 'state', state: 'get_set' }, { type: 'state', state: 'running' }, { type: 'stopped', ms: 9876 }]);
    const r = new QiyiReader(), acks = write.sent.map((b) => r.push(b)).filter((m) => m && m !== 'invalid'); expect(acks).toEqual([{ sn: 1, ack: 10, cmd: 0x1003, data: [0] }, { sn: 1, ack: 10, cmd: 0x1003, data: [0] }]);
  });
  it('sem o tempo oficial, vale o do aviso de parada; sem nenhum, avisa que parou', async () => { const { ev } = await open(); from(state(3)); from(state(4, 7000)); await vi.advanceTimersByTimeAsync(1000); expect(ev.at(-1)).toEqual({ type: 'stopped', ms: 7000 }); from(state(3)); from(state(0)); await vi.advanceTimersByTimeAsync(1000); expect(ev.at(-1)).toEqual({ type: 'state', state: 'finished' }); });
  it('tempo guardado de antes da conexão não é gravado', async () => { const { ev } = await open(); from(time(8000)); await vi.advanceTimersByTimeAsync(1000); expect(ev).toEqual([]); });
  it('timer mudo avisa; queda do Bluetooth também', async () => { const { ev } = await open(); await vi.advanceTimersByTimeAsync(4100); expect(ev).toEqual([{ type: 'quiet' }]); device.dispatchEvent(new Event('gattserverdisconnected')); expect(ev.at(-1)).toEqual({ type: 'state', state: 'disconnect' }); });
});
