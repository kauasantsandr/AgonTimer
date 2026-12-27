import type { Solve } from '../types';
import type { TimedMove } from './training';
import { FACES, merge, type Analysis } from './cfop';
import { holdQuat } from './hold';
import type { Quat } from './gyro';
import { angle, decodeTrack, poseAt, slerp } from './gyroTrack';
import { ROTS, SEEN, nearest, rotation } from './rots';
import { guessRots } from './guess';
import { steady } from './steady';
/**
 * Como o cubo estava virado durante a solve, só para mostrar (replay, GIF e texto). Os giros gravados não mudam.
 * Ordem: giroscópio, se a solve tem; senão, a previsão experimental, se ligada e com confiança; senão, a convencional (cruz embaixo).
 */
export type OrientKind = 'gyro' | 'guess' | 'fixed';
export interface Orientation { kind: OrientKind; /** uma das 24 posições (índice em ROTS) em cada giro */ rots: number[]; at(t: number): Quat }
/** Só troca de posição depois de passar bem do meio do caminho: o cubo inclinado na mão não vira uma sequência de rotações. */
const SWITCH = (55 * Math.PI) / 180;
function snap(qs: Quat[]): number[] { let cur = -1; return qs.map((q) => (cur < 0 || angle(q, ROTS[cur].q) > SWITCH ? (cur = nearest(q)) : cur)); }
/** Na previsão, a rotação acontece no intervalo entre dois giros e termina pouco antes do segundo. */
const TURN = 90, ROTATE = 350;
function stepwise(rots: number[], moves: TimedMove[]): (t: number) => Quat {
  const cuts = rots.flatMap((r, i) => { if (!i || r === rots[i - 1]) return []; const a = moves[i - 1].t, b = moves[i].t, to = b - Math.min(TURN, (b - a) / 2); return [{ from: Math.max(a, to - ROTATE), to, a: ROTS[rots[i - 1]].q, b: ROTS[r].q }]; });
  return (t) => { let q = ROTS[rots[0] ?? 0].q; for (const c of cuts) { if (t <= c.from) break; if (t < c.to) { const k = (t - c.from) / (c.to - c.from); return slerp(c.a, c.b, k * k * (3 - 2 * k)); } q = c.b; } return q; };
}
/** A convencional: a cruz embaixo, parada. */
export function fixedOrientation(moves: TimedMove[], a: Analysis): Orientation { const hold = holdQuat(a.cross), r = nearest(hold); return { kind: 'fixed', rots: moves.map(() => r), at: () => hold }; }
/** `smooth`: giroscópio nivelado e sem o tremor da mão (steady.ts); senão, como foi medido. */
export function orientationOf(solve: Pick<Solve, 'gy'>, moves: TimedMove[], a: Analysis, guess: boolean, smooth = true): Orientation {
  const track = decodeTrack(solve.gy); if (track.length && smooth) return { kind: 'gyro', ...steady(track, moves, a) }; if (track.length) return { kind: 'gyro', rots: snap(moves.map((m) => poseAt(track, m.t))), at: (t) => poseAt(track, t) };
  const rots = guess ? guessRots(moves, a) : null; if (rots) return { kind: 'guess', rots, at: stepwise(rots, moves) };
  return fixedOrientation(moves, a);
}
/** Nome de cada giro como a pessoa o viu. */
export const seenMoves = (moves: TimedMove[], rots: number[]): string[] => moves.map((m, i) => SEEN[rots[i]][FACES.indexOf(m.m[0])] + m.m.slice(1));
/** Os giros de `from` a `to`, juntados (R R = R2), com as rotações entre eles. A de antes do 1º giro da solve não entra. */
export function seenAlg(moves: TimedMove[], rots: number[], from: number, to: number): string[] {
  const names = seenMoves(moves, rots), out: string[] = []; let run: string[] = [];
  for (let i = from; i < to; i++) { const r = i ? rotation(rots[i - 1], rots[i]) : []; if (r.length) { out.push(...merge(run), ...r); run = []; } run.push(names[i]); }
  return [...out, ...merge(run)];
}
