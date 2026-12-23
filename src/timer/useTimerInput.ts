import { useEffect, useRef, type PointerEvent } from 'react';
import type { Attempt } from '../hooks/useAttempt';
import { actionOf, startsWith, stopsWith, type KeyAction, type KeyMode } from './keymap';
export interface Shortcuts { next(): void; prev(): void; plus2(): void; dnf(): void; remove(): void; ok(): void; event(id: string): void; /** atalhos de uma tecla (Ajustes) */ keys: Record<KeyAction, string>; /** teclas que iniciam e param (Ajustes) */ startKey?: KeyMode; stopKey?: KeyMode }
/** Atalhos do csTimer (só as modalidades WCA). Alt+número/letra troca a modalidade, pela tecla física. */
const ALT_EVENT: Record<string, string> = { Digit1: 'sq1', Digit2: '222', Digit3: '333', Digit4: '444', Digit5: '555', Digit6: '666', Digit7: '777', KeyC: 'clock', KeyM: 'minx', KeyP: 'pyram', KeyS: 'skewb' };
const typingIn = (t: EventTarget | null) => { const e = t as HTMLElement | null; return !!e?.matches?.('input:not([type=checkbox]),select,textarea,[contenteditable]'); };
const modal = () => !!document.querySelector('dialog[open]');
/**
 * Teclado e toque → núcleo. O mouse não inicia nem para. As teclas de início e de parada são escolhidas em Ajustes; Esc cancela a preparação e nunca para o tempo.
 * A barra de espaço é sempre do timer, mesmo com um botão focado (Enter continua acionando o botão).
 */
export function useTimerInput(at: Attempt, enabled: boolean, typing: boolean, sc: Shortcuts) {
  const R = useRef({ at, sc, typing }); R.current = { at, sc, typing };
  /** Tecla que começou a preparação: só o soltar dela inicia. */ const held = useRef<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const down = (e: KeyboardEvent) => {
      const { at, sc, typing } = R.current, c = at.ref.current;
      if (modal()) return;
      if (e.ctrlKey || e.altKey || e.metaKey) {
        // Ctrl+1/2/3: sem penalidade, +2, DNF · Ctrl/Alt+Z: apaga o último · Alt+←/→: scramble anterior/próximo
        if (e.metaKey || e.repeat || typingIn(e.target) || c.phase === 'running' || c.phase === 'holding' || c.phase === 'inspecting') return;
        const ctrl = e.ctrlKey && !e.altKey, alt = e.altKey && !e.ctrlKey;
        const f = ctrl && e.code === 'Digit1' ? sc.ok : ctrl && e.code === 'Digit2' ? sc.plus2 : ctrl && e.code === 'Digit3' ? sc.dnf
          : (ctrl || alt) && e.code === 'KeyZ' ? sc.remove : alt && e.code === 'ArrowLeft' ? sc.prev : alt && e.code === 'ArrowRight' ? sc.next
          : alt && ALT_EVENT[e.code] ? () => sc.event(ALT_EVENT[e.code]) : null;
        if (f) { e.preventDefault(); f(); }
        return;
      }
      if (c.phase === 'running' && c.clock === 'manual') { if (/^F\d+$/.test(e.key)) return; e.preventDefault(); if (!e.repeat && stopsWith(e, sc.stopKey)) at.press(e.timeStamp); return; }
      if (e.key === 'Escape') return at.cancel();
      if (typingIn(e.target)) return;
      if (e.key === 'Enter' && (e.target as HTMLElement | null)?.closest?.('button,a,summary')) return;
      if (e.code === 'Space' || (!typing && startsWith(e, sc.startKey))) { e.preventDefault(); if (!e.repeat && !typing && c.phase !== 'holding') { held.current = e.code; at.press(e.timeStamp); } return; }
      if (e.repeat || c.phase === 'running' || c.phase === 'holding' || c.phase === 'inspecting') return;
      const act = actionOf(e.key, sc.keys), f = act ? sc[act] : null;
      if (f) { e.preventDefault(); f(); }
    };
    const up = (e: KeyboardEvent) => { if (e.code === 'Space' && !typingIn(e.target) && !modal()) e.preventDefault(); if (e.code !== held.current) return; held.current = null; R.current.at.release(e.timeStamp); };
    const gone = () => R.current.at.abort(); // a janela perdeu o foco: o soltar da tecla não chegaria
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', gone);
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', gone); gone(); };
  }, [enabled]);
  const own = (e: PointerEvent) => !(e.target as HTMLElement).closest('button,input,select,a,summary,form,[data-free]');
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType === 'mouse') return;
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
