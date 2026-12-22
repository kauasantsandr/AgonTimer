import { useEffect, useRef, type RefObject } from 'react';
import type { Attempt } from '../hooks/useAttempt';
import { STOP_GUARD } from './core';
import { SWIPE_SLACK, SWIPE_START, swipeDir, type SwipeDir } from './swipe';
/**
 * Deslizar o dedo na coluna do Timer (scramble, tempo e rodapé), só no toque e só com o timer parado.
 * O mesmo toque também prepara o início: quando vira gesto, a preparação é desfeita antes de o dedo soltar, então deslizar nunca inicia uma solve.
 * Os ouvintes ficam no elemento pai, nativos: rodam antes dos do React no palco.
 */
export function useSwipe(stage: RefObject<HTMLElement | null>, at: Attempt, act: (d: SwipeDir) => void) {
  const R = useRef({ at, act }); R.current = { at, act };
  useEffect(() => {
    const el = stage.current?.parentElement; if (!el) return;
    let s: { id: number; x: number; y: number; t: number; on: boolean } | null = null;
    const undo = () => { const { at } = R.current; if (at.ref.current.phase === 'inspecting') at.cancel(); else at.abort(); };
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return; if (!e.isPrimary) { s = null; return; }
      const c = R.current.at.ref.current; s = null;
      if ((c.phase !== 'idle' && c.phase !== 'done') || e.timeStamp - c.endAt < STOP_GUARD || document.querySelector('dialog[open]')) return;
      if ((e.target as HTMLElement).closest('button,input,select,textarea,a,summary,form,.side,.tray')) return;
      s = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, on: false };
    };
    const move = (e: PointerEvent) => {
      if (!s || e.pointerId !== s.id || s.on) return;
      if (Math.hypot(e.clientX - s.x, e.clientY - s.y) < SWIPE_SLACK) return;
      if (e.timeStamp - s.t > SWIPE_START) { s = null; return; }
      s.on = true; undo();
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== s?.id) return; move(e); const g = s; s = null; if (!g?.on) return;
      const d = swipeDir(e.clientX - g.x, e.clientY - g.y, e.timeStamp - g.t); if (d) R.current.act(d);
    };
    const gone = () => { s = null; };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', gone);
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', gone); };
  }, [stage]);
}
