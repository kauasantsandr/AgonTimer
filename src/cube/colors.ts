import { cubeColors, type CubeLook, type Face } from '../lib/appearance';
/** Cores das faces no 3D, fora do React: o AppStore publica, cada CubeView assina e recolore. */
let current: Record<Face, string> = cubeColors(undefined);
const subs = new Set<() => void>();
export const cubePalette = {
  get: () => current,
  set(look: CubeLook | undefined) { const next = cubeColors(look); if (JSON.stringify(next) === JSON.stringify(current)) return; current = next; subs.forEach((f) => f()); },
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
};
