import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { connectTimer, recoveredTimeFits, type TimerEvent } from '../src/services/gan/timer';
import { INITIAL, reduceTimer } from '../src/services/gan/timerState';
/** Usa a biblioteca gan-web-bluetooth REAL sobre um Web Bluetooth simulado. Não substitui teste com o aparelho. */
const crc = (b: number[]) => { let c = 0xffff; for (const x of b) { c ^= x << 8; for (let j = 0; j < 8; j++) c = (c & 0x8000) > 0 ? (c << 1) ^ 0x1021 : c << 1; } return c & 0xffff; };
const packet = (state: number, ms = 0) => { const body = [1, state, ...(state === 4 ? [Math.floor(ms / 60000), Math.floor((ms % 60000) / 1000), (ms % 1000) & 255, (ms % 1000) >> 8] : [])], c = crc(body); return [0xfe, body.length + 2, ...body, c & 255, c >> 8]; };
/** Característica de tempos do timer: tempo do mostrador e os 3 anteriores (min, s, ms em 16 bits). */
let shown = 0;
const timeBytes = (ms: number) => [Math.floor(ms / 60000), Math.floor((ms % 60000) / 1000), (ms % 1000) & 255, (ms % 1000) >> 8];
class Char extends EventTarget { value?: DataView; async startNotifications() {} async stopNotifications() {} async readValue() { return new DataView(new Uint8Array([...timeBytes(shown), ...timeBytes(1), ...timeBytes(2), ...timeBytes(3)]).buffer); } send(b: number[]) { this.value = new DataView(new Uint8Array(b).buffer); this.dispatchEvent(new Event('characteristicvaluechanged')); } }
let chr: Char, device: EventTarget;
beforeEach(() => {
  chr = new Char(); const server = { connected: true, disconnect() {}, getPrimaryService: async () => ({ getCharacteristic: async () => chr }) };
  device = Object.assign(new EventTarget(), { gatt: { connect: async () => server } }); vi.stubGlobal('navigator', { bluetooth: { requestDevice: async () => device } });
});
afterEach(() => vi.unstubAllGlobals());
const open = async () => { const ev: TimerEvent[] = []; return { ev, link: await connectTimer((e) => ev.push(e)) }; };
describe('GAN Smart Timer com a biblioteca real', () => {
  it('ciclo válido chega normalizado, com os ms do dispositivo', async () => { const { ev } = await open(); for (const s of [6, 1, 3]) chr.send(packet(s)); chr.send(packet(4, 72345)); chr.send(packet(7)); expect(ev).toEqual([{ type: 'state', state: 'hands_on' }, { type: 'state', state: 'get_set' }, { type: 'state', state: 'running' }, { type: 'stopped', ms: 72345 }, { type: 'state', state: 'finished' }]); });
  it('continua recebendo tempos depois de vários pacotes inválidos', async () => {
    const { ev } = await open(); const bad = packet(4, 5000); bad[5] ^= 1; chr.send(bad); chr.send([0x00, 1, 2]); chr.send([0xfe]); chr.send(packet(3)); chr.send(packet(4, 9876));
    expect(ev).toEqual([{ type: 'invalid' }, { type: 'invalid' }, { type: 'invalid' }, { type: 'state', state: 'running' }, { type: 'stopped', ms: 9876 }]);
  });
  it('queda do Bluetooth ainda é avisada, e desconectar não gera mais eventos', async () => {
    const a = await open(); chr.send([0]); device.dispatchEvent(new Event('gattserverdisconnected')); await new Promise((r) => setTimeout(r)); expect(a.ev.at(-1)).toEqual({ type: 'state', state: 'disconnect' });
    const b = await open(); b.link.disconnect(); chr.send(packet(4, 1000)); await new Promise((r) => setTimeout(r)); expect(b.ev).toEqual([]);
  });
});
describe('tempo final perdido', () => {
  const flush = () => new Promise((r) => setTimeout(r, 5));
  it('recupera o tempo do timer quando o pacote final chega corrompido', async () => {
    vi.spyOn(performance, 'now').mockReturnValueOnce(1000).mockReturnValueOnce(13_500); shown = 12_340;
    const { ev } = await open(); chr.send(packet(3)); const bad = packet(4, 12_340); bad[5] ^= 1; chr.send(bad); chr.send(packet(7)); chr.send(packet(6));
    await flush(); vi.restoreAllMocks();
    expect(ev).toEqual([{ type: 'state', state: 'running' }, { type: 'invalid' }, { type: 'stopped', ms: 12_340 }, { type: 'state', state: 'finished' }, { type: 'state', state: 'hands_on' }]);
  });
  it('não usa um tempo incompatível com a duração (mostrador com o solve anterior)', async () => {
    vi.spyOn(performance, 'now').mockReturnValueOnce(1000).mockReturnValueOnce(13_500); shown = 8_000;
    const { ev } = await open(); chr.send(packet(3)); chr.send([0xfe]); chr.send(packet(7)); await flush(); vi.restoreAllMocks();
    expect(ev).toEqual([{ type: 'state', state: 'running' }, { type: 'invalid' }, { type: 'state', state: 'finished' }]);
  });
  it('faixa aceita', () => { expect(recoveredTimeFits(12_000, 12_500)).toBe(true); expect(recoveredTimeFits(14_000, 12_500)).toBe(false); expect(recoveredTimeFits(9_000, 12_500)).toBe(false); expect(recoveredTimeFits(0, 100)).toBe(false); });
});
describe('reduceTimer com falhas', () => {
  const run = (es: TimerEvent[]) => { let v = { ...INITIAL, phase: 'idle' as const } as typeof INITIAL; const save: number[] = []; let missed = 0; for (const e of es) { const r = reduceTimer(v, e, 0); v = r.view; if (r.save != null) save.push(r.save); if (r.missed) missed++; } return { v, save, missed }; };
  const st = (state: any): TimerEvent => ({ type: 'state', state });
  it('pacote inválido no meio não altera a fase nem duplica o tempo', () => expect(run([st('running'), { type: 'invalid' }, { type: 'stopped', ms: 5000 }, { type: 'invalid' }, { type: 'stopped', ms: 5000 }, st('finished'), st('idle')])).toMatchObject({ save: [5000], missed: 0 }));
  it('tempo final perdido é avisado uma vez e nada é gravado', () => expect(run([st('running'), { type: 'invalid' }, st('finished'), st('idle')])).toMatchObject({ save: [], missed: 1 }));
  it('leitura encerrada volta a "disconnected" e libera o cronômetro manual', () => expect(run([st('running'), { type: 'failed', message: 'x' }]).v).toEqual(INITIAL));
});
