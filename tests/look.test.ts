import { describe, expect, it } from 'vitest';
import { LOOKS, cleanLook, contrast, inkOn, lookVars, trayOf, type Look } from '../src/lib/look';
import { GifWriter, indexer, paletteOf } from '../src/lib/gif';
describe('personalização', () => {
  it('sem escolhas não muda nada no CSS', () => { expect(lookVars(undefined)).toEqual({}); expect(lookVars({ scale: 100, opSide: 100 })).toEqual({}); });
  it('descarta o que é inválido e prende os números nos limites', () => {
    expect(cleanLook({ scale: 900, opHist: -5, font: 'A";}body{x', side: 'cima', tray: 'top', colors: { bg: 'url(x)', text: '#ABCDEF', zz: '#000000' }, image: 'sim', x: 1 })).toEqual({ scale: 140, opHist: 0, font: 'Abodyx', tray: 'top', colors: { text: '#abcdef' } });
    for (const x of [null, 3, [], 'x']) expect(cleanLook(x)).toEqual({});
  });
  it('gera as variáveis e deriva os tons das cores escolhidas', () => { const v = lookVars({ font: 'Inter', opSide: 40, glass: 12, colors: { panel: '#202020', accent: '#ffff00' }, image: true }); expect(v).toMatchObject({ '--tfont': '"Inter",system-ui,sans-serif', '--op-side': '40%', '--glass': 'blur(12px)', '--panel': '#202020', '--on-ac': '#0b0b0d', '--img-dim': '35%' }); expect(v['--mut']).toContain('color-mix'); });
  it('os widgets ficam do lado oposto ao da sessão, ou na mesma faixa, até a pessoa escolher', () => { expect([undefined, { side: 'right' }, { side: 'top' }, { side: 'bottom' }, { side: 'bottom', tray: 'left' }].map((l) => trayOf(l as Look))).toEqual(['right', 'left', 'top', 'bottom', 'left']); expect(cleanLook({ side: 'bottom', trayAt: 'end', center: 'screen' })).toEqual({ side: 'bottom', trayAt: 'end', center: 'screen' }); expect(cleanLook({ side: 'x', trayAt: 'x', center: 1 })).toEqual({}); });
  it('com imagem de fundo, o scramble ganha um fundo sozinho, e a escolha da pessoa vale mais', () => { expect(lookVars({ image: true })['--op-scr']).toBe('80%'); expect(lookVars({ image: true, opScr: 0 })['--op-scr']).toBeUndefined(); expect(lookVars({ opScr: 100 })['--op-scr']).toBe('100%'); });
  it('borda: nada sem espessura; com ela, cor do tema ou a escolhida', () => { expect(lookVars({ bdBlur: 9, bdOp: 10, colors: { border: '#ff0000' } })).toEqual({}); expect(lookVars({ bdW: 2 })).toEqual({ '--bd-w': '2px', '--bd-b': '0px', '--bd-c': 'color-mix(in srgb,var(--mut) 60%,transparent)' }); expect(lookVars({ bdW: 9, bdOp: 40, colors: { border: '#ff0000' } })).toMatchObject({ '--bd-w': '4px', '--bd-c': 'color-mix(in srgb,#ff0000 40%,transparent)' }); });
  it('fontes separadas das estatísticas e dos widgets', () => expect(lookVars({ statFont: 'Roboto', widgetFont: 'Kode Mono' })).toEqual({ '--sfont': '"Roboto",system-ui,sans-serif', '--wfont': '"Kode Mono",ui-monospace,monospace' }));
  it('os visuais prontos têm texto legível', () => { expect(inkOn('#101010')).toBe('#ffffff'); for (const { look } of LOOKS) { const c = look.colors; if (c) { expect(contrast(c.text!, c.panel!)).toBeGreaterThan(7); expect(contrast(c.accent!, c.panel!)).toBeGreaterThan(4.5); } } });
});
/** Leitor de GIF mínimo, só para o teste: devolve os quadros já compostos. */
function decode(b: Uint8Array) {
  let i = 6; const u16 = () => b[i++] | (b[i++] << 8), w = u16(), h = u16(); i += 3; const pal = Array.from({ length: 256 }, () => [b[i++], b[i++], b[i++]].join()), frames: string[][] = [], delays: number[] = []; let trans = -1, scr = new Array<string>(w * h).fill('');
  for (;;) { const t = b[i++]; if (t === 0x3b) break;
    if (t === 0x21) { const k = b[i++]; if (k === 0xf9) { i++; const f = b[i++]; delays.push(u16()); trans = f & 1 ? b[i] : -1; i += 2; } else { while (b[i]) i += b[i] + 1; i++; } continue; }
    if (t !== 0x2c) throw new Error('bloco ' + t); const x = u16(), y = u16(), cw = u16(), ch = u16(); i++; const min = b[i++], data: number[] = []; while (b[i]) { const n = b[i++]; for (let k = 0; k < n; k++) data.push(b[i++]); } i++;
    const CLEAR = 1 << min; let size = min + 1, acc = 0, bits = 0, dict: number[][] = [], prev: number[] | null = null; const out: number[] = [], reset = () => { dict = Array.from({ length: CLEAR + 2 }, (_, n) => [n]); size = min + 1; prev = null; }; reset();
    for (const d of data) { acc |= d << bits; bits += 8; let stop = false; while (bits >= size) { const c = acc & ((1 << size) - 1); acc >>>= size; bits -= size; if (c === CLEAR) { reset(); continue; } if (c === CLEAR + 1) { stop = true; break; } const e: number[] = dict[c] ?? [...prev!, prev![0]]; for (const q of e) out.push(q); if (prev && dict.length < 4096) dict.push([...prev, e[0]]); if (dict.length === 1 << size && size < 12) size++; prev = e; } if (stop) break; }
    if (out.length !== cw * ch) throw new Error(`tamanho ${out.length} ≠ ${cw * ch}`); scr = scr.slice(); out.forEach((q, n) => { if (q !== trans) scr[(y + Math.floor(n / cw)) * w + x + (n % cw)] = pal[q]; }); frames.push(scr); }
  return { w, h, frames, delays };
}
describe('GIF', () => {
  it('o que foi gravado é lido de volta igual, com quadros parciais e dicionário cheio', () => {
    const w = 160, h = 120, C = [[10, 20, 30], [250, 0, 0], [0, 160, 70], [255, 255, 255], [80, 90, 200]]; let s = 7; const rnd = (n: number) => (s = (s * 48271) % 2147483647) % n;
    const mk = (f: (x: number, y: number) => number) => { const d = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) d.set([...C[f(i % w, Math.floor(i / w))], 255], i * 4); return d; };
    const noise = mk(() => rnd(5)), flat = mk((x) => (x > 80 ? 1 : 0)), part = mk((x, y) => (x > 30 && x < 50 && y > 10 && y < 40 ? 2 : x > 80 ? 1 : 0)), all = [noise, flat, part, part, noise];
    const p = paletteOf(all), ix = indexer(p), g = new GifWriter(w, h, p); all.forEach((d, n) => g.add(ix(d), 5 + n)); const r = decode(g.end());
    expect([r.w, r.h, r.frames.length]).toEqual([w, h, 5]); expect(r.delays).toEqual([5, 6, 7, 8, 9]);
    all.forEach((d, n) => { const want = Array.from({ length: w * h }, (_, i) => `${d[i * 4]},${d[i * 4 + 1]},${d[i * 4 + 2]}`); expect(r.frames[n].every((x, i) => x === want[i])).toBe(true); });
  });
});
