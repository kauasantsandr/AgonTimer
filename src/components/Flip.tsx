import { Component, type ReactNode } from 'react';
import { motion } from '../lib/motion';
type Boxes = Map<string, DOMRect>;
const measure = (ids: string[]): Boxes => new Map(ids.flatMap((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r?.height ? [[s, r] as const] : []; }));
/** Quando `on` muda, leva cada item (seletor CSS) da posição e do tamanho antigos aos novos, em vez de saltar. Classe: só ela mede antes da mudança. */
export class Flip extends Component<{ on: string; items: string[]; /** duração */ ms?: number; children?: ReactNode }> {
  getSnapshotBeforeUpdate(p: { on: string }): Boxes | null { return p.on !== this.props.on && motion() ? measure(this.props.items) : null; }
  componentDidUpdate(_p: unknown, _s: unknown, old: Boxes | null) {
    if (!old) return; const now = measure(this.props.items);
    for (const [s, b] of now) {
      const a = old.get(s), el = document.querySelector<HTMLElement>(s); if (!a || !el) continue;
      const z = el.currentCSSZoom ?? 1, dx = (a.x + a.width / 2 - b.x - b.width / 2) / z, dy = (a.y + a.height / 2 - b.y - b.height / 2) / z, k = a.height / b.height;
      el.animate([{ transform: `translate(${dx}px,${dy}px) scale(${k})` }, { transform: 'none' }], { duration: (this.props.ms ?? 720) * motion(), easing: 'cubic-bezier(.22,1,.36,1)' });
    }
  }
  render() { return this.props.children ?? null; }
}
