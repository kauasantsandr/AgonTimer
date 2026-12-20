import { useEffect, useReducer, useRef } from 'react';
import { TrainingMachine } from '../cube/training';
import type { CubeUpdate } from './useSmartCube';
interface P { scramble: string; trainable: boolean; cubeConnected: boolean; facelets: string; /** Cubo Smart: o solve só começa quando o timer inicia */ gated: boolean }
/** Segue o cubo: scramble guiado e movimentos do solve. Não grava nem cronometra: isso é do controlador (useAttempt). */
export function useTraining(p: P) {
  const m = useRef(new TrainingMachine()); const P_ = useRef(p); P_.current = p; const [, tick] = useReducer((x: number) => x + 1, 0);
  m.current.gated = p.gated;
  const synced = useRef(false); // o scramble pode existir antes do cubo: só vale como base um estado recebido dele (primeiro FACELETS)
  const load = (facelets: string) => { const q = P_.current, on = q.trainable && q.cubeConnected && synced.current; m.current.load(on ? q.scramble : '', on ? facelets : null); tick(); };
  useEffect(() => { load(P_.current.facelets); }, [p.scramble, p.cubeConnected, p.trainable]); // eslint-disable-line
  const onCube = (e: CubeUpdate) => {
    if (e.type === 'disconnect') { synced.current = false; m.current.reset(); tick(); return; }
    if (!e.facelets) return;
    if (e.type === 'facelets') { if (!synced.current) { synced.current = true; load(e.facelets); } else m.current.onFacelets(e.facelets); }
    else if (e.type === 'move') m.current.onMove(e.move, e.facelets, { cube: e.cubeTs, local: e.localTs });
    tick();
  };
  const tr = m.current.tracker;
  return { phase: m.current.phase, tokens: tr?.tokens ?? [], progress: tr?.progress ?? 0, half: !!tr?.half, status: tr?.status ?? 'ok', undo: tr?.undo ?? [], solveMoves: m.current.length,
    machine: m, onCube,
    /** O timer iniciou: os próximos giros são do solve. */ start: () => { if (m.current.start()) tick(); },
    /** A largada foi desfeita: volta a esperar, ou recomeça o scramble se o cubo já foi girado. */ unstart: () => { if (m.current.unstart()) tick(); else load(P_.current.facelets); },
    /** recomeça o scramble a partir do estado atual do cubo */ rebase: () => load(P_.current.facelets) };
}
export type Training = ReturnType<typeof useTraining>;
