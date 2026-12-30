import { SOLVED, applyMove, rebase } from '../../cube/facelets';
import { validFacelets } from '../../cube/judge';
import type { CubeEvent } from '../gan/normalize';
/**
 * Estado de um cubo que não sabe "marcar como resolvido" sozinho. `raw`: o que o cubo diz; `own`: o que o app mostra.
 * Os dois só diferem depois de `reset`: `zero` é o que o cubo dizia naquele momento, e continua valendo mesmo que giros se percam.
 */
export class Mirror {
  raw: string | null = null; own: string | null = null; private zero: string | null = null; serial = 0;
  constructor(private emit: (e: CubeEvent) => void) {}
  /** Estado informado pelo cubo. false: impossível, não é aceito. */
  state(f: string, serial: number): boolean { if (!validFacelets(f)) return false; this.raw = f; this.own = (this.zero && rebase(f, this.zero)) ?? f; this.serial = serial & 255; this.send(); return true; }
  move(move: string, serial: number, cubeTs: number | null, localTs: number | null) {
    this.raw = this.raw && applyMove(this.raw, move); this.own = this.own && applyMove(this.own, move); this.serial = serial & 255;
    this.emit({ type: 'move', move, serial: this.serial, cubeTs, localTs, at: performance.now() });
  }
  private late: ReturnType<typeof setTimeout> | undefined;
  /**
   * Pedido de estado num cubo que só avisa quando gira. O último giro pode ainda estar chegando pelo Bluetooth: fora do resolvido,
   * espera até `ms` por ele antes de responder. O prazo fica abaixo do da conferência final (VERDICT_MS, em useAttempt).
   */
  settle(ms = 1000) {
    clearTimeout(this.late); const end = performance.now() + ms;
    const look = () => { if (this.own === SOLVED || performance.now() >= end) this.send(); else this.late = setTimeout(look, 30); };
    this.late = setTimeout(look);
  }
  /** Desconectado: não responde mais. */ stop() { clearTimeout(this.late); }
  /** Giros se perderam: só o próximo estado do cubo vale. */ lost() { this.raw = this.own = null; }
  send() { if (this.own) this.emit({ type: 'facelets', facelets: this.own, serial: this.serial, at: performance.now() }); }
  reset() { this.zero = this.raw; this.own = SOLVED; }
}
export const bytesOf = (v: DataView) => Array.from(new Uint8Array(v.buffer, v.byteOffset, v.byteLength));
export const macBytes = (mac: string) => mac.split(':').map((x) => parseInt(x, 16));
/** Escuta uma característica e escreve uma mensagem por vez: o navegador recusa escritas simultâneas. */
export async function channel(device: BluetoothDevice, service: string, read: string[], write: string | null, onData: (b: number[], uuid: string) => void, onGone: () => void) {
  const server = await device.gatt!.connect(); let open = true, queue: Promise<unknown> = Promise.resolve(); const off: (() => void)[] = [];
  const close = () => { if (!open) return; open = false; off.forEach((f) => f()); if (server.connected) server.disconnect(); };
  const gone = () => { if (open) { close(); onGone(); } }; device.addEventListener('gattserverdisconnected', gone); off.push(() => device.removeEventListener('gattserverdisconnected', gone));
  try {
    const s = await server.getPrimaryService(service), out = write ? await s.getCharacteristic(write) : null;
    for (const uuid of read) { const c = await s.getCharacteristic(uuid), on = () => { if (open && c.value) onData(bytesOf(c.value), uuid); }; c.addEventListener('characteristicvaluechanged', on); off.push(() => c.removeEventListener('characteristicvaluechanged', on)); await c.startNotifications(); }
    return { close, write(b: ArrayLike<number>) { const p = queue.then(() => out!.writeValue(Uint8Array.from(b) as BufferSource)); queue = p.catch(() => {}); return p; } };
  } catch (e) { close(); throw e; }
}
/** Resolve quando o cubo responde com um estado válido; null se ele não responde a tempo (endereço errado). */
export function answer(ms: number) { let ok!: (x: boolean) => void; const p = new Promise<boolean>((r) => { ok = r; }); const t = setTimeout(() => ok(false), ms); return { got: () => { clearTimeout(t); ok(true); }, wait: p }; }
