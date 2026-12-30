import type { Quat } from './gyro';
import { lazyView } from '../lib/lazyView';
export interface PoseSource { get(): Quat | null; subscribe(f: () => void): () => void }
/** Orientação controlada por quem mostra o cubo. */
export function poseSource(q: Quat): PoseSource & { set(q: Quat): void } { const subs = new Set<() => void>(); return { get: () => q, set(x) { q = x; subs.forEach((f) => f()); }, subscribe(f) { subs.add(f); return () => { subs.delete(f); }; } }; }
export interface CubeViewProps { /** estado em facelets, de qualquer NxN, ou do Ivy (cube/ivy.ts) */ facelets: string; height?: number | string; /** zoom pela roda do mouse; desligado em painéis que rolam */ zoom?: boolean; /** segue o giroscópio do Smart Cube conectado */ gyro?: boolean; /** orientação que muda com o tempo (replay); vale no lugar do giroscópio */ pose?: PoseSource; /** sem giroscópio: face virada para baixo (a da cruz) */ down?: string | null; /** entra girando */ intro?: boolean }
/** O cubo em 3D (CubeCanvas.tsx). O three.js é baixado à parte; até chegar, o lugar dele fica reservado. */
export const CubeView = lazyView<CubeViewProps>(() => import('./CubeCanvas').then((m) => m.CubeCanvas), ({ height = 320 }) => <div className="cube3d" style={{ height }} />);
