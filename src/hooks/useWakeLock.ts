import { useEffect } from 'react';
/**
 * Mantém a tela acesa enquanto `on`. O navegador solta a trava sozinho quando a página sai da frente, então ela é pedida de novo na volta.
 * O pedido pode ser recusado (economia de bateria, ou navegador que exige um toque antes): o próximo toque tenta de novo. Sem suporte, nada muda.
 */
export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return;
    let lock: WakeLockSentinel | null = null, asking = false, dead = false;
    const ask = async () => {
      if (asking || dead || (lock && !lock.released) || document.visibilityState !== 'visible') return;
      asking = true;
      try { const l = await navigator.wakeLock.request('screen'); if (dead) void l.release(); else lock = l; } catch { /* recusado: fica para o próximo toque */ }
      asking = false;
    };
    void ask(); document.addEventListener('visibilitychange', ask); addEventListener('pointerdown', ask);
    return () => { dead = true; document.removeEventListener('visibilitychange', ask); removeEventListener('pointerdown', ask); void lock?.release(); };
  }, [on]);
}
