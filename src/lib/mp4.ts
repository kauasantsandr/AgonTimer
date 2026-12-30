/** Arquivo MP4 com uma faixa de vídeo H.264, sem som. Recebe os quadros já comprimidos pelo navegador (WebCodecs). Sem dependências. */
export interface Mp4Sample { data: Uint8Array; key: boolean; /** ordem de exibição, em quadros */ at: number }
type Part = Uint8Array | number[];
const u16 = (n: number) => [(n >> 8) & 255, n & 255], u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255], str = (s: string) => [...s].map((c) => c.charCodeAt(0)), zero = (n: number) => new Array<number>(n).fill(0);
function join(parts: Part[]): Uint8Array<ArrayBuffer> { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; }
const box = (type: string, ...parts: Part[]) => { const b = join(parts); return join([u32(b.length + 8), str(type), b]); }, full = (type: string, version: number, flags: number, ...parts: Part[]) => box(type, [version, 0, 0, flags], ...parts);
const MATRIX = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].flatMap(u32), /** unidades de tempo por quadro */ TICK = 1000;
/** `avcC`: a configuração do decodificador (`decoderConfig.description`). Taxa de quadros constante; o índice vem antes dos dados, para o vídeo abrir sem baixar inteiro. */
export function mp4(samples: Mp4Sample[], avcC: Uint8Array, w: number, h: number, fps: number): Uint8Array<ArrayBuffer> {
  const n = samples.length, scale = fps * TICK, time = n * TICK, shift = samples.map((s, i) => (s.at - i) * TICK), keys = samples.flatMap((s, i) => (s.key ? [i + 1] : []));
  const ftyp = box('ftyp', str('isom'), u32(512), str('isomiso2avc1mp41'));
  const entry = box('avc1', zero(6), u16(1), zero(16), u16(w), u16(h), u32(0x480000), u32(0x480000), u32(0), u16(1), zero(32), u16(24), u16(0xffff), box('avcC', avcC));
  const moov = (data: number) => box('moov',
    full('mvhd', 0, 0, u32(0), u32(0), u32(scale), u32(time), u32(0x10000), u16(0x100), zero(10), MATRIX, zero(24), u32(2)),
    box('trak', full('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(time), zero(8), u16(0), u16(0), u16(0), u16(0), MATRIX, u32(w * 65536), u32(h * 65536)),
      box('mdia', full('mdhd', 0, 0, u32(0), u32(0), u32(scale), u32(time), u16(0x55c4), u16(0)), full('hdlr', 0, 0, u32(0), str('vide'), zero(12), str('AgonTimer'), [0]),
        box('minf', full('vmhd', 0, 1, zero(8)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))),
          box('stbl', full('stsd', 0, 0, u32(1), entry), full('stts', 0, 0, u32(1), u32(n), u32(TICK)), ...(shift.some(Boolean) ? [full('ctts', 1, 0, u32(n), shift.flatMap((x) => [...u32(1), ...u32(x)]))] : []),
            full('stss', 0, 0, u32(keys.length), keys.flatMap(u32)), full('stsc', 0, 0, u32(1), u32(1), u32(n), u32(1)), full('stsz', 0, 0, u32(0), u32(n), samples.flatMap((s) => u32(s.data.length))), full('stco', 0, 0, u32(1), u32(data)))))));
  const head = ftyp.length + moov(0).length + 8; // o tamanho do índice não depende do valor gravado nele
  return join([ftyp, moov(head), u32(8 + samples.reduce((a, s) => a + s.data.length, 0)), str('mdat'), ...samples.map((s) => s.data)]);
}
