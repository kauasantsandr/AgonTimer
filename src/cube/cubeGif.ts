import { tl } from '../lib/i18n';
import { GifWriter, indexer, paletteOf } from '../lib/gif';
import { AFTER, BEFORE, TURN, solvePainter, type SolveJob } from './solvePainter';
/** Quadros por segundo: menos em solves longas, para o arquivo não ficar enorme. */
export const gifFps = (ms: number, speed: number) => (ms / speed > 60_000 ? 10 : ms / speed > 30_000 ? 12.5 : 20);
/** Solve animada em GIF. Desenha e comprime aos poucos, para a página não travar. */
export async function solveGif(j: SolveJob, onProgress: (p: number) => void, signal: AbortSignal): Promise<Blob> {
  const W = j.width, H = Math.round(W * 1.24), P = solvePainter(j, H, { ss: 2, read: true }), { end } = P, fps = gifFps(end, j.speed), delay = Math.round(100 / fps), step = delay * 10 * j.speed;
  const frame = (t: number) => { P.draw(t); return P.ctx.getImageData(0, 0, W, H).data; };
  try {
    const span = Math.max(1, end); const p = paletteOf([-1, 0.08, 0.2, 0.33, 0.47, 0.6, 0.74, 0.88, 1.01].map((f) => frame(f * span))), g = new GifWriter(W, H, p), index = indexer(p);
    g.add(index(frame(-BEFORE)), Math.round((BEFORE - TURN * 2) / 10)); const all = Math.ceil((end + TURN * 2) / step) + 1; let slice = performance.now();
    for (let n = 0, t = -TURN * 2; n < all; n++, t += step) {
      g.add(index(frame(Math.min(t, end))), n === all - 1 ? AFTER / 10 : delay);
      if (performance.now() - slice > 40) { onProgress(n / all); await new Promise((r) => setTimeout(r)); if (signal.aborted) throw new DOMException(tl`cancelado`, 'AbortError'); slice = performance.now(); }
    }
    return new Blob([g.end()], { type: 'image/gif' });
  } finally { P.dispose(); }
}
