import { cubeColors, modelOf, type CubeLook, type CubeModel, type Face } from '../lib/appearance';
/** Cores das faces e modelo do cubo, fora do React: o AppStore publica, cada CubeView assina e se atualiza. */
let current: Record<Face, string> = cubeColors(undefined), model: CubeModel = 'black';
const subs = new Set<() => void>();
export const cubePalette = {
  get: () => current, model: () => model,
  set(look: CubeLook | undefined) { const next = cubeColors(look), m = modelOf(look); if (m === model && JSON.stringify(next) === JSON.stringify(current)) return; current = next; model = m; subs.forEach((f) => f()); },
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
};
