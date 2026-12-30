import { tl } from '../../lib/i18n';
import { connectGanTimer, GanTimerState } from 'gan-web-bluetooth';
import { QIYI_COMPANY, QIYI_SERVICE, isQiyi } from '../qiyi/protocol';
import { connectQiyi } from '../qiyi/timer';
import { bluetoothError } from './bluetooth';
export type TimerEvent = { type: 'state'; state: 'hands_on' | 'hands_off' | 'get_set' | 'running' | 'idle' | 'finished' | 'disconnect' } | { type: 'stopped'; ms: number }
  | { /** um pacote corrompido foi descartado; a leitura continua */ type: 'invalid' } | { /** a leitura de eventos parou, embora o Bluetooth possa seguir conectado */ type: 'failed'; message: string } | { /** conectou, mas o timer ainda não mandou nada (QiYi) */ type: 'quiet' };
/** O tempo lido do timer depois de perder o pacote final só vale se for compatível com a duração vista pelo navegador
 *  (do pacote RUNNING até o estado seguinte): no máximo 1 s a mais, por atraso do Bluetooth, e até 3 s a menos. */
export const recoveredTimeFits = (ms: number, elapsed: number) => ms > 0 && ms <= elapsed + 1000 && ms >= elapsed - 3000;
/** Conecta a um Smart Timer real, da GAN ou da QiYi, e emite eventos normalizados. Um seletor só: a marca sai do aparelho escolhido. */
export async function connectTimer(onEvent: (e: TimerEvent) => void) {
  if (!navigator.bluetooth) throw new Error(tl`Web Bluetooth indisponível. Use Chrome ou Edge em localhost ou HTTPS.`);
  // A biblioteca não expõe o nome do aparelho: ele é lido do aparelho escolhido no seletor.
  const bt = navigator.bluetooth as Bluetooth & { requestDevice: (o?: RequestDeviceOptions) => Promise<BluetoothDevice> };
  const own = Object.prototype.hasOwnProperty.call(bt, 'requestDevice'), original = bt.requestDevice; let name = '';
  let qiyi: BluetoothDevice | null = null;
  bt.requestDevice = async (o?: RequestDeviceOptions) => {
    const f = o as { filters?: BluetoothLEScanFilter[]; optionalServices?: BluetoothServiceUUID[] } | undefined;
    const d = await original.call(bt, { ...f, filters: [...(f?.filters ?? []), { namePrefix: 'QY-Timer' }, { namePrefix: 'QY-Adapter' }], optionalServices: [...(f?.optionalServices ?? []), QIYI_SERVICE], optionalManufacturerData: [QIYI_COMPANY] } as RequestDeviceOptions);
    name = d.name ?? ''; if (isQiyi(name)) { qiyi = d; throw new Error('qiyi'); } return d; // o erro só tira a biblioteca da GAN do caminho
  };
  let conn: Awaited<ReturnType<typeof connectGanTimer>>;
  try { conn = await connectGanTimer(); } catch (e) { if (qiyi) return connectQiyi(qiyi, onEvent); throw bluetoothError(e); } finally { if (own) bt.requestDevice = original; else delete (bt as Partial<typeof bt>).requestDevice; }
  const map: Partial<Record<GanTimerState, Extract<TimerEvent, { type: 'state' }>['state']>> = {
    [GanTimerState.HANDS_ON]: 'hands_on', [GanTimerState.HANDS_OFF]: 'hands_off', [GanTimerState.GET_SET]: 'get_set',
    [GanTimerState.RUNNING]: 'running', [GanTimerState.IDLE]: 'idle', [GanTimerState.FINISHED]: 'finished', [GanTimerState.DISCONNECT]: 'disconnect' };
  // Ao receber um pacote com CRC inválido, a biblioteca (3.0.2) chama error() no próprio Subject, o que o encerra para sempre.
  // Trocar só esse método descarta o pacote ruim e mantém a escuta; protocolo e pacotes válidos não mudam.
  const subject = conn.events$ as unknown as { error?: (reason: unknown) => void };
  if (typeof subject.error === 'function') subject.error = () => onEvent({ type: 'invalid' });
  // Tempo final perdido: se o pacote STOPPED não chegou (corrompido), o próximo estado é segurado enquanto o tempo é lido
  // do próprio timer (getRecordedTimes). Só vale se bater com quanto o solve durou no relógio do navegador.
  let runAt: number | null = null, held: TimerEvent[] | null = null;
  const emit = (e: TimerEvent) => { if (held) held.push(e); else onEvent(e); };
  const recover = (next: TimerEvent, elapsed: number) => {
    held = [next];
    void conn.getRecordedTimes().then((r) => r.displayTime.asTimestamp, () => null).then((ms) => {
      const q = held ?? []; held = null;
      if (ms != null && recoveredTimeFits(ms, elapsed)) onEvent({ type: 'stopped', ms });
      q.forEach(onEvent);
    });
  };
  const sub = conn.events$.subscribe({ error: (reason) => emit({ type: 'failed', message: String((reason as Error)?.message ?? reason) }), next: (e) => {
    if (e.state === GanTimerState.STOPPED && e.recordedTime) { runAt = null; emit({ type: 'stopped', ms: e.recordedTime.asTimestamp }); return; }
    const s = map[e.state]; if (!s) return;
    const ev: TimerEvent = { type: 'state', state: s };
    if (s === 'running') { runAt = performance.now(); emit(ev); return; }
    if (runAt != null && s !== 'disconnect' && !held) { const elapsed = performance.now() - runAt; runAt = null; recover(ev, elapsed); return; }
    runAt = null; emit(ev);
  } });
  return { name, disconnect: () => { sub.unsubscribe(); conn.disconnect(); } };
}
