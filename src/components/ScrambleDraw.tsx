import { useEffect, useMemo, useRef, useState } from 'react';
import { eventDef } from '../services/scrambles';
/** Evento do cubing.js (ou id da modalidade) → quebra-cabeça do TwistyPlayer. */
const PUZZLE: Record<string, string> = {
  '222': '2x2x2', '333': '3x3x3', '333bf': '3x3x3', '333fm': '3x3x3', '333oh': '3x3x3', '333mbf': '3x3x3', '444': '4x4x4', '444bf': '4x4x4',
  '555': '5x5x5', '555bf': '5x5x5', '666': '6x6x6', '777': '7x7x7', clock: 'clock', minx: 'megaminx', pyram: 'pyraminx', skewb: 'skewb', sq1: 'square1',
  fto: 'fto', kilominx: 'kilominx', master_tetraminx: 'master_tetraminx', redi_cube: 'redi_cube', baby_fto: 'baby_fto',
};
const RELAY: Record<string, string> = { '2x2': '2x2x2', '3x3': '3x3x3', '4x4': '4x4x4' };
/** O que desenhar: um quebra-cabeça por parte do relay; no treino de casos, o 3x3. Scrambles em várias linhas (Megaminx) são um só. */
export function drawParts(event: string, scramble: string): { puzzle: string; alg: string }[] {
  const def = eventDef(event), lines = scramble.split('\n').map((l) => l.trim()).filter(Boolean);
  if (Array.isArray(def?.gen)) return lines.map((l) => { const m = /^([^:]+):\s*(.*)$/.exec(l); return { puzzle: RELAY[m?.[1] ?? ''] ?? '3x3x3', alg: m?.[2] ?? l }; });
  const gen = def?.train ? '333' : typeof def?.gen === 'string' ? def.gen : event;
  return [{ puzzle: PUZZLE[gen] ?? '3x3x3', alg: lines.join(' ') }];
}
/** Um TwistyPlayer, em 2D (planificado) ou 3D (arraste para girar). Import dinâmico, como em services/scrambles.ts: o código com DOM não entra no pacote principal nem no worker. */
function Draw({ puzzle, alg, height, onFail, view }: { puzzle: string; alg: string; height: number; onFail(): void; view: '2D' | '3D' }) {
  const host = useRef<HTMLDivElement>(null);
  // Um elemento novo a cada scramble: trocar as propriedades de um já montado não redesenha.
  useEffect(() => {
    let dead = false, el: HTMLElement | null = null;
    import('cubing/twisty').then(() => {
      if (dead || !host.current) return;
      el = document.createElement('twisty-player');
      for (const [k, v] of Object.entries({ puzzle, visualization: view, 'experimental-setup-alg': alg, 'control-panel': 'none', background: 'none' })) el.setAttribute(k, v);
      el.style.width = '100%'; el.style.height = '100%'; host.current.replaceChildren(el);
    }).catch(onFail);
    return () => { dead = true; el?.remove(); };
  }, [alg, puzzle, view]); // eslint-disable-line
  return <div ref={host} className="scr-draw" style={{ height }} aria-label="Desenho do scramble" />;
}
/** Desenho do estado após o scramble, para qualquer modalidade: 2D por padrão, ou 3D. */
export function ScrambleDraw({ event, scramble, height = 200, view = '2D' }: { event: string; scramble: string; height?: number; view?: '2D' | '3D' }) {
  const [failed, setFailed] = useState(false), parts = useMemo(() => drawParts(event, scramble), [event, scramble]);
  if (failed) return <p className="sub">Não foi possível desenhar o scramble.</p>;
  if (parts.length === 1) return <Draw {...parts[0]} view={view} height={height} onFail={() => setFailed(true)} />;
  return (<div className="scr-draws">{parts.map((p, i) => <Draw key={i} {...p} view={view} height={Math.round(height * 0.7)} onFail={() => setFailed(true)} />)}</div>);
}
