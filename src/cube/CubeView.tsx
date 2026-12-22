import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { STICKERS, moveBetween, turnOf } from './facelets';
import { gyro as gyroStore } from './gyro';
import { cubePalette } from './colors';
/** Cor da face no esquema escolhido em Ajustes (padrão: ocidental). */
const col = (f: string) => { const c = (cubePalette.get() as Record<string, string>)[f]; return c ? parseInt(c.slice(1), 16) : 0x555555; };
const FACE_MAT = (n: number[]) => (n[0] === 1 ? 0 : n[0] === -1 ? 1 : n[1] === 1 ? 2 : n[1] === -1 ? 3 : n[2] === 1 ? 4 : 5);
interface Props { facelets: string; height?: number; /** zoom pela roda do mouse; desligado em painéis que rolam */ zoom?: boolean; /** segue o giroscópio do Smart Cube conectado */ gyro?: boolean }
/** Renderiza qualquer estado padronizado (54 facelets). Não conhece Bluetooth nem rede: serve ao timer local e às Online Battles. */
export function CubeView({ facelets, height = 320, zoom = true, gyro = false }: Props) {
  const host = useRef<HTMLDivElement>(null); const api = useRef<{ set(f: string): void } | null>(null); const latest = useRef(facelets); latest.current = facelets;
  useEffect(() => {
    const el = host.current!; const R = new THREE.WebGLRenderer({ antialias: true, alpha: true }); R.setPixelRatio(devicePixelRatio); el.appendChild(R.domElement);
    const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, 0.1, 50), g = new THREE.Group(); sc.add(g);
    const mats = new Map<string, THREE.MeshBasicMaterial[]>();
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      const m = Array.from({ length: 6 }, () => new THREE.MeshBasicMaterial({ color: 0x0d0d0f }));
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.94, 0.94), m); mesh.position.set(x, y, z); g.add(mesh); mats.set([x, y, z].join(','), m);
    }
    const set = (f: string) => STICKERS.forEach((s, i) => mats.get(s.pos.join(','))![FACE_MAT(s.normal)].color.setHex(col(f[i])));
    
    let yaw = -0.6, pit = 0.5, dist = 7.5, drag = false, px = 0, py = 0, raf = 0;
    // Animação do giro: quando o novo estado é um giro de face do anterior, a camada gira com as cores antigas e só então recolore.
    // Um estado novo no meio da animação a conclui na hora; com "reduzir movimento" no sistema, não anima.
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let shown = latest.current, anim: { pivot: THREE.Group; axis: THREE.Vector3; angle: number; t0: number; dur: number; next: string } | null = null;
    const end = () => {
      if (!anim) return; const a = anim; anim = null;
      for (const m of [...a.pivot.children]) { a.pivot.remove(m); g.add(m); } g.remove(a.pivot); set(a.next);
    };
    const turn = (f: string) => {
      end(); const mv = moveBetween(shown, f), t = mv && turnOf(mv); shown = f;
      if (!t || still.matches || !el.clientWidth) { set(f); paint(); return; }
      const axis = new THREE.Vector3(...t.axis), pivot = new THREE.Group(); g.add(pivot);
      for (const m of [...g.children]) if (m !== pivot && m.position.dot(axis) > 0.5) { g.remove(m); pivot.add(m); }
      anim = { pivot, axis, angle: t.angle, t0: performance.now(), dur: Math.abs(t.angle) > 2 ? 170 : 110, next: f }; paint();
    };
    const step = () => {
      if (!anim) return; const k = Math.min(1, (performance.now() - anim.t0) / anim.dur), e = 1 - (1 - k) ** 3;
      anim.pivot.setRotationFromAxisAngle(anim.axis, anim.angle * e); if (k >= 1) end();
    };
    const draw = () => { raf = 0; step(); cam.position.set(dist * Math.sin(yaw) * Math.cos(pit), dist * Math.sin(pit), dist * Math.cos(yaw) * Math.cos(pit)); cam.lookAt(0, 0, 0); R.render(sc, cam); if (anim) paint(); };
    const paint = () => { raf ||= requestAnimationFrame(draw); }; // só redesenha quando algo muda
    api.current = { set: turn }; set(latest.current);
    const size = () => { if (!el.clientWidth || !el.clientHeight) return; R.setSize(el.clientWidth, el.clientHeight); cam.aspect = el.clientWidth / el.clientHeight; cam.updateProjectionMatrix(); cancelAnimationFrame(raf); draw(); };
    const unpal = cubePalette.subscribe(() => { end(); set(shown); paint(); });
    const unsub = gyro ? gyroStore.subscribe((q) => { if (q) g.quaternion.set(q.x, q.y, q.z, q.w); else g.quaternion.identity(); paint(); }) : () => {};
    const q0 = gyro && gyroStore.get(); if (q0) g.quaternion.set(q0.x, q0.y, q0.z, q0.w);
    const ro = new ResizeObserver(size); ro.observe(el); size();
    const dn = (e: PointerEvent) => { drag = true; px = e.clientX; py = e.clientY; }, up = () => { drag = false; };
    const mv = (e: PointerEvent) => { if (!drag) return; yaw += (e.clientX - px) * 0.01; pit = Math.max(-1.4, Math.min(1.4, pit + (e.clientY - py) * 0.01)); px = e.clientX; py = e.clientY; paint(); };
    const wh = (e: WheelEvent) => { e.preventDefault(); dist = Math.max(5, Math.min(14, dist + e.deltaY * 0.006)); paint(); };
    el.addEventListener('pointerdown', dn); addEventListener('pointerup', up); addEventListener('pointercancel', up); el.addEventListener('pointermove', mv); if (zoom) el.addEventListener('wheel', wh, { passive: false });
    return () => { unsub(); unpal(); cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.removeEventListener('pointerdown', dn); el.removeEventListener('pointermove', mv); el.removeEventListener('wheel', wh); R.dispose(); g.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); [m.material].flat().forEach((x) => x?.dispose()); }); el.removeChild(R.domElement); api.current = null; };
  }, [zoom, gyro]);
  useEffect(() => { api.current?.set(facelets); }, [facelets]);
  return <div ref={host} className="cube3d" style={{ height, touchAction: zoom ? 'none' : 'pan-y' }} />;
}
