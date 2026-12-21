import { useEffect, useRef, useState } from 'react';
/** Modalidade WCA → quebra-cabeça do cubing.js. */
const PUZZLE: Record<string, string> = {
  '222': '2x2x2', '333': '3x3x3', '333bf': '3x3x3', '333fm': '3x3x3', '333oh': '3x3x3', '333mbf': '3x3x3', '444': '4x4x4', '444bf': '4x4x4',
  '555': '5x5x5', '555bf': '5x5x5', '666': '6x6x6', '777': '7x7x7', clock: 'clock', minx: 'megaminx', pyram: 'pyraminx', skewb: 'skewb', sq1: 'square1',
};
/**
 * Desenho 2D do estado após o scramble, para qualquer modalidade (TwistyPlayer do cubing.js).
 * Import dinâmico, como em services/scrambles.ts: o código com DOM não entra no pacote principal nem no worker de scrambles.
 */
export function ScrambleDraw({ event, scramble, height = 200 }: { event: string; scramble: string; height?: number }) {
  const host = useRef<HTMLDivElement>(null); const [failed, setFailed] = useState(false);
  // Multi-Blind traz vários scrambles, um por linha: desenha o primeiro.
  const alg = scramble.split('\n')[0].replace(/^\s*\d+\)\s*/, '').trim(), puzzle = PUZZLE[event] ?? '3x3x3';
  // Um elemento novo a cada scramble: trocar as propriedades de um já montado não redesenha.
  useEffect(() => {
    let dead = false, el: HTMLElement | null = null;
    import('cubing/twisty').then(() => {
      if (dead || !host.current) return;
      el = document.createElement('twisty-player');
      for (const [k, v] of Object.entries({ puzzle, visualization: '2D', 'experimental-setup-alg': alg, 'control-panel': 'none', background: 'none' })) el.setAttribute(k, v);
      el.style.width = '100%'; el.style.height = '100%'; host.current.replaceChildren(el);
    }).catch(() => setFailed(true));
    return () => { dead = true; el?.remove(); };
  }, [alg, puzzle]);
  if (failed) return <p className="sub">Não foi possível desenhar o scramble.</p>;
  return <div ref={host} className="scr-draw" style={{ height }} aria-label="Desenho do scramble" />;
}
