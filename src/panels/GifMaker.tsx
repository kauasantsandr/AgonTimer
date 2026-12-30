import { tl } from '../lib/i18n';
import { useEffect, useRef, useState } from 'react';
import type { SolveJob } from '../cube/solvePainter';
import { Icon } from '../components/Icon';
import { useApp } from '../store/AppStore';
const css = (k: string, el = document.documentElement) => getComputedStyle(el).getPropertyValue(k).trim();
const hex = (k: string, or: string) => { const v = css(k); return /^#[0-9a-f]{3,8}$/i.test(v) ? v : or; };
type Format = 'gif' | 'mp4';
/** Larguras, em px, de Pequeno, Médio e Grande. */ const SIZES: Record<Format, [number, number, number]> = { gif: [280, 400, 560], mp4: [480, 720, 1080] };
/** Gera o GIF ou o vídeo da solve, para baixar ou compartilhar. Tudo acontece neste aparelho. */
export function GifMaker({ job, name, gyro }: { /** a solve tem giroscópio: dá para escolher se o GIF o segue */ gyro: boolean; job: Pick<SolveJob, 'states' | 'times' | 'names' | 'stages' | 'result' | 'pose' | 'note' | 'total'>; name: string }) {
  const { set, patchSettings } = useApp();
  const [speed, setSpeed] = useState(1), [size, setSize] = useState(1), [format, setFormat] = useState<Format>('gif'), [part, setPart] = useState<number | null>(null), [out, setOut] = useState<{ url: string; file: File } | null>(null), [bad, setBad] = useState<string | null>(null), stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []); useEffect(() => () => { if (out) URL.revokeObjectURL(out.url); }, [out]);
  const make = async () => {
    const c = (stop.current = new AbortController()); setOut(null); setBad(null); setPart(0);
    try {
      if (format === 'mp4' && !('VideoEncoder' in window)) throw new Error('sem VideoEncoder');
      const render = format === 'gif' ? (await import('../cube/cubeGif')).solveGif : (await import('../cube/cubeVideo')).solveVideo, font = css('--tfont') || css('--font'); await document.fonts.load(`500 40px ${font}`).catch(() => {});
      const blob = await render({ ...job, speed, width: SIZES[format][size], font, colors: { bg: hex('--panel', '#161a1d'), tx: hex('--tx', '#e8edef'), ac: hex('--ok', '#3ddc97') } }, setPart, c.signal), file = new File([blob], `${name}.${format}`, { type: blob.type });
      if (!c.signal.aborted) setOut({ url: URL.createObjectURL(blob), file });
    } catch (e) { if ((e as Error).name !== 'AbortError') { console.info('[AgonTimer]', e); setBad(format === 'gif' ? tl`Não foi possível criar o GIF neste navegador.` : tl`Este navegador não conseguiu criar o vídeo. Atualize-o, use o Chrome ou o Edge, ou crie o GIF.`); } } finally { if (!c.signal.aborted) setPart(null); }
  };
  const cancel = () => { stop.current?.abort(); setPart(null); }, busy = part != null, share = !!out && !!navigator.canShare?.({ files: [out.file] });
  return (<section className="gif" aria-label={tl`GIF ou vídeo da solve`}><h3>{tl`GIF ou vídeo da solve`}</h3>
    <div className="row"><label className="k inline">{tl`Formato`} <select disabled={busy} value={format} onChange={(e) => { setFormat(e.target.value as Format); setOut(null); setBad(null); }}><option value="gif">GIF</option><option value="mp4">{tl`Vídeo (MP4)`}</option></select></label>
      <label className="k inline">{tl`Velocidade`} <select disabled={busy} value={speed} onChange={(e) => { setSpeed(+e.target.value); setOut(null); }}>{[0.5, 1, 1.5, 2, 3].map((x) => <option key={x} value={x}>{x}x</option>)}</select></label>
      <label className="k inline">{tl`Tamanho`} <select disabled={busy} value={size} onChange={(e) => { setSize(+e.target.value); setOut(null); }}><option value={0}>{tl`Pequeno`}</option><option value={1}>{tl`Médio`}</option><option value={2}>{tl`Grande`}</option></select></label>
      {busy ? <button className="btn" onClick={cancel}>{tl`Cancelar`}</button> : !out && <button className="btn primary" onClick={make}>{format === 'gif' ? tl`Criar GIF` : tl`Criar vídeo`}</button>}</div>
    {gyro && <label className="k inline"><input type="checkbox" disabled={busy} checked={set.gifGyro !== false} onChange={(e) => { patchSettings({ gifGyro: e.target.checked }); setOut(null); }} /> {tl`Seguir o giroscópio (desligado, o cubo fica parado, com a cruz embaixo)`}</label>}
    {busy && <div className="meter" role="progressbar" aria-label={format === 'gif' ? tl`Criando o GIF` : tl`Criando o vídeo`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}><span style={{ width: `${part * 100}%` }} /></div>}
    {bad && <p className="bad-t" role="alert">{bad}</p>}
    {out && <div className="gif-out">{format === 'gif' ? <img src={out.url} alt={tl`Solve animada`} /> : <video src={out.url} aria-label={tl`Solve animada`} controls loop muted autoPlay playsInline />}<div className="row"><a className="btn primary" href={out.url} download={out.file.name}>{format === 'gif' ? tl`Baixar GIF` : tl`Baixar vídeo`}</a>{share && <button className="btn" onClick={() => void navigator.share({ files: [out.file] }).catch(() => {})}><Icon name="share" size={16} />{tl`Compartilhar`}</button>}<span className="k">{(out.file.size / 1e6).toFixed(1).replace('.', ',')} MB</span></div></div>}
  </section>);
}
