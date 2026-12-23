import { tl } from '../../lib/i18n';
import type { TimerEvent } from '../gan/timer';
import { QIYI_COMPANY, QIYI_READ, QIYI_SERVICE, QIYI_WRITE, QiyiReader, encode, hello, isQiyi, macFromName, report, type QiyiMessage } from './protocol';
/** Quanto esperar pelo tempo gravado depois que o timer para; sem ele, vale o que veio no aviso de parada. */
const TIME_WAIT = 800, QUIET_MS = 4000;
/** Endereço pelos anúncios Bluetooth, para um nome fora do padrão. Só existe com o recurso experimental do navegador. */
async function advertisedMac(device: BluetoothDevice): Promise<string | null> {
  if (!device.watchAdvertisements) return null; const stop = new AbortController();
  return new Promise<string | null>((ok) => {
    const end = (m: string | null) => { clearTimeout(t); device.removeEventListener('advertisementreceived', got as EventListener); stop.abort(); ok(m); }, t = setTimeout(() => end(null), 5000);
    const got = (e: BluetoothAdvertisingEvent) => { const v = e.manufacturerData.get(QIYI_COMPANY); if (v && v.byteLength >= 6) end(Array.from({ length: 6 }, (_, i) => v.getUint8(5 - i).toString(16).padStart(2, '0')).join(':').toUpperCase()); };
    device.addEventListener('advertisementreceived', got as EventListener); device.watchAdvertisements({ signal: stop.signal }).catch(() => end(null));
  });
}
/** Conecta a um QiYi Smart Timer já escolhido no seletor e emite os mesmos eventos do timer da GAN. */
export async function connectQiyi(device: BluetoothDevice, onEvent: (e: TimerEvent) => void) {
  const name = device.name?.trim() ?? ''; if (!isQiyi(name)) throw new Error(tl`Este aparelho não é um timer da QiYi.`);
  const mac = macFromName(name) ?? (await advertisedMac(device));
  if (!mac) throw new Error(tl`Não foi possível descobrir o endereço do timer "${name}": o nome dele não segue o padrão conhecido da QiYi.`);
  const server = await device.gatt!.connect(), reader = new QiyiReader(); let open = true, running = false, done = 0, quiet: ReturnType<typeof setTimeout> | undefined, wait: ReturnType<typeof setTimeout> | undefined, queue: Promise<unknown> = Promise.resolve();
  try {
    const service = await server.getPrimaryService(QIYI_SERVICE), write = await service.getCharacteristic(QIYI_WRITE), read = await service.getCharacteristic(QIYI_READ);
    // Um bloco por vez: o Bluetooth do navegador recusa escritas simultâneas.
    const send = (m: QiyiMessage) => { const p = queue.then(async () => { for (const b of encode(m)) await write.writeValue(b as BufferSource); }); queue = p.catch(() => {}); return p; };
    const state = (s: 'idle' | 'get_set' | 'running' | 'finished' | 'disconnect') => onEvent({ type: 'state', state: s });
    const stop = (ms: number) => { clearTimeout(wait); wait = undefined; running = false; if (ms > 0) onEvent({ type: 'stopped', ms }); else state('finished'); };
    const handle = (m: QiyiMessage) => {
      const r = report(m); if (!r) return;
      if (r.type === 'time') { // o timer repete o aviso até ser confirmado; um tempo sem solve vista aqui é de antes da conexão
        void send({ sn: m.ack + 1, ack: m.sn, cmd: 0x1003, data: [0] }).catch(() => {}); if (running) stop(r.ms); return;
      }
      if (r.state === 'running') { if (!running) { clearTimeout(wait); wait = undefined; running = true; done = 0; state('running'); } return; }
      if (running && r.state !== 'disconnect') { // parou: o tempo oficial vem em seguida, num aviso próprio
        if (r.state === 'finished' || r.state === 'stopped') done = r.ms || done;
        wait ??= setTimeout(() => stop(done), TIME_WAIT); return;
      }
      if (r.state === 'disconnect') { running = false; clearTimeout(wait); state('disconnect'); close(); return; }
      if (r.state !== 'stopped' && r.state !== 'finished') state(r.state === 'get_set' ? 'get_set' : 'idle');
    };
    const got = () => {
      const v = read.value; if (!open || !v) return; clearTimeout(quiet); quiet = undefined;
      const m = reader.push(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)); if (m === 'invalid') onEvent({ type: 'invalid' }); else if (m) handle(m);
    };
    const gone = () => { if (!open) return; state('disconnect'); close(); };
    const close = () => { open = false; clearTimeout(quiet); clearTimeout(wait); read.removeEventListener('characteristicvaluechanged', got); device.removeEventListener('gattserverdisconnected', gone); if (server.connected) server.disconnect(); };
    read.addEventListener('characteristicvaluechanged', got); device.addEventListener('gattserverdisconnected', gone);
    try { await read.startNotifications(); quiet = setTimeout(() => onEvent({ type: 'quiet' }), QUIET_MS); await send(hello(name, mac)); } catch (e) { close(); throw e; }
    return { name, disconnect: close };
  } catch (e) { if (server.connected) server.disconnect(); throw e; }
}
