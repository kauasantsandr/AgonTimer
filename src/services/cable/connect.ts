import { tl } from '../../lib/i18n';
import { CableDecoder, type CablePacket } from './decoder';
/** Só junta o áudio em blocos e os manda para a página. Vai como Blob: um worklet precisa de arquivo próprio, fora do pacote. */
const WORKLET = `registerProcessor('cable-tap',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(1024);this.n=0}process(i){const c=i[0][0];if(c)for(let k=0;k<c.length;k++){this.b[this.n++]=c[k];if(this.n===1024){this.port.postMessage(this.b);this.n=0}}return true}})`;
export interface CableInput { id: string; label: string }
export interface CableLink { input: string; inputs: CableInput[]; close(): void }
const WHY: Record<string, string> = {
  NotAllowedError: tl`O navegador não liberou o microfone. O timer com cabo é lido por ele: libere nas permissões do site e tente de novo.`,
  NotFoundError: tl`Nenhuma entrada de microfone foi encontrada. Ligue o cabo na entrada de microfone, ou use um adaptador USB com essa entrada.`,
  NotReadableError: tl`A entrada de microfone está em uso por outro programa.`,
};
/** Abre a entrada de áudio e entrega os pacotes do timer. `onSound`: volume de cada bloco (0 a 1). `onEnd`: a entrada foi removida. O áudio não é gravado nem enviado. */
export async function openCable(want: string | null, on: { packet(p: CablePacket): void; sound(level: number): void; end(): void }): Promise<CableLink> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error(tl`Este navegador não dá acesso ao microfone, usado para ler o timer com cabo.`);
  const raw = { echoCancellation: false, noiseSuppression: false, autoGainControl: false }; // os filtros de voz destruiriam o sinal
  const get = (id: string | null) => navigator.mediaDevices.getUserMedia({ audio: id ? { ...raw, deviceId: { exact: id } } : raw });
  let stream: MediaStream, ctx: AudioContext | null = null;
  try { stream = await get(want).catch((e) => { if (want && (e?.name === 'OverconstrainedError' || e?.name === 'NotFoundError')) return get(null); throw e; }); }
  catch (e: any) { throw new Error(WHY[e?.name] ?? tl`Não foi possível abrir o microfone (${e?.message ?? e}).`); }
  const track = stream.getAudioTracks()[0], close = () => { track.onended = null; stream.getTracks().forEach((t) => t.stop()); void ctx?.close().catch(() => {}); ctx = null; };
  try {
    ctx = new AudioContext(); void ctx.resume();
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' })); try { await ctx.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
    const dec = new CableDecoder(ctx.sampleRate), tap = new AudioWorkletNode(ctx, 'cable-tap');
    tap.port.onmessage = (e: MessageEvent<Float32Array>) => { let top = 0; for (const x of e.data) top = Math.max(top, Math.abs(x)); on.sound(top); for (const p of dec.feed(e.data)) on.packet(p); };
    ctx.createMediaStreamSource(stream).connect(tap); tap.connect(ctx.destination); // a saída do worklet é silêncio; sem destino, o navegador pode não processá-lo
    track.onended = () => { close(); on.end(); };
    const inputs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audioinput' && d.deviceId).map((d, i) => ({ id: d.deviceId, label: d.label || tl`Entrada ${i + 1}` }));
    return { input: track.getSettings().deviceId ?? '', inputs, close };
  } catch (e) { close(); throw e; }
}
