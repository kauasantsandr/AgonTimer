import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { stickersOf } from './nxn';
import { IVY_FACES } from './ivy';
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
export const cubeScene = (n: number, model?: CubeModel) => scene(n, false, model);
/** O Ivy Cube, do tamanho de uma peça, com os mesmos modelos. */
export const ivyScene = (model?: CubeModel) => scene(1, true, model);
/** Contornos da face do Ivy, em volta do centro: as duas quinas que giram e a folha. */
function ivyShapes([a, b]: [number, number]) {
  const K = 0.46, at = (i: number) => new THREE.Vector2((i % 2 ? 1 : -1) * K, (i < 2 ? 1 : -1) * K), [t, u] = [0, 1, 2, 3].filter((i) => i !== a && i !== b).map(at);
  /** arco de `from` a `to` com centro na quina `c` */ const arc = (c: number, from: THREE.Vector2, to: THREE.Vector2) => { const o = at(c), x = from.clone().sub(o).angle(); let d = to.clone().sub(o).angle() - x; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return Array.from({ length: 17 }, (_, i) => new THREE.Vector2(Math.cos(x + (d * i) / 16), Math.sin(x + (d * i) / 16)).multiplyScalar(2 * K).add(o)); };
  const shrink = (ps: THREE.Vector2[], k: number) => { const m = ps.reduce((s, p) => s.add(p), new THREE.Vector2()).divideScalar(ps.length); return new THREE.ShapeGeometry(new THREE.Shape(ps.map((p) => p.clone().sub(m).multiplyScalar(k).add(m)))); };
  return [shrink([at(a), ...arc(b, t, u)], 0.93), shrink([at(b), ...arc(a, t, u)], 0.93), shrink([...arc(a, t, u), ...arc(b, u, t).slice(1, -1)], 0.93)];
}
function scene(n: number, ivy: boolean, model: CubeModel = cubePalette.model()) {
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
  const geo = tiled ? new RoundedBoxGeometry(0.955, 0.955, 0.24, n > 7 ? 2 : 5, 0.11) : stickerShape(0.86, 0.13), Z = new THREE.Vector3(0, 0, 1);
  const paint = () => new THREE.MeshLambertMaterial({ color: 0x555555, side: clear ? THREE.DoubleSide : THREE.FrontSide });
  const mats = ivy ? IVY_FACES.flatMap(({ normal, at }, f) => {
    const [p, q, r] = stickersOf(2).slice(f * 4).map((s) => new THREE.Vector3(...s.pos)), basis = new THREE.Matrix4().makeBasis(q.clone().sub(p), p.clone().sub(r), new THREE.Vector3(...normal)); // direita, cima e fora da face
    return ivyShapes(at).map((shape) => { const m = paint(), k = new THREE.Mesh(shape, m); k.quaternion.setFromRotationMatrix(basis); k.position.set(...normal).multiplyScalar(0.503); g.add(k); return m; });
  }) : stickersOf(n).map((s) => { const m = paint(), k = new THREE.Mesh(geo, m), v = new THREE.Vector3(...s.normal); k.position.set(...s.pos).addScaledVector(v, tiled ? 0.39 : 0.503); k.quaternion.setFromUnitVectors(Z, v); g.add(k); return m; });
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
