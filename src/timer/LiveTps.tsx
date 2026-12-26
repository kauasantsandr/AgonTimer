import { tl } from '../lib/i18n';
import { useEffect, useRef } from 'react';
import type { Attempt } from '../hooks/useAttempt';
/** Giros e TPS da solve em andamento. Como o mostrador do timer: desenhado direto no DOM a cada quadro, sem estado React. */
export function LiveTps({ at, className }: { at: Attempt; className: string }) {
  const movesEl = useRef<HTMLElement>(null), tpsEl = useRef<HTMLElement>(null), M = useRef(at); M.current = at;
  useEffect(() => {
    let raf = 0, seen = -1, n = 0;
    const draw = () => {
      const a = M.current, mc = a.training.machine.current; if (mc.length !== seen) { seen = mc.length; n = mc.turns; }
      const s = (performance.now() - a.core.t0) / 1000;
      if (movesEl.current) movesEl.current.textContent = String(n);
      if (tpsEl.current) tpsEl.current.textContent = s > 0.3 ? (n / s).toFixed(2) : '0.00';
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw); return () => cancelAnimationFrame(raf);
  }, []);
  return <dl className={className}><div><dt>TPS</dt><dd ref={tpsEl}>0.00</dd></div><div><dt>{tl`Giros`}</dt><dd ref={movesEl}>0</dd></div></dl>;
}
