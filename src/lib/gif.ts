/** Codificador de GIF animado (GIF89a): paleta única, e em cada quadro só o retângulo que mudou, com o resto transparente. Sem dependências. */
export type Palette = [number, number, number][];
const bin = (r: number, g: number, b: number) => ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
/** As cores mais usadas nas amostras (RGBA), no máximo 255: a última posição é a transparência. */
export function paletteOf(samples: Uint8ClampedArray[], max = 255): Palette {
  const m = new Map<number, [number, number, number, number]>();
  for (const d of samples) for (let i = 0; i < d.length; i += 4) { const k = bin(d[i], d[i + 1], d[i + 2]), x = m.get(k); if (x) { x[0] += d[i]; x[1] += d[i + 1]; x[2] += d[i + 2]; x[3]++; } else m.set(k, [d[i], d[i + 1], d[i + 2], 1]); }
  return [...m.values()].sort((a, b) => b[3] - a[3]).slice(0, max).map(([r, g, b, n]) => [Math.round(r / n), Math.round(g / n), Math.round(b / n)]);
}
/** Troca cada pixel pela cor mais próxima da paleta. */
export function indexer(p: Palette): (d: Uint8ClampedArray) => Uint8Array {
  const memo = new Int16Array(32768).fill(-1);
  return (d) => { const out = new Uint8Array(d.length / 4);
    for (let i = 0, j = 0; i < d.length; i += 4, j++) { const k = bin(d[i], d[i + 1], d[i + 2]); let c = memo[k];
      if (c < 0) { let best = Infinity; c = 0; for (let n = 0; n < p.length; n++) { const a = p[n][0] - d[i], b = p[n][1] - d[i + 1], e = p[n][2] - d[i + 2], q = a * a + b * b + e * e; if (q < best) { best = q; c = n; } } memo[k] = c; }
      out[j] = c; } return out; };
}
class Bytes { private a = new Uint8Array(1 << 16); n = 0; byte(b: number) { if (this.n === this.a.length) { const x = new Uint8Array(this.n * 2); x.set(this.a); this.a = x; } this.a[this.n++] = b; } word(w: number) { this.byte(w & 255); this.byte((w >> 8) & 255); } text(s: string) { for (const c of s) this.byte(c.charCodeAt(0)); } get done() { return this.a.slice(0, this.n); } }
/** Compressão LZW do GIF, com códigos de 9 a 12 bits, em blocos de até 255 bytes. */
function lzw(o: Bytes, px: Uint8Array) {
  const CLEAR = 256, END = 257, block = new Uint8Array(255); let used = 0, acc = 0, bits = 0, size = 9, next = 258, dict = new Map<number, number>();
  const flush = () => { if (used) { o.byte(used); for (let i = 0; i < used; i++) o.byte(block[i]); used = 0; } };
  const put = (c: number) => { acc |= c << bits; bits += size; while (bits >= 8) { block[used++] = acc & 255; if (used === 255) flush(); acc >>>= 8; bits -= 8; } };
  o.byte(8); put(CLEAR); let cur = px[0];
  for (let i = 1; i < px.length; i++) { const k = (cur << 8) | px[i], hit = dict.get(k); if (hit !== undefined) { cur = hit; continue; }
    put(cur); if (next === 4096) { put(CLEAR); dict = new Map(); next = 258; size = 9; } else { if (next === 1 << size) size++; dict.set(k, next++); } cur = px[i]; }
  put(cur); put(END); if (bits) { block[used++] = acc & 255; if (used === 255) flush(); } flush(); o.byte(0);
}
export class GifWriter {
  private o = new Bytes(); private last: Uint8Array | null = null; frames = 0;
  constructor(readonly w: number, readonly h: number, p: Palette) {
    const o = this.o; o.text('GIF89a'); o.word(w); o.word(h); o.byte(0xf7); o.byte(0); o.byte(0); for (let i = 0; i < 256; i++) for (let c = 0; c < 3; c++) o.byte(p[i]?.[c] ?? 0);
    o.byte(0x21); o.byte(0xff); o.byte(11); o.text('NETSCAPE2.0'); o.byte(3); o.byte(1); o.word(0); o.byte(0); // repete para sempre
  }
  /** `delay` em centésimos de segundo. `px`: um índice da paleta por pixel. */
  add(px: Uint8Array, delay: number) {
    const { o, w, h, last } = this; let x0 = 0, y0 = 0, x1 = w - 1, y1 = h - 1;
    if (last) { x0 = w; y0 = h; x1 = y1 = -1; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (px[i] !== last[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } if (x1 < 0) x0 = y0 = x1 = y1 = 0; }
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1, cut = new Uint8Array(cw * ch); for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = (y + y0) * w + x + x0; cut[y * cw + x] = last && px[i] === last[i] ? 255 : px[i]; }
    o.byte(0x21); o.byte(0xf9); o.byte(4); o.byte(last ? 5 : 4); o.word(delay); o.byte(255); o.byte(0);
    o.byte(0x2c); o.word(x0); o.word(y0); o.word(cw); o.word(ch); o.byte(0); lzw(o, cut); this.last = px; this.frames++;
  }
  end(): Uint8Array<ArrayBuffer> { this.o.byte(0x3b); return this.o.done; }
}
