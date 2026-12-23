import { useMemo, useState } from 'react';
import { isRelay } from '../services/scrambles';
/** Relay: mostra um cubo por vez. `waiting` segura o timer até a pessoa chegar ao último; depois disso, voltar para conferir não trava de novo. */
export function useLegs<S extends { scramble: string; turn: number; loading: boolean }>(event: string, scr: S) {
  const relay = isRelay(event), legs = useMemo(() => (relay ? scr.scramble.split('\n').filter(Boolean) : []), [relay, scr.scramble]);
  const key = `${event}|${scr.turn}|${scr.scramble}`, [pos, setPos] = useState({ key: '', leg: 0, top: 0 }), now = pos.key === key ? pos : { key, leg: 0, top: 0 }, last = legs.length - 1; // outro scramble, ou o fixo de novo: volta ao primeiro cubo
  return { ...scr, legs, leg: now.leg, /** linha do cubo à vista; null fora do relay */ part: legs[now.leg] ?? null, waiting: relay && (scr.loading || now.top < last),
    goLeg: (d: 1 | -1) => { const leg = Math.min(last, Math.max(0, now.leg + d)); if (last > 0) setPos({ key, leg, top: Math.max(now.top, leg) }); } };
}
