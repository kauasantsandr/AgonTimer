import { connectGanTimer, GanTimerState } from 'gan-web-bluetooth';
export type TimerEvent = { type: 'state'; state: 'hands_on' | 'hands_off' | 'get_set' | 'running' | 'idle' | 'finished' | 'disconnect' } | { type: 'stopped'; ms: number }
  | { /** um pacote corrompido foi descartado; a leitura continua */ type: 'invalid' } | { /** a leitura de eventos parou, embora o Bluetooth possa seguir conectado */ type: 'failed'; message: string };
/** Conecta a um GAN Smart Timer / Halo real e emite eventos normalizados. */
export async function connectTimer(onEvent: (e: TimerEvent) => void) {
  if (!navigator.bluetooth) throw new Error('Web Bluetooth indisponível. Use Chrome ou Edge em localhost ou HTTPS.');
  const conn = await connectGanTimer();
  const map: Partial<Record<GanTimerState, Extract<TimerEvent, { type: 'state' }>['state']>> = {
    [GanTimerState.HANDS_ON]: 'hands_on', [GanTimerState.HANDS_OFF]: 'hands_off', [GanTimerState.GET_SET]: 'get_set',
    [GanTimerState.RUNNING]: 'running', [GanTimerState.IDLE]: 'idle', [GanTimerState.FINISHED]: 'finished', [GanTimerState.DISCONNECT]: 'disconnect' };
  // Ao receber um pacote com CRC inválido, a biblioteca (3.0.2) chama error() no próprio Subject, o que o encerra para sempre.
  // Trocar só esse método descarta o pacote ruim e mantém a escuta; protocolo e pacotes válidos não mudam.
  const subject = conn.events$ as unknown as { error?: (reason: unknown) => void };
  if (typeof subject.error === 'function') subject.error = () => onEvent({ type: 'invalid' });
  const sub = conn.events$.subscribe({ error: (reason) => onEvent({ type: 'failed', message: String((reason as Error)?.message ?? reason) }), next: (e) => {
    if (e.state === GanTimerState.STOPPED && e.recordedTime) onEvent({ type: 'stopped', ms: e.recordedTime.asTimestamp });
    else { const s = map[e.state]; if (s) onEvent({ type: 'state', state: s }); }
  } });
  return { disconnect: () => { sub.unsubscribe(); conn.disconnect(); } };
}
