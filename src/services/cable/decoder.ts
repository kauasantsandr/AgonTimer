/**
 * Sinal dos timers com cabo (padrão Stackmat): serial de 1200 bauds, 8 bits, enviado sem parar pelo cabo de áudio.
 * Pacote: letra de estado, dígitos em ASCII, soma dos dígitos + 64, LF e CR. São 5 dígitos (centésimos) nos modelos antigos e 6 (milésimos) nos novos.
 * Fontes: Protocol.md de PaddyCo/StackmatTimer e a biblioteca MIT stilesdev/stackmat, que concordam entre si.
 */
export interface CablePacket { /** I zerado, A pronto, espaço correndo, S parado, L/R/C mão esquerda/direita/as duas */ status: string; ms: number }
const BAUD = 1200, LETTERS = 'IA SLRC';
/** Lê um pacote que termina no fim de `b`, ou null. */
export function parsePacket(b: readonly number[]): CablePacket | null {
  for (const n of [6, 5]) {
    const p = b.slice(-(n + 4)); if (p.length < n + 4 || p[n + 2] !== 10 || p[n + 3] !== 13) continue;
    const status = String.fromCharCode(p[0]), d = p.slice(1, n + 1).map((c) => c - 48);
    if (!LETTERS.includes(status) || d.some((x) => x < 0 || x > 9) || p[n + 1] !== 64 + d.reduce((a, x) => a + x, 0)) continue;
    const s = d.join(''); return { status, ms: +s[0] * 60000 + +s.slice(1, 3) * 1000 + +s.slice(3).padEnd(3, '0') };
  }
  return null;
}
/** Bytes a partir do nível do sinal: espera a borda do bit de início e lê cada bit no meio dele. */
class Uart {
  private was = false; private n = -1; private k = 0; private byte = 0; private buf: number[] = [];
  constructor(private readonly spb: number) {}
  push(mark: boolean): CablePacket | null {
    if (this.n < 0) { if (this.was && !mark) { this.n = 0; this.k = 0; this.byte = 0; } this.was = mark; return null; }
    this.was = mark;
    if (++this.n < (this.k + 0.5) * this.spb) return null;
    const k = this.k++;
    if (k === 0) { if (mark) this.n = -1; return null; } // era só ruído
    if (k <= 8) { if (mark) this.byte |= 1 << (k - 1); return null; }
    this.n = -1; if (!mark) { this.buf = []; return null; }
    this.buf.push(this.byte); if (this.buf.length > 10) this.buf.shift();
    const p = parsePacket(this.buf); if (p) this.buf = []; return p;
  }
}
/**
 * Áudio → pacotes, em blocos de qualquer tamanho. O nível vem das bordas (a diferença para um quarto de bit antes), e não do valor:
 * entradas de microfone cortam os graves, então um nível parado escorrega para zero.
 * O sinal chega invertido em alguns timers e placas de som: as duas polaridades são lidas, e só a certa passa na soma.
 */
export class CableDecoder {
  private a: Uart; private b: Uart; private high = false; private peak = 0; private old: Float32Array; private i = 0; private readonly fall: number;
  constructor(rate: number) { const spb = rate / BAUD; this.a = new Uart(spb); this.b = new Uart(spb); this.old = new Float32Array(Math.max(1, Math.round(spb / 4))); this.fall = Math.exp(-1 / (rate * 0.5)); }
  feed(xs: ArrayLike<number>): CablePacket[] {
    const out: CablePacket[] = [];
    for (let k = 0; k < xs.length; k++) {
      const v = xs[k] - this.old[this.i]; this.old[this.i] = xs[k]; this.i = (this.i + 1) % this.old.length;
      this.peak = Math.max(Math.abs(v), this.peak * this.fall); const t = Math.max(0.004, this.peak * 0.4);
      if (v > t) this.high = true; else if (v < -t) this.high = false;
      const p = this.a.push(this.high), q = this.b.push(!this.high); if (p) out.push(p); if (q) out.push(q);
    }
    return out;
  }
}
