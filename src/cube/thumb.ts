import * as THREE from 'three';
import { SOLVED } from './facelets';
import { HOME, cubeScene } from './scene';
import { MODELS, type CubeModel } from '../lib/appearance';
/** Miniatura de cada modelo de cubo, com as cores em uso. Um renderizador só, descartado no fim. */
export function cubeThumbs(px = 160): Record<CubeModel, string> {
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), out = {} as Record<CubeModel, string>; R.setPixelRatio(1); R.setSize(px, px, false);
  try { for (const m of Object.keys(MODELS) as CubeModel[]) { const S = cubeScene(3, m); S.set(SOLVED); S.aspect(1); S.look(HOME.yaw, HOME.pit, HOME.dist * 3); R.render(S.sc, S.cam); out[m] = R.domElement.toDataURL(); S.dispose(); } }
  finally { R.dispose(); R.forceContextLoss(); }
  return out;
}
