import { useEffect, useReducer, useRef, useState } from 'react';
import { TrainingMachine, type SolveResult } from '../cube/training';
import { encodeMoves } from '../lib/moves';
import type { Source } from '../types';
import type { CubeUpdate } from './useSmartCube';
interface P { scramble: string; trainable: boolean; cubeConnected: boolean; facelets: string; timerConnected: boolean; cubeAuto: boolean; manualRunning: { current: boolean }; ganScramble: { current: string | null }; save(t: number, scr: string, src: Source, mv?: string): boolean; advance(): void }
/** Coordena scramble guiado, detecção de solve pelo cubo e gravação (GAN Timer, Smart Cube ou manual) sem duplicar resultados. */
export function useTraining(p: P) {
  const m = useRef(new TrainingMachine()); const P_ = useRef(p); P_.current = p; const [, tick] = useReducer((x: number) => x + 1, 0); const [detected, setDetected] = useState<SolveResult | null>(null);
  const synced = useRef(false); // o scramble pode existir antes do cubo: só vale como base um estado recebido dele (primeiro FACELETS)
  const load = (facelets: string) => { const q = P_.current, on = q.trainable && q.cubeConnected && synced.current; m.current.load(on ? q.scramble : '', on ? facelets : null); setDetected(null); tick(); };
  useEffect(() => { load(P_.current.facelets); }, [p.scramble, p.cubeConnected, p.trainable]); // eslint-disable-line
  const saveCube = (r: SolveResult) => { if (r.ms == null) return; if (P_.current.save(Math.round(r.ms), r.scramble, 'smart-cube', encodeMoves(r.moves))) P_.current.advance(); setDetected(null); };
  const onCube = (e: CubeUpdate) => {
    if (e.type === 'disconnect') { synced.current = false; m.current.reset(); setDetected(null); tick(); return; }
    if (!e.facelets) return;
    if (e.type === 'facelets' && !synced.current) { synced.current = true; load(e.facelets); }
    else if (e.type === 'facelets') { m.current.onFacelets(e.facelets); tick(); }
    else if (e.type === 'move') {
      const r = m.current.onMove(e.move, e.facelets, { cube: e.cubeTs, local: e.localTs }); tick();
      if (r) { if (P_.current.timerConnected) setDetected(r); else if (P_.current.cubeAuto && r.ms != null && !P_.current.manualRunning.current) saveCube(r); else setDetected(r); }
    }
  };
  /** Tempo recebido do GAN Smart Timer: é a medição oficial; os movimentos do cubo são anexados quando houver. */
  const onGanStopped = (ms: number) => {
    const t = m.current, p = P_.current;
    const mv = t.phase === 'solving' || t.phase === 'solved' ? encodeMoves(t.moves) : undefined;
    const scramble = p.ganScramble.current ?? p.scramble; p.ganScramble.current = null;
    if (p.save(ms, scramble, 'gan-timer', mv)) p.advance();
    setDetected(null);
  };
  const tr = m.current.tracker;
  return { phase: m.current.phase, tokens: tr?.tokens ?? [], progress: tr?.progress ?? 0, half: !!tr?.half, status: tr?.status ?? 'ok', undo: tr?.undo ?? [], solveMoves: m.current.moves.length,
    detected, onCube, onGanStopped, saveDetected: () => detected && saveCube(detected), dismiss: () => setDetected(null),
    rebase: () => { m.current.load(P_.current.scramble, P_.current.facelets); tick(); } };
}
export type Training = ReturnType<typeof useTraining>;
