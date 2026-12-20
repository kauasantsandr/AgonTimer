import { useLayoutEffect, useRef } from 'react';
import type { Core } from './core';
import { fmt } from '../lib/format';
interface P { core: Core; /** texto em repouso: o tempo gravado, com penalidade */ rest: string; hold: number; insp: boolean; inspMs: number }
/** Mostrador. Escreve direto no DOM por rAF, e só enquanto algo muda; parado, exibe exatamente o valor gravado. */
export function TimerDisplay({ core, rest, hold, insp, inspMs }: P) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current!; let raf = 0;
    const put = (text: string, tone = '') => { if (el.textContent !== text) el.textContent = text; if (el.dataset.tone !== tone) el.dataset.tone = tone; };
    const inspection = (now: number) => { const left = inspMs - (now - core.inspAt!); return left >= 0 ? String(Math.ceil(left / 1000)) : left >= -2000 ? '+2' : 'DNF'; };
    const draw = () => {
      const now = performance.now();
      if (core.phase === 'running') put(fmt(Math.max(0, now - core.t0)));
      else if (core.phase === 'inspecting') { const left = inspMs - (now - core.inspAt!); put(inspection(now), left < 3000 ? 'bad' : left < 7000 ? 'warn' : ''); }
      else if (core.phase === 'holding') {
        const ready = core.clock === 'gan' ? core.armed : now - core.holdAt >= hold || (insp && core.inspAt == null);
        put(core.inspAt != null ? inspection(now) : '0.00', ready ? 'ok' : 'bad');
      } else return put(rest);
      raf = requestAnimationFrame(draw);
    };
    draw(); return () => cancelAnimationFrame(raf);
  }, [core, rest, hold, insp, inspMs]);
  return <div id="disp" ref={ref} role="timer" data-phase={core.phase} />;
}
