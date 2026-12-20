import { useEffect, useRef, type PointerEvent } from 'react';
import type { Attempt } from '../hooks/useAttempt';
export interface Shortcuts { next(): void; prev(): void; plus2(): void; dnf(): void; remove(): void }
const typingIn = (t: EventTarget | null) => { const e = t as HTMLElement | null; return !!e?.matches?.('input:not([type=checkbox]),select,textarea,[contenteditable]'); };
const modal = () => !!document.querySelector('dialog[open]');
/**
 * Teclado e toque → núcleo. Espaço prepara e inicia; qualquer tecla para; Esc cancela.
 * A barra de espaço é sempre do timer, mesmo com um botão focado (Enter continua acionando o botão).
 */
export function useTimerInput(at: Attempt, enabled: boolean, typing: boolean, sc: Shortcuts) {
  const R = useRef({ at, sc, typing }); R.current = { at, sc, typing };
  useEffect(() => {
    if (!enabled) return;
    const down = (e: KeyboardEvent) => {
      const { at, sc, typing } = R.current, c = at.ref.current;
      if (e.ctrlKey || e.metaKey || e.altKey || modal()) return;
      if (c.phase === 'running' && c.clock === 'manual') { if (/^F\d+$/.test(e.key)) return; e.preventDefault(); if (!e.repeat) at.press(e.timeStamp); return; }
      if (e.key === 'Escape') return at.cancel();
      if (typingIn(e.target)) return;
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat && !typing) at.press(e.timeStamp); return; }
      if (e.repeat || c.phase === 'running' || c.phase === 'holding' || c.phase === 'inspecting') return;
      const k = e.key.toLowerCase(), f = k === 'n' ? sc.next : k === 'b' ? sc.prev : k === 'p' ? sc.plus2 : k === 'd' ? sc.dnf : k === 'delete' ? sc.remove : null;
      if (f) { e.preventDefault(); f(); }
    };
    const up = (e: KeyboardEvent) => { if (e.code !== 'Space') return; if (!typingIn(e.target) && !modal()) e.preventDefault(); R.current.at.release(e.timeStamp); };
    const gone = () => R.current.at.abort(); // a janela perdeu o foco: o soltar da tecla não chegaria
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', gone);
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', gone); gone(); };
  }, [enabled]);
  const own = (e: PointerEvent) => !(e.target as HTMLElement).closest('button,input,select,a,summary,form,[data-free]');
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      const running = at.ref.current.phase === 'running'; if (e.button !== 0 || (!running && (typing || !own(e)))) return;
      // A captura garante o "soltar" mesmo fora da área.
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ponteiro já liberado */ }
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      at.press(e.timeStamp);
    },
    onPointerUp: (e: PointerEvent) => at.release(e.timeStamp),
    onPointerCancel: () => at.abort(),
  };
}
