import { tl } from '../lib/i18n';
import { useEffect, useMemo, useRef, useState } from 'react';
import { eventDef } from '../services/scrambles';
import { RELAY_LABEL, splitLeg } from '../lib/relay';
import { gigaAlg } from '../services/ownScrambles';
import { applyIvy } from '../cube/ivy';
import { applyN } from '../cube/nxn';
import { CubeView } from '../cube/CubeView';
import { CubeNet } from './CubeNet';
/** Evento do cubing.js (ou id da modalidade) → quebra-cabeça do TwistyPlayer. */
const PUZZLE: Record<string, string> = {
  '222': '2x2x2', '333': '3x3x3', '333bf': '3x3x3', '333fm': '3x3x3', '333oh': '3x3x3', '333mbf': '3x3x3', '444': '4x4x4', '444bf': '4x4x4',
  '555': '5x5x5', '555bf': '5x5x5', '666': '6x6x6', '777': '7x7x7', clock: 'clock', minx: 'megaminx', pyram: 'pyraminx', skewb: 'skewb', sq1: 'square1',
  fto: 'fto', kilominx: 'kilominx', master_tetraminx: 'master_tetraminx', redi_cube: 'redi_cube', baby_fto: 'baby_fto', gigaminx: 'gigaminx', ivy: 'ivy',
};
/** Nome da parte do relay → quebra-cabeça. */
const RELAY = Object.fromEntries(Object.entries(RELAY_LABEL).map(([id, label]) => [label, PUZZLE[id]]));
/** O que desenhar: um quebra-cabeça por parte do relay; no treino de casos, o 3x3. Scrambles em várias linhas (Megaminx) são um só. */
export function drawParts(event: string, scramble: string): { puzzle: string; alg: string }[] {
  const def = eventDef(event), lines = scramble.split('\n').map((l) => l.trim()).filter(Boolean);
  if (Array.isArray(def?.gen)) return lines.map((l) => { const { name, alg } = splitLeg(l); return { puzzle: RELAY[name] ?? '3x3x3', alg }; });
  const gen = def?.train ? '333' : typeof def?.gen === 'string' ? def.gen : event;
  if (def?.size) return [{ puzzle: `${def.size}x${def.size}x${def.size}`, alg: lines.join(' ') }];
  return [{ puzzle: PUZZLE[gen] ?? '3x3x3', alg: def?.own === 'giga' ? gigaAlg(scramble) : lines.join(' ') }];
}
/** Cubos NxN e o Ivy usam o desenho do app, igual ao do Smart Cube; os outros quebra-cabeças, o do cubing.js. */
function Part(p: { puzzle: string; alg: string; height: number | string; onFail(): void; view: '2D' | '3D' }) {
  const n = Number(/^(\d+)x\1x\1$/.exec(p.puzzle)?.[1] ?? 0), state = useMemo(() => (n ? applyN(n, p.alg) : p.puzzle === 'ivy' ? applyIvy(p.alg) : null), [n, p.puzzle, p.alg]);
  if (!state) return <Draw {...p} />;
  return p.view === '3D' ? <CubeView facelets={state} height={p.height} zoom={false} /> : <CubeNet facelets={state} height={p.height} />;
}
/** Um TwistyPlayer, em 2D (planificado) ou 3D (arraste para girar). Import dinâmico, como em services/scrambles.ts: o código com DOM não entra no pacote principal nem no worker. */
function Draw({ puzzle, alg, height, onFail, view }: { puzzle: string; alg: string; height: number | string; onFail(): void; view: '2D' | '3D' }) {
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
  return <div ref={host} className="scr-draw" style={{ height }} aria-label={tl`Desenho do scramble`} />;
}
/** Desenho do estado após o scramble, para qualquer modalidade: 2D por padrão, ou 3D. */
export function ScrambleDraw({ event, scramble, height = 200, view = '2D' }: { event: string; scramble: string; height?: number | string; view?: '2D' | '3D' }) {
  const [failed, setFailed] = useState(false), parts = useMemo(() => drawParts(event, scramble), [event, scramble]);
  if (failed) return <p className="sub">{tl`Não foi possível desenhar o scramble.`}</p>;
  if (parts.length === 1) return <Part {...parts[0]} view={view} height={height} onFail={() => setFailed(true)} />;
  return (<div className="scr-draws">{parts.map((p, i) => <Part key={i} {...p} view={view} height={typeof height === 'number' ? Math.round(height * 0.7) : height} onFail={() => setFailed(true)} />)}</div>);
}
