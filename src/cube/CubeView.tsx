import { useEffect, useRef, useSyncExternalStore } from 'react';
import * as THREE from 'three';
import { moveBetween, turnOf, type V3 } from './facelets';
import { sizeOf } from './nxn';
import { HOME, cubeScene, ivyScene } from './scene';
import { gyro as gyroStore, type Quat } from './gyro';
import { cubePalette } from './colors';
import { holdQuat } from './hold';
import { motion } from '../lib/motion';
export interface PoseSource { get(): Quat | null; subscribe(f: () => void): () => void }
/** Orientação controlada por quem mostra o cubo. */
export function poseSource(q: Quat): PoseSource & { set(q: Quat): void } { const subs = new Set<() => void>(); return { get: () => q, set(x) { q = x; subs.forEach((f) => f()); }, subscribe(f) { subs.add(f); return () => { subs.delete(f); }; } }; }
interface Props { /** estado em facelets, de qualquer NxN, ou do Ivy (cube/ivy.ts) */ facelets: string; height?: number | string; /** zoom pela roda do mouse; desligado em painéis que rolam */ zoom?: boolean; /** segue o giroscópio do Smart Cube conectado */ gyro?: boolean; /** orientação que muda com o tempo (replay); vale no lugar do giroscópio */ pose?: PoseSource; /** sem giroscópio: face virada para baixo (a da cruz) */ down?: string | null; /** entra girando */ intro?: boolean }
/** Desenha em 3D qualquer cubo NxN. Não conhece Bluetooth nem rede: serve ao timer, ao treino e às salas. */
export function CubeView({ facelets, height = 320, zoom = true, gyro = false, pose, down = null, intro = false }: Props) {
  const model = useSyncExternalStore(cubePalette.subscribe, cubePalette.model);
  const source: PoseSource | undefined = pose ?? (gyro ? gyroStore : undefined), host = useRef<HTMLDivElement>(null); const api = useRef<{ set(f: string): void; aim(): void } | null>(null), face = useRef(down); face.current = down; const latest = useRef(facelets); latest.current = facelets; const n = facelets.length === 18 ? 1 : sizeOf(facelets); // 18: Ivy Cube
  useEffect(() => {
    const el = host.current!; const R = new THREE.WebGLRenderer({ antialias: true, alpha: true }); R.setPixelRatio(Math.min(2, devicePixelRatio)); el.appendChild(R.domElement);
    const S = n === 1 ? ivyScene(model) : cubeScene(n, model), { g, set } = S;
    let { yaw, pit } = HOME, dist = HOME.dist * n, drag = false, px = 0, py = 0, raf = 0;
    // Giros em fila: cada um gira a camada com as cores antigas e só então recolore. Com giros esperando, a fila acelera,
    // então o desenho fica contínuo e nunca se afasta do cubo real. Um estado que não é um giro do anterior entra na hora.
    let last = latest.current, p = 0, t0 = 0, spin = intro && motion() ? 1 : 0; const queue: { axis: V3; angle: number; next: string }[] = [];
    const flush = (f: string) => { S.drop(); queue.length = 0; p = 0; set(f); };
    const turn = (f: string) => {
      if (f === last) return; const mv = moveBetween(last, f), t = mv && turnOf(mv); last = f;
      if (!t || !motion() || !el.clientWidth || queue.length > 5) flush(f); else { queue.push({ ...t, next: f }); if (queue.length === 1) S.lift(t.axis); }
      paint();
    };
    const step = (dt: number) => {
      while (queue.length) {
        const q = queue[0], dur = ((Math.abs(q.angle) > 2 ? 340 : 250) * motion()) / (1 + (queue.length - 1) * 1.3), need = (1 - p) * dur;
        if (dt < need) { p += dt / dur; S.spin(q.angle * (0.5 - Math.cos(Math.PI * p) / 2)); return; }
        dt -= need; p = 0; S.drop(); set(q.next); queue.shift(); if (queue.length) S.lift(queue[0].axis);
      }
    };
    // Orientação: a do giroscópio, quando há; senão, a face da cruz para baixo. Aproxima-se do alvo a cada quadro, sem saltos.
    const goal = new THREE.Quaternion(); let sensed = false;
    const aim = () => { const q = source?.get() ?? null; sensed = !!q; const { x, y, z, w } = q ?? holdQuat(face.current); goal.set(x, y, z, w); };
    const follow = (dt: number) => { const left = g.quaternion.angleTo(goal); if (left < 0.002 || !motion()) { g.quaternion.copy(goal); return false; } g.quaternion.slerp(goal, 1 - Math.exp(-dt / ((sensed ? 45 : 210) * motion()))); return true; };
    const draw = (now = performance.now()) => {
      raf = 0; const dt = t0 ? Math.max(0, now - t0) : 0; step(dt); const moving = follow(dt); if (spin) spin = Math.max(0, spin - dt / (1300 * motion()));
      S.look(yaw - 2.4 * spin ** 3, pit, dist); R.render(S.sc, S.cam);
      if (queue.length || moving || spin) { t0 = now; paint(); } else t0 = 0;
    };
    const paint = () => { if (!t0) t0 = performance.now(); raf ||= requestAnimationFrame(draw); }; // só redesenha quando algo muda
    api.current = { set: turn, aim: () => { aim(); paint(); } }; set(latest.current); aim(); g.quaternion.copy(goal);
    const size = () => { if (!el.clientWidth || !el.clientHeight) return; R.setSize(el.clientWidth, el.clientHeight); S.aspect(el.clientWidth / el.clientHeight); cancelAnimationFrame(raf); draw(); };
    const unpal = cubePalette.subscribe(() => { flush(last); paint(); });
    const unsub = source?.subscribe(() => { aim(); paint(); }) ?? (() => {});
    const ro = new ResizeObserver(size); ro.observe(el); size();
    const dn = (e: PointerEvent) => { drag = true; px = e.clientX; py = e.clientY; }, up = () => { drag = false; };
    const mv = (e: PointerEvent) => { if (!drag) return; yaw -= (e.clientX - px) * 0.01; pit = Math.max(-1.4, Math.min(1.4, pit + (e.clientY - py) * 0.01)); px = e.clientX; py = e.clientY; paint(); };
    const wh = (e: WheelEvent) => { e.preventDefault(); dist = Math.max(2.2 * n, Math.min(5 * n, dist + e.deltaY * 0.002 * n)); paint(); };
    el.addEventListener('pointerdown', dn); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('pointermove', mv); if (zoom) el.addEventListener('wheel', wh, { passive: false });
    return () => { unsub(); unpal(); cancelAnimationFrame(raf); raf = -1; ro.disconnect(); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('pointermove', mv); el.removeEventListener('pointerdown', dn); el.removeEventListener('wheel', wh); R.dispose(); S.dispose(); el.removeChild(R.domElement); api.current = null; };
  }, [zoom, source, n, model]); // eslint-disable-line
  useEffect(() => { api.current?.set(facelets); }, [facelets]);
  useEffect(() => { api.current?.aim(); }, [down]);
  return <div ref={host} className="cube3d" style={{ height, touchAction: zoom ? 'none' : 'pan-y' }} />;
}
