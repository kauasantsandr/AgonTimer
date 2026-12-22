import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { moveBetween, turnOf } from './facelets';
import { sizeOf } from './nxn';
import { HOME, cubeScene } from './scene';
import { gyro as gyroStore } from './gyro';
import { cubePalette } from './colors';
interface Props { /** estado em facelets, de 2x2 a 7x7 */ facelets: string; height?: number | string; /** zoom pela roda do mouse; desligado em painéis que rolam */ zoom?: boolean; /** segue o giroscópio do Smart Cube conectado */ gyro?: boolean }
/** Desenha em 3D qualquer cubo NxN. Não conhece Bluetooth nem rede: serve ao timer, ao treino e às salas. */
export function CubeView({ facelets, height = 320, zoom = true, gyro = false }: Props) {
  const host = useRef<HTMLDivElement>(null); const api = useRef<{ set(f: string): void } | null>(null); const latest = useRef(facelets); latest.current = facelets; const n = sizeOf(facelets);
  useEffect(() => {
    const el = host.current!; const R = new THREE.WebGLRenderer({ antialias: true, alpha: true }); R.setPixelRatio(Math.min(2, devicePixelRatio)); el.appendChild(R.domElement);
    const S = cubeScene(n), { g, set } = S;
    let { yaw, pit } = HOME, dist = HOME.dist * n, drag = false, px = 0, py = 0, raf = 0;
    // Animação do giro: quando o novo estado é um giro de face do anterior, a camada gira com as cores antigas e só então recolore.
    // Um estado novo no meio da animação a conclui na hora; com "reduzir movimento" no sistema, não anima.
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let shown = latest.current, anim: { angle: number; t0: number; dur: number; next: string } | null = null;
    const end = () => { if (!anim) return; const a = anim; anim = null; S.drop(); set(a.next); };
    const turn = (f: string) => {
      end(); const mv = moveBetween(shown, f), t = mv && turnOf(mv); shown = f;
      if (!t || still.matches || !el.clientWidth) { set(f); paint(); return; }
      S.lift(t.axis); anim = { angle: t.angle, t0: performance.now(), dur: Math.abs(t.angle) > 2 ? 170 : 110, next: f }; paint();
    };
    const step = () => {
      if (!anim) return; const k = Math.min(1, (performance.now() - anim.t0) / anim.dur), e = 1 - (1 - k) ** 3;
      S.spin(anim.angle * e); if (k >= 1) end();
    };
    const draw = () => { raf = 0; step(); S.look(yaw, pit, dist); R.render(S.sc, S.cam); if (anim) paint(); };
    const paint = () => { raf ||= requestAnimationFrame(draw); }; // só redesenha quando algo muda
    api.current = { set: turn }; set(latest.current);
    const size = () => { if (!el.clientWidth || !el.clientHeight) return; R.setSize(el.clientWidth, el.clientHeight); S.aspect(el.clientWidth / el.clientHeight); cancelAnimationFrame(raf); draw(); };
    const unpal = cubePalette.subscribe(() => { end(); set(shown); paint(); });
    const unsub = gyro ? gyroStore.subscribe((q) => { if (q) g.quaternion.set(q.x, q.y, q.z, q.w); else g.quaternion.identity(); paint(); }) : () => {};
    const q0 = gyro && gyroStore.get(); if (q0) g.quaternion.set(q0.x, q0.y, q0.z, q0.w);
    const ro = new ResizeObserver(size); ro.observe(el); size();
    const dn = (e: PointerEvent) => { drag = true; px = e.clientX; py = e.clientY; }, up = () => { drag = false; };
    const mv = (e: PointerEvent) => { if (!drag) return; yaw -= (e.clientX - px) * 0.01; pit = Math.max(-1.4, Math.min(1.4, pit + (e.clientY - py) * 0.01)); px = e.clientX; py = e.clientY; paint(); };
    const wh = (e: WheelEvent) => { e.preventDefault(); dist = Math.max(2.2 * n, Math.min(5 * n, dist + e.deltaY * 0.002 * n)); paint(); };
    el.addEventListener('pointerdown', dn); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('pointermove', mv); if (zoom) el.addEventListener('wheel', wh, { passive: false });
    return () => { unsub(); unpal(); cancelAnimationFrame(raf); raf = -1; ro.disconnect(); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('pointermove', mv); el.removeEventListener('pointerdown', dn); el.removeEventListener('wheel', wh); R.dispose(); S.dispose(); el.removeChild(R.domElement); api.current = null; };
  }, [zoom, gyro, n]);
  useEffect(() => { api.current?.set(facelets); }, [facelets]);
  return <div ref={host} className="cube3d" style={{ height, touchAction: zoom ? 'none' : 'pan-y' }} />;
}
