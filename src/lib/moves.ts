import type { TimedMove } from '../cube/training';
export const encodeMoves = (m: TimedMove[]) => m.map((x) => `${x.m}@${Math.round(x.t)}`).join(' ');
export const decodeMoves = (s?: string): TimedMove[] => (s ? s.split(' ').map((p) => { const [m, t] = p.split('@'); return { m, t: +t }; }) : []);
