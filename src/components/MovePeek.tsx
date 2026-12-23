import { tl } from '../lib/i18n';
import { useState, type PointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../store/AppStore';
import { CubeView } from '../cube/CubeView';
import { CubeNet } from './CubeNet';
import { ScrambleDraw } from './ScrambleDraw';
/** O que mostrar: o scramble até o movimento, ou o estado já calculado (Smart Cube). */
export type Peek = { event: string; upTo: string } | { facelets: string };
const W = 220, H = 176;
/** Mouse em cima de um movimento do scramble: o cubo até aquele ponto. Só com mouse; no toque, o dedo é do timer. */
export function useMovePeek(): { over(p: () => Peek | null): { onPointerEnter(e: PointerEvent<HTMLElement>): void }; leave(): void; el: ReactNode } {
  const { set } = useApp(), [now, setNow] = useState<{ p: Peek; x: number; y: number } | null>(null), view = set.draw3d ? '3D' : '2D';
  const over = (get: () => Peek | null) => ({ onPointerEnter: (e: PointerEvent<HTMLElement>) => {
    const p = e.pointerType === 'mouse' ? get() : null; if (!p) return;
    // vai para o body, com position: fixed: a área do scramble rola e cortaria a janelinha. `zoom` é o tamanho escolhido em Ajustes.
    const r = e.currentTarget.getBoundingClientRect(), box = e.currentTarget.closest('.scr')?.getBoundingClientRect() ?? r, z = e.currentTarget.currentCSSZoom ?? 1, x = (r.x + r.width / 2) / z - W / 2;
    setNow({ p, x: Math.max(8, Math.min(innerWidth / z - W - 8, x)), y: Math.min(box.bottom, innerHeight - (H + 16) * z) / z + 8 }); // abaixo do scramble inteiro, para não cobrir os movimentos seguintes
  } });
  const el = now && createPortal(<div className="peek-move" role="img" aria-label={tl`Cubo até este movimento`} style={{ left: now.x, top: now.y, width: W, height: H }}>
    {'facelets' in now.p ? (view === '3D' ? <CubeView facelets={now.p.facelets} height={H - 20} zoom={false} /> : <CubeNet facelets={now.p.facelets} height={H - 20} />) : <ScrambleDraw event={now.p.event} scramble={now.p.upTo} height={H - 20} view={view} />}
  </div>, document.body);
  return { over, leave: () => setNow(null), el };
}
