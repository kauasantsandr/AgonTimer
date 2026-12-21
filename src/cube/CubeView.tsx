import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { STICKERS } from './facelets';
import { gyro as gyroStore } from './gyro';
const COL: Record<string, number> = { U: 0xffffff, D: 0xffd500, R: 0xc41e3a, L: 0xff6a00, F: 0x009b48, B: 0x0051ba };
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
    const set = (f: string) => STICKERS.forEach((s, i) => mats.get(s.pos.join(','))![FACE_MAT(s.normal)].color.setHex(COL[f[i]] ?? 0x555555));
    
    let yaw = -0.6, pit = 0.5, dist = 7.5, drag = false, px = 0, py = 0, raf = 0;
    const draw = () => { raf = 0; cam.position.set(dist * Math.sin(yaw) * Math.cos(pit), dist * Math.sin(pit), dist * Math.cos(yaw) * Math.cos(pit)); cam.lookAt(0, 0, 0); R.render(sc, cam); };
    const paint = () => { raf ||= requestAnimationFrame(draw); }; // só redesenha quando algo muda
    api.current = { set: (f) => { set(f); paint(); } }; set(latest.current);
    const size = () => { if (!el.clientWidth || !el.clientHeight) return; R.setSize(el.clientWidth, el.clientHeight); cam.aspect = el.clientWidth / el.clientHeight; cam.updateProjectionMatrix(); cancelAnimationFrame(raf); draw(); };
    const unsub = gyro ? gyroStore.subscribe((q) => { if (q) g.quaternion.set(q.x, q.y, q.z, q.w); else g.quaternion.identity(); paint(); }) : () => {};
    const q0 = gyro && gyroStore.get(); if (q0) g.quaternion.set(q0.x, q0.y, q0.z, q0.w);
    const ro = new ResizeObserver(size); ro.observe(el); size();
    const dn = (e: PointerEvent) => { drag = true; px = e.clientX; py = e.clientY; }, up = () => { drag = false; };
    const mv = (e: PointerEvent) => { if (!drag) return; yaw += (e.clientX - px) * 0.01; pit = Math.max(-1.4, Math.min(1.4, pit + (e.clientY - py) * 0.01)); px = e.clientX; py = e.clientY; paint(); };
    const wh = (e: WheelEvent) => { e.preventDefault(); dist = Math.max(5, Math.min(14, dist + e.deltaY * 0.006)); paint(); };
    el.addEventListener('pointerdown', dn); addEventListener('pointerup', up); addEventListener('pointercancel', up); el.addEventListener('pointermove', mv); if (zoom) el.addEventListener('wheel', wh, { passive: false });
    return () => { unsub(); cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.removeEventListener('pointerdown', dn); el.removeEventListener('pointermove', mv); el.removeEventListener('wheel', wh); R.dispose(); g.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); [m.material].flat().forEach((x) => x?.dispose()); }); el.removeChild(R.domElement); api.current = null; };
  }, [zoom, gyro]);
  useEffect(() => { api.current?.set(facelets); }, [facelets]);
  return <div ref={host} className="cube3d" style={{ height, touchAction: zoom ? 'none' : 'pan-y' }} />;
}
