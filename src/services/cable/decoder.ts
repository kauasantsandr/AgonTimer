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
 * Timer da MoYu, também por cabo, com sinal próprio: 8000 pulsos por segundo. Depois do repouso, cada pulso é um bit: curto (1 unidade) vale o nível de repouso; longo, o contrário.
 * São 24 bits: 6 dígitos de 4 bits do tempo em ms, do último dígito para o primeiro. Fato tirado da leitura do csTimer; o código é próprio.
 * Não há soma de verificação nem letra de estado: um dígito acima de 9 é descartado (o que também revela a polaridade) e só vale uma sequência de 3 tempos coerentes.
 */
class Moyu {
  private high = false; private run = 0; private idle: boolean | null = null; private bits: boolean[] = []; private last = -1; private ok = 0;
  constructor(private readonly unit: number) {}
  push(high: boolean): CablePacket | null {
    this.run++;
    if (high === this.high) { if (this.run > 10 * this.unit) { this.idle = high; this.bits = []; } return null; }
    const was = this.high, u = Math.round((this.run - 1) / this.unit); this.high = high; this.run = 1;
    if (this.idle == null || was === this.idle) return null;
    if (u < 1 || u > 4) { this.bits = []; this.ok = 0; return null; }
    this.bits.push(u === 1 ? this.idle : was); if (this.bits.length < 24) return null;
    const b = this.bits; this.bits = []; const ms = this.value(b) ?? this.value(b.map((x) => !x));
    if (ms == null) { this.ok = 0; return null; }
    this.ok = this.last >= 0 && (ms === 0 || (ms >= this.last && ms - this.last < 2000)) ? this.ok + 1 : 0; this.last = ms;
    return this.ok >= 2 ? { status: ' ', ms } : null;
  }
  private value(b: boolean[]): number | null { let ms = 0; for (let i = 5; i >= 0; i--) { let d = 0; for (let j = 0; j < 4; j++) if (b[i * 4 + j]) d |= 1 << j; if (d > 9) return null; ms = ms * 10 + d; } return ms; }
}
/** Nível do sinal pelas bordas (a diferença para algumas amostras antes), e não pelo valor: entradas de microfone cortam os graves, então um nível parado escorrega para zero. */
class Edges {
  high = false; private peak = 0; private old: Float32Array; private i = 0;
  constructor(gap: number, private readonly fall: number) { this.old = new Float32Array(Math.max(1, Math.round(gap))); }
  push(x: number): boolean {
    const v = x - this.old[this.i]; this.old[this.i] = x; this.i = (this.i + 1) % this.old.length;
    this.peak = Math.max(Math.abs(v), this.peak * this.fall); const t = Math.max(0.004, this.peak * 0.4);
    if (v > t) this.high = true; else if (v < -t) this.high = false; return this.high;
  }
}
/** Áudio → pacotes, em blocos de qualquer tamanho. O sinal chega invertido em alguns timers e placas de som: as duas polaridades são lidas, e só a certa passa na conferência. */
export class CableDecoder {
  private a: Uart; private b: Uart; private m: Moyu; private slow: Edges; private fast: Edges; /** já chegou um pacote Stackmat, que tem soma: o sinal da MoYu deixa de ser procurado */ private stackmat = false;
  constructor(rate: number) { const spb = rate / BAUD, fall = Math.exp(-1 / (rate * 0.5)); this.a = new Uart(spb); this.b = new Uart(spb); this.slow = new Edges(spb / 4, fall); this.fast = new Edges(rate / 8000 / 3, fall); this.m = new Moyu(rate / 8000); }
  feed(xs: ArrayLike<number>): CablePacket[] {
    const out: CablePacket[] = [];
    for (let k = 0; k < xs.length; k++) {
      const h = this.slow.push(xs[k]), p = this.a.push(h), q = this.b.push(!h); if (p) out.push(p); if (q) out.push(q); if (p || q) this.stackmat = true;
      const m = this.m.push(this.fast.push(xs[k])); if (m && !this.stackmat) out.push(m);
    }
    return out;
  }
}
