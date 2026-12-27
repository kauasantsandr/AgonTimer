import { tl } from '../lib/i18n';
import { useEffect, useRef, useState } from 'react';
import type { GifJob } from '../cube/cubeGif';
import { Icon } from '../components/Icon';
import { useApp } from '../store/AppStore';
const css = (k: string, el = document.documentElement) => getComputedStyle(el).getPropertyValue(k).trim();
const hex = (k: string, or: string) => { const v = css(k); return /^#[0-9a-f]{3,8}$/i.test(v) ? v : or; };
/** Gera o GIF animado da solve, para baixar ou compartilhar. Tudo acontece neste aparelho. */
export function GifMaker({ job, name, gyro }: { /** a solve tem giroscópio: dá para escolher se o GIF o segue */ gyro: boolean; job: Pick<GifJob, 'states' | 'times' | 'names' | 'stages' | 'result' | 'pose' | 'note' | 'total'>; name: string }) {
  const { set, patchSettings } = useApp();
  const [speed, setSpeed] = useState(1), [width, setWidth] = useState(400), [part, setPart] = useState<number | null>(null), [out, setOut] = useState<{ url: string; file: File } | null>(null), [bad, setBad] = useState(false), stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []); useEffect(() => () => { if (out) URL.revokeObjectURL(out.url); }, [out]);
  const make = async () => {
    const c = (stop.current = new AbortController()); setOut(null); setBad(false); setPart(0);
    try {
      const { solveGif } = await import('../cube/cubeGif'), font = css('--tfont') || css('--font'); await document.fonts.load(`500 40px ${font}`).catch(() => {});
      const blob = await solveGif({ ...job, speed, width, font, colors: { bg: hex('--panel', '#161a1d'), tx: hex('--tx', '#e8edef'), ac: hex('--ok', '#3ddc97') } }, setPart, c.signal), file = new File([blob], `${name}.gif`, { type: 'image/gif' });
      if (!c.signal.aborted) setOut({ url: URL.createObjectURL(blob), file });
    } catch (e) { if ((e as Error).name !== 'AbortError') setBad(true); } finally { if (!c.signal.aborted) setPart(null); }
  };
  const cancel = () => { stop.current?.abort(); setPart(null); }, busy = part != null, share = !!out && !!navigator.canShare?.({ files: [out.file] });
  return (<section className="gif" aria-label={tl`GIF da solve`}><h3>{tl`GIF da solve`}</h3>
    <div className="row"><label className="k inline">{tl`Velocidade`} <select disabled={busy} value={speed} onChange={(e) => { setSpeed(+e.target.value); setOut(null); }}>{[0.5, 1, 1.5, 2, 3].map((x) => <option key={x} value={x}>{x}x</option>)}</select></label>
      <label className="k inline">{tl`Tamanho`} <select disabled={busy} value={width} onChange={(e) => { setWidth(+e.target.value); setOut(null); }}><option value={280}>{tl`Pequeno`}</option><option value={400}>{tl`Médio`}</option><option value={560}>{tl`Grande`}</option></select></label>
      {busy ? <button className="btn" onClick={cancel}>{tl`Cancelar`}</button> : !out && <button className="btn primary" onClick={make}>{tl`Criar GIF`}</button>}</div>
    {gyro && <label className="k inline"><input type="checkbox" disabled={busy} checked={set.gifGyro !== false} onChange={(e) => { patchSettings({ gifGyro: e.target.checked }); setOut(null); }} /> {tl`Seguir o giroscópio (desligado, o cubo fica parado, com a cruz embaixo)`}</label>}
    {busy && <div className="meter" role="progressbar" aria-label={tl`Criando o GIF`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}><span style={{ width: `${part * 100}%` }} /></div>}
    {bad && <p className="bad-t" role="alert">{tl`Não foi possível criar o GIF neste navegador.`}</p>}
    {out && <div className="gif-out"><img src={out.url} alt={tl`Solve animada`} /><div className="row"><a className="btn primary" href={out.url} download={out.file.name}>{tl`Baixar GIF`}</a>{share && <button className="btn" onClick={() => void navigator.share({ files: [out.file] }).catch(() => {})}><Icon name="share" size={16} />{tl`Compartilhar`}</button>}<span className="k">{(out.file.size / 1e6).toFixed(1).replace('.', ',')} MB</span></div></div>}
  </section>);
}
