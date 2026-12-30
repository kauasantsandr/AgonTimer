import { tl } from '../lib/i18n';
import * as THREE from 'three';
import { fmt } from '../lib/format';
import { merge, stepNames } from './cfop';
import type { Quat } from './gyro';
import { moveBetween, turnOf } from './facelets';
import { HOME, cubeScene } from './scene';
export interface SolveJob {
  /** estados do cubo: o inicial e um por giro */ states: string[]; /** instante de cada giro, em ms */ times: number[]; /** nome de cada giro, como a pessoa o viu */ names: string[]; /** orientação do cubo em cada instante */ pose(t: number): Quat; /** aviso curto, quando a orientação é só uma previsão */ note?: string; /** tempo da solve em ms, sem penalidade: é o do TPS final */ total: number;
  stages: { label: string; to: number; color: string }[]; /** resultado final, com penalidade */ result: string;
  speed: number; /** largura em px */ width: number; colors: { bg: string; tx: string; ac: string }; font: string;
}
/** Duração do giro, da espera antes do 1º giro e do resultado parado no fim, em ms. */
export const TURN = 110, BEFORE = 900, AFTER = 2600;
/** Desenha a solve num canvas, no instante pedido: cubo, tempo, fase, giro e TPS. Usado pelo GIF e pelo vídeo. `ss`: quanto o cubo é desenhado maior e reduzido; `read`: os pixels serão lidos a cada quadro. */
export function solvePainter(j: SolveJob, H: number, opt: { ss: number; read: boolean }) {
  const W = j.width, CH = Math.round(W * 0.84), end = j.times.at(-1) ?? 0;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: opt.read })!;
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), S = cubeScene(3); R.setPixelRatio(1); R.setSize(Math.round(W * opt.ss), Math.round(CH * opt.ss), false); S.aspect(W / CH); S.look(HOME.yaw, HOME.pit, HOME.dist * 3);
  let at = -1; const turns = j.states.map((_, k) => merge(j.names.slice(0, k)).length), names = stepNames(j.names);
  const draw = (t: number) => { // t em ms de solve; negativo antes do 1º giro
    let k = 0; while (k < j.times.length && j.times[k] <= t) k++;
    if (at !== k) { S.drop(); S.set(j.states[k]); at = k; }
    // O giro termina no instante em que o cubo o informou.
    const dur = k < j.times.length ? Math.min(TURN * Math.max(1, j.speed), k ? j.times[k] - j.times[k - 1] : Infinity) : 0, p = dur > 0 ? 1 - (j.times[k] - t) / dur : 0;
    const mv = p > 0 ? moveBetween(j.states[k], j.states[k + 1]) : null, tr = mv && turnOf(mv);
    if (tr) { S.lift(tr.axis); S.spin(tr.angle * (1 - (1 - p) ** 2)); } else S.drop();
    const q = j.pose(t); S.g.quaternion.set(q.x, q.y, q.z, q.w); R.render(S.sc, S.cam);
    const over = t >= end, now = Math.max(0, Math.min(t, end)), st = j.stages.find((s) => now <= s.to) ?? j.stages.at(-1), u = W / 400;
    x.globalAlpha = 1; x.fillStyle = j.colors.bg; x.fillRect(0, 0, W, H); x.drawImage(R.domElement, 0, 78 * u, W, CH);
    x.textBaseline = 'alphabetic'; x.textAlign = 'center'; x.fillStyle = over ? j.colors.ac : j.colors.tx; x.font = `500 ${58 * u}px ${j.font}`; x.fillText(over ? j.result : fmt(now), W / 2, 62 * u);
    x.font = `500 ${16 * u}px ${j.font}`; x.fillStyle = j.colors.tx; x.globalAlpha = 0.75; x.fillText(t < 0 || over ? '' : st?.label ?? '', W / 2, 88 * u);
    if (j.note) { x.globalAlpha = 0.6; x.font = `400 ${11 * u}px ${j.font}`; x.fillText(j.note, W / 2, 104 * u); x.font = `500 ${16 * u}px ${j.font}`; x.globalAlpha = 0.75; }
    const y = H - 34 * u; x.textAlign = 'left'; x.fillText(tl`${turns[k]} giros`, 18 * u, y); x.textAlign = 'right'; x.fillText(now > 300 ? `${(turns[k] / ((over ? j.total || now : now) / 1000)).toFixed(over ? 2 : 1)} TPS` : '', W - 18 * u, y);
    x.globalAlpha = 1; x.textAlign = 'center'; x.font = `500 ${22 * u}px ${j.font}`; if (k && !over) x.fillText(names[k - 1], W / 2, y + 2 * u); else if (over) { x.globalAlpha = 0.75; x.font = `500 ${15 * u}px ${j.font}`; x.fillText('AgonTimer', W / 2, y); }
    // Linha do tempo das fases.
    let from = 0; const bar = W - 36 * u; for (const s of j.stages) { const a = 18 * u + (from / (end || 1)) * bar, w = ((s.to - from) / (end || 1)) * bar; x.fillStyle = s.color; x.globalAlpha = 0.28; x.fillRect(a, H - 20 * u, w, 6 * u); const f = Math.min(1, Math.max(0, (now - from) / Math.max(1, s.to - from))); x.globalAlpha = 1; x.fillRect(a, H - 20 * u, w * f, 6 * u); from = s.to; }
  };
  return { canvas: c, ctx: x, W, H, end, draw, dispose() { S.dispose(); R.dispose(); R.forceContextLoss(); } };
}
