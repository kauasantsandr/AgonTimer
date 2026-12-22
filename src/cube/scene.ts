import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { stickersOf } from './nxn';
import { cubePalette } from './colors';
import type { V3 } from './facelets';
import type { CubeModel } from '../lib/appearance';
/** Cor da face no esquema escolhido em Ajustes (padrão: ocidental). */
const col = (f: string) => { const c = (cubePalette.get() as Record<string, string>)[f]; return c ? parseInt(c.slice(1), 16) : 0x555555; };
/** Adesivo: quadrado de cantos arredondados, de lado `s`. */
function stickerShape(s: number, r: number) {
  const a = s / 2, x = new THREE.Shape(); x.moveTo(-a + r, -a); x.lineTo(a - r, -a); x.quadraticCurveTo(a, -a, a, -a + r); x.lineTo(a, a - r); x.quadraticCurveTo(a, a, a - r, a); x.lineTo(-a + r, a); x.quadraticCurveTo(-a, a, -a, a - r); x.lineTo(-a, -a + r); x.quadraticCurveTo(-a, -a, -a + r, -a);
  return new THREE.ShapeGeometry(x, 6);
}
export const HOME = { yaw: 0.62, pit: 0.52, dist: 3.05 };
/** O cubo NxN em 3D, sem saber onde será mostrado: usado na tela (CubeView) e no GIF da reconstrução (cubeGif.ts). */
export function cubeScene(n: number, model: CubeModel = cubePalette.model()) {
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 100), g = new THREE.Group(); sc.add(g);
  // Luz presa à câmera: as cores ficam fiéis e as faces ainda se distinguem.
  const sun = new THREE.DirectionalLight(0xffffff, 1.15); sc.add(new THREE.AmbientLight(0xffffff, 2.35), sun, sun.target);
  const tiled = model === 'stickerless', clear = model === 'clear';
  // Transparente: cada peça escurece pouco o que está atrás, e os adesivos do outro lado aparecem através dela.
  const body = new THREE.MeshLambertMaterial(clear ? { color: 0xbfd4e2, transparent: true, opacity: 0.13, depthWrite: false } : { color: model === 'white' ? 0xd3d8dc : tiled ? 0x24282b : 0x17191c });
  const side = tiled ? 0.88 : 0.985;
  if (n === 3) { const box = new RoundedBoxGeometry(side, side, side, 3, 0.09); for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) { const m = new THREE.Mesh(box, body); m.position.set(x, y, z); g.add(m); } }
  else { const w = tiled ? n - 0.1 : n; g.add(new THREE.Mesh(new RoundedBoxGeometry(w, w, w, 4, 0.12), body)); } // só o 3x3 anima camadas
  // Stickerless: a própria peça é colorida, uma placa com espessura e cantos arredondados em vez de um adesivo.
  const geo = tiled ? new RoundedBoxGeometry(0.955, 0.955, 0.24, 5, 0.11) : stickerShape(0.86, 0.13), Z = new THREE.Vector3(0, 0, 1);
  const mats = stickersOf(n).map((s) => { const m = new THREE.MeshLambertMaterial({ color: 0x555555, side: clear ? THREE.DoubleSide : THREE.FrontSide }), k = new THREE.Mesh(geo, m), v = new THREE.Vector3(...s.normal); k.position.set(...s.pos).addScaledVector(v, tiled ? 0.39 : 0.503); k.quaternion.setFromUnitVectors(Z, v); g.add(k); return m; });
  let pivot: THREE.Group | null = null; const axis = new THREE.Vector3();
  return {
    sc, cam, g, set: (f: string) => mats.forEach((m, i) => m.color.setHex(col(f[i]))),
    /** Separa a camada do lado de `a`, para girá-la com spin(); drop() a devolve ao lugar. */
    lift(a: V3) { this.drop(); axis.set(...a); pivot = new THREE.Group(); g.add(pivot); for (const m of [...g.children]) if (m !== pivot && m.position.dot(axis) > 0.6) { g.remove(m); pivot.add(m); } },
    spin(angle: number) { pivot?.setRotationFromAxisAngle(axis, angle); },
    drop() { if (!pivot) return; for (const m of [...pivot.children]) { pivot.remove(m); g.add(m); } g.remove(pivot); pivot = null; },
    look(yaw: number, pit: number, dist: number) { cam.position.set(dist * Math.sin(yaw) * Math.cos(pit), dist * Math.sin(pit), dist * Math.cos(yaw) * Math.cos(pit)); cam.lookAt(0, 0, 0); sun.position.copy(cam.position).add(new THREE.Vector3(-n * 0.6, n * 1.4, 0)); },
    aspect(a: number) { cam.aspect = a; cam.fov = a < 1 ? 2 * Math.atan(Math.tan(Math.PI * 16 / 180) / a) * 180 / Math.PI : 32; cam.updateProjectionMatrix(); },
    dispose() { this.drop(); g.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); [m.material].flat().forEach((x) => x?.dispose()); }); },
  };
}
