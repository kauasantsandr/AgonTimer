import { describe, expect, it } from 'vitest';
import { mp4 } from '../src/lib/mp4';
/** Leitor mínimo: caminho da caixa → conteúdo. */
function boxes(b: Uint8Array, from = 0, to = b.length, path = '', out = new Map<string, { at: number; data: Uint8Array }>()) {
  const v = new DataView(b.buffer, b.byteOffset);
  for (let i = from; i < to;) { const n = v.getUint32(i), type = String.fromCharCode(...b.slice(i + 4, i + 8)), p = path + '/' + type; if (n < 8 || i + n > to) throw new Error('tamanho de ' + p); out.set(p, { at: i + 8, data: b.slice(i + 8, i + n) }); if (['moov', 'trak', 'mdia', 'minf', 'stbl', 'dinf'].includes(type)) boxes(b, i + 8, i + n, p, out); i += n; }
  return out;
}
const S = '/moov/trak/mdia/minf/stbl/', u32 = (d: Uint8Array, i: number) => new DataView(d.buffer, d.byteOffset).getUint32(i);
describe('MP4', () => {
  const data = [[1, 2, 3], [4], [5, 6]].map((x) => new Uint8Array(x)), avcC = new Uint8Array([1, 100, 0, 40]);
  it('o índice aponta para os quadros, com tamanhos, duração e quadros-chave certos', () => {
    const f = mp4(data.map((d, i) => ({ data: d, key: i !== 1, at: i })), avcC, 480, 596, 30), b = boxes(f), get = (k: string) => b.get(S + k)!.data;
    expect([...f.slice(u32(get('stco'), 8), u32(get('stco'), 8) + 6)]).toEqual([1, 2, 3, 4, 5, 6]); expect(b.get('/mdat')!.at).toBe(u32(get('stco'), 8));
    expect([4, 8, 12, 16, 20].map((i) => u32(get('stsz'), i))).toEqual([0, 3, 3, 1, 2]); expect([4, 8, 12].map((i) => u32(get('stss'), i))).toEqual([2, 1, 3]); expect(u32(get('stts'), 8)).toBe(3);
    const md = b.get('/moov/mvhd')!.data; expect(u32(md, 16) / u32(md, 12)).toBeCloseTo(0.1); expect(b.has(S + 'ctts')).toBe(false); expect(String.fromCharCode(...get('stsd').slice(12, 16))).toBe('avc1');
  });
  it('quadros fora de ordem ganham o deslocamento de exibição', () => { const d = boxes(mp4([0, 2, 1].map((at, i) => ({ data: data[i], key: !i, at })), avcC, 2, 2, 30)).get(S + 'ctts')!.data; expect([12, 20, 28].map((i) => u32(d, i) | 0)).toEqual([0, 1000, -1000]); });
});
