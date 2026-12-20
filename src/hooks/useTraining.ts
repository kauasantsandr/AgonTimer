import { useEffect, useReducer, useRef } from 'react';
import { TrainingMachine, type SolveResult } from '../cube/training';
import type { CubeUpdate } from './useSmartCube';
interface P { scramble: string; trainable: boolean; cubeConnected: boolean; facelets: string; onStart(): void; onSolved(r: SolveResult): void; onLost(): void }
/** Segue o cubo: scramble guiado, início e fim da resolução. Não grava nem cronometra: avisa o controlador (useAttempt). */
export function useTraining(p: P) {
  const m = useRef(new TrainingMachine()); const P_ = useRef(p); P_.current = p; const [, tick] = useReducer((x: number) => x + 1, 0);
  const synced = useRef(false); // o scramble pode existir antes do cubo: só vale como base um estado recebido dele (primeiro FACELETS)
  const load = (facelets: string) => { const q = P_.current, on = q.trainable && q.cubeConnected && synced.current; m.current.load(on ? q.scramble : '', on ? facelets : null); tick(); };
  useEffect(() => { load(P_.current.facelets); }, [p.scramble, p.cubeConnected, p.trainable]); // eslint-disable-line
  const onCube = (e: CubeUpdate) => {
    if (e.type === 'disconnect') { const solving = m.current.phase === 'solving'; if (solving) P_.current.onLost(); synced.current = false; m.current.reset(); tick(); return; }
    if (!e.facelets) return;
    let r: SolveResult | null = null;
    if (e.type === 'facelets') { if (!synced.current) { synced.current = true; load(e.facelets); } else r = m.current.onFacelets(e.facelets); }
    else if (e.type === 'move') {
      const before = m.current.phase; r = m.current.onMove(e.move, e.facelets, { cube: e.cubeTs, local: e.localTs });
      if (before === 'ready' && m.current.phase === 'solving') P_.current.onStart();
    }
    tick(); if (r) P_.current.onSolved(r);
  };
  const tr = m.current.tracker;
  return { phase: m.current.phase, tokens: tr?.tokens ?? [], progress: tr?.progress ?? 0, half: !!tr?.half, status: tr?.status ?? 'ok', undo: tr?.undo ?? [], solveMoves: m.current.length,
    machine: m, onCube, /** recomeça o scramble a partir do estado atual do cubo */ rebase: () => load(P_.current.facelets) };
}
export type Training = ReturnType<typeof useTraining>;
