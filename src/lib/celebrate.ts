import { motion } from './motion';
/** Animações de recorde. Desenham numa tela por cima de tudo, sem receber toques, e somem sozinhas ou quando outra solve começa. */
export type PbFx = 'off' | 'confetti' | 'rain' | 'fireworks';
export interface Bit { x: number; y: number; vx: number; vy: number; size: number; rot: number; spin: number; color: number; /** ms até aparecer */ wait: number; round: boolean }
export const FX_MS = 3200, COLORS = ['#7c8cff', '#3ddc97', '#ffc857', '#ff7070', '#4cc9f0', '#f8f9fa'];
/** Partículas de cada animação, numa tela de w por h. As velocidades são em px por segundo. */
export function bits(kind: PbFx, w: number, h: number, rnd: () => number = Math.random): Bit[] {
  const bit = (x: number, y: number, angle: number, speed: number, wait = 0, round = false): Bit => ({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, size: round ? 3 + rnd() * 2 : 6 + rnd() * 6, rot: rnd() * 6.28, spin: (rnd() - 0.5) * 14, color: Math.floor(rnd() * COLORS.length), wait, round });
  const many = (n: number, f: (i: number) => Bit) => Array.from({ length: n }, (_, i) => f(i)), power = Math.min(1100, 420 + h * 0.7);
  if (kind === 'confetti') return [...many(110, () => bit(w / 2, h * 0.45, rnd() * 6.28, power * (0.25 + rnd() * 0.75))), ...many(80, (i) => bit(i % 2 ? w : 0, h * 0.85, -Math.PI / 2 + (i % 2 ? -1 : 1) * (0.25 + rnd() * 0.5), power * (0.8 + rnd() * 0.6), 200))];
  if (kind === 'rain') return many(170, () => bit(rnd() * w, -20, Math.PI / 2, 60 + rnd() * 160, rnd() * 1500));
  if (kind === 'fireworks') return many(6, (i) => i as unknown as Bit).flatMap((_, i) => { const x = w * (0.15 + rnd() * 0.7), y = h * (0.15 + rnd() * 0.35), color = i % COLORS.length; return many(34, (k) => ({ ...bit(x, y, (k / 34) * 6.28, power * (0.35 + rnd() * 0.15), i * 280, true), color })); });
  return [];
}
let end: (() => void) | null = null;
export const stopCelebration = () => end?.();
export function celebrate(kind: PbFx) {
  stopCelebration(); const speed = motion(); if (kind === 'off' || !speed) return; // com as animações desligadas em Aparência, nada se move
  const c = document.createElement('canvas'), g = c.getContext('2d'); if (!g) return;
  const w = innerWidth, h = innerHeight, dpr = Math.min(2, devicePixelRatio || 1), all = bits(kind, w, h); let raf = 0, last = 0, t = 0;
  c.width = w * dpr; c.height = h * dpr; c.setAttribute('aria-hidden', 'true'); c.className = 'fx'; c.setAttribute('popover', 'manual');
  document.documentElement.append(c); // fora do body, que tem zoom
  try { c.showPopover(); } catch { /* sem popover: fica por cima da página, mas atrás de janelas abertas */ }
  end = () => { cancelAnimationFrame(raf); c.remove(); end = null; };
  const draw = (now: number) => {
    const dt = last ? Math.min(40, now - last) / speed : 0, s = dt / 1000; last = now; t += dt; if (t >= FX_MS) return end?.();
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); const fade = Math.min(1, (FX_MS - t) / 700);
    for (const b of all) {
      if (t < b.wait) continue; const drag = Math.exp(-(b.round ? 1.6 : 1.3) * s); b.vx *= drag; b.vy = b.vy * drag + (b.round ? 180 : 620) * s; b.x += b.vx * s; b.y += b.vy * s; b.rot += b.spin * s;
      g.globalAlpha = b.round ? fade * Math.max(0, 1 - (t - b.wait) / 1500) : fade; g.fillStyle = COLORS[b.color];
      if (b.round) { g.beginPath(); g.arc(b.x, b.y, b.size, 0, 6.29); g.fill(); } else { g.save(); g.translate(b.x, b.y); g.rotate(b.rot); g.scale(1, Math.cos(b.rot * 1.7)); g.fillRect(-b.size / 2, -b.size / 3, b.size, b.size * 0.66); g.restore(); }
    }
    raf = requestAnimationFrame(draw);
  };
  raf = requestAnimationFrame(draw);
}
