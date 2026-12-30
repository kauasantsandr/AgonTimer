import { tl } from '../lib/i18n';
import { mp4, type Mp4Sample } from '../lib/mp4';
import { AFTER, BEFORE, solvePainter, type SolveJob } from './solvePainter';
const FPS = 30, /** High, Main e Baseline: o primeiro que o aparelho souber comprimir */ CODECS = ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42e01f'];
/** Solve animada em MP4 (H.264), comprimida pelo navegador. Não depende de a página estar à vista nem do tempo real. */
export async function solveVideo(j: SolveJob, onProgress: (p: number) => void, signal: AbortSignal): Promise<Blob> {
  const W = j.width, H = 2 * Math.round(W * 0.62), base = { width: W, height: H, framerate: FPS, bitrate: Math.round(W * H * FPS * 0.16), avc: { format: 'avc' } } as const; // o H.264 pede lados pares
  let config: VideoEncoderConfig | null = null; for (const codec of CODECS) if (!config && (await VideoEncoder.isConfigSupported({ ...base, codec }).catch(() => null))?.supported) config = { ...base, codec };
  if (!config) throw new Error('sem H.264');
  const P = solvePainter(j, H, { ss: Math.min(2, 1440 / W), read: false }), samples: Mp4Sample[] = []; let avcC: Uint8Array | null = null, failed: Error | null = null;
  const enc = new VideoEncoder({ error: (e) => { failed = e; }, output: (chunk, meta) => {
    const d = meta?.decoderConfig?.description; if (d) avcC = ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength).slice() : new Uint8Array(d as ArrayBuffer).slice();
    const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data); samples.push({ data, key: chunk.type === 'key', at: Math.round((chunk.timestamp * FPS) / 1e6) });
  } });
  const check = () => { if (signal.aborted) throw new DOMException(tl`cancelado`, 'AbortError'); if (failed) throw failed; };
  try {
    enc.configure(config); const all = Math.ceil(((BEFORE + P.end / j.speed + AFTER) * FPS) / 1000); let slice = performance.now();
    for (let n = 0; n < all; n++) {
      P.draw(Math.max(-BEFORE, Math.min(P.end, ((n * 1000) / FPS - BEFORE) * j.speed)));
      const f = new VideoFrame(P.canvas, { timestamp: Math.round((n * 1e6) / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(f, { keyFrame: n % (FPS * 2) === 0 }); f.close();
      while (enc.encodeQueueSize > 6 && !failed && !signal.aborted) await new Promise((r) => setTimeout(r, 4));
      if (performance.now() - slice > 40) { onProgress(n / all); await new Promise((r) => setTimeout(r)); slice = performance.now(); }
      check();
    }
    await enc.flush(); check(); if (!avcC || !samples.length) throw new Error('sem quadros');
    return new Blob([mp4(samples, avcC, W, H, FPS)], { type: 'video/mp4' });
  } finally { if (enc.state !== 'closed') enc.close(); P.dispose(); }
}
