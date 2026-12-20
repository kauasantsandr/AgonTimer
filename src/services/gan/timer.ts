import { connectGanTimer, GanTimerState } from 'gan-web-bluetooth';
export type TimerEvent = { type: 'state'; state: 'hands_on' | 'hands_off' | 'get_set' | 'running' | 'idle' | 'finished' | 'disconnect' } | { type: 'stopped'; ms: number };
/** Conecta a um GAN Smart Timer / Halo real e emite eventos normalizados. */
export async function connectTimer(onEvent: (e: TimerEvent) => void) {
  if (!navigator.bluetooth) throw new Error('Web Bluetooth indisponível. Use Chrome ou Edge em localhost ou HTTPS.');
  const conn = await connectGanTimer();
  const map: Partial<Record<GanTimerState, Extract<TimerEvent, { type: 'state' }>['state']>> = {
    [GanTimerState.HANDS_ON]: 'hands_on', [GanTimerState.HANDS_OFF]: 'hands_off', [GanTimerState.GET_SET]: 'get_set',
    [GanTimerState.RUNNING]: 'running', [GanTimerState.IDLE]: 'idle', [GanTimerState.FINISHED]: 'finished', [GanTimerState.DISCONNECT]: 'disconnect' };
  const sub = conn.events$.subscribe((e) => {
    if (e.state === GanTimerState.STOPPED && e.recordedTime) onEvent({ type: 'stopped', ms: e.recordedTime.asTimestamp });
    else { const s = map[e.state]; if (s) onEvent({ type: 'state', state: s }); }
  });
  return { disconnect: () => { sub.unsubscribe(); conn.disconnect(); } };
}
