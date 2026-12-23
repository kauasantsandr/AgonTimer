import { tl } from '../lib/i18n';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '../store/AppStore';
import { ACCENTS, FACES, FACE_LABEL, MODELS, SCHEMES, accentVars, cubeColors, modelOf, type CubeModel } from '../lib/appearance';
import { COLOR_LABEL, FONTS, LOOKS, RANGES, inColumn, lookNum, trayOf, type Look, type LookColor, type LookNum } from '../lib/look';
import { bgImage } from '../lib/bgImage';
import { useNarrow, usePhone } from '../hooks/useNarrow';
import { Check } from './parts';
/** Cores do tema, para o seletor começar da cor em uso. */
const BASE: Record<'dark' | 'light', Record<'bg' | 'panel' | 'text' | 'border', string>> = { dark: { bg: '#0e1113', panel: '#161a1d', text: '#e8edef', border: '#94a1a8' }, light: { bg: '#e9edef', panel: '#fbfcfc', text: '#14191c', border: '#55636b' } };
/** Controle deslizante: grava depois de uma breve pausa, para arrastar não reescrever os dados a cada pixel. */
function Range({ label, k, unit }: { label: string; k: LookNum; unit: string }) {
  const { set } = useApp(), save = useLookPatch(), [lo, hi, def] = RANGES[k], now = lookNum(set.look, k), [v, setV] = useState(now), t = useRef<ReturnType<typeof setTimeout>>(undefined), S = useRef(save); S.current = save;
  useEffect(() => setV(now), [now]); useEffect(() => () => clearTimeout(t.current), []);
  return (<label className="range"><span>{label}</span><input type="range" min={lo} max={hi} step={hi - lo > 150 ? 2 : 1} value={v} onDoubleClick={() => S.current({ [k]: def })} onChange={(e) => { const x = +e.target.value; setV(x); clearTimeout(t.current); t.current = setTimeout(() => S.current({ [k]: x }), 60); }} /><output>{v}{unit}</output></label>);
}
function useLookPatch() { const { set, patchSettings } = useApp(); return (p: Partial<Look>) => patchSettings({ look: { ...set.look, ...p } }); }
const Seg = <T extends string>({ label, value, opts, onChange }: { label: string; value: T; opts: [T, string][]; onChange(v: T): void }) => <div className="look-row"><span>{label}</span><div className="seg small" role="group" aria-label={label}>{opts.map(([id, l]) => <button key={id} className={value === id ? 'on' : ''} aria-pressed={value === id} onClick={() => onChange(id)}>{l}</button>)}</div></div>;
/** Fonte da lista, ou o nome de uma instalada no aparelho. */
function FontPick({ label, value, none, onChange }: { label: string; value?: string; none: string; onChange(v: string | undefined): void }) {
  const own = value != null && !FONTS.includes(value), [other, setOther] = useState(own), [text, setText] = useState(own ? value : '');
  return (<div className="look-row"><span>{label}</span><div className="row"><select aria-label={label} value={other ? '*' : value ?? ''} onChange={(e) => { const v = e.target.value; setOther(v === '*'); if (v !== '*') onChange(v || undefined); }}><option value="">{none}</option>{FONTS.map((f) => <option key={f}>{f}</option>)}<option value="*">{tl`Outra, instalada aqui`}</option></select>
    {other && <input aria-label={tl`${label}: nome da fonte instalada`} placeholder={tl`Nome da fonte`} maxLength={60} value={text} onChange={(e) => setText(e.target.value)} onBlur={() => onChange(text.trim() || undefined)} onKeyDown={(e) => { if (e.key === 'Enter') onChange(text.trim() || undefined); }} />}</div></div>);
}
export function LookTab() {
  const { set, patchSettings: p } = useApp(), look = set.look ?? {}, save = useLookPatch(), pos = trayOf(look), col = inColumn(pos), file = useRef<HTMLInputElement>(null), [bad, setBad] = useState(false), small = useNarrow(), phone = usePhone(); // na tela pequena a sessão é gaveta e os widgets, uma folha embaixo: posição, medidas e opacidade deles não têm efeito
  const auto = { ...BASE[set.theme], accent: accentVars(set.accent, set.theme).ac }, shown = (k: LookColor) => look.colors?.[k] ?? (k === 'time' || k === 'scr' ? look.colors?.text ?? auto.text : auto[k]);
  const color = (k: LookColor, v?: string) => { const { [k]: _, ...rest } = look.colors ?? {}; save({ colors: v ? { ...rest, [k]: v } : rest }); };
  const pick = async (f?: File) => { if (file.current) file.current.value = ''; if (!f) return; try { await bgImage.set(f); setBad(false); save({ image: true }); } catch { setBad(true); } };
  /** "Tudo" move as cinco opacidades juntas. */
  const all = Math.round((lookNum(look, 'opSide') + lookNum(look, 'opTray') + lookNum(look, 'opStage') + lookNum(look, 'opHist') + lookNum(look, 'opScr')) / 5);
  const [mix, setMix] = useState(all), t = useRef<ReturnType<typeof setTimeout>>(undefined); useEffect(() => setMix(all), [all]);
  return (<>
    <h3>{tl`Visuais prontos`}</h3>
    <div className="row tight">{LOOKS.map((x) => <button key={x.id} className="tag" onClick={() => p({ look: { side: look.side, tray: look.tray, trayAt: look.trayAt, center: look.center, image: look.image, motion: look.motion, ...x.look }, ...(x.look.colors ? { theme: 'dark' as const } : {}) })}>{x.look.colors && <i className="chip" style={{ background: x.look.colors.accent }} />}{x.label}</button>)}</div>
    <h3>{tl`Cores`}</h3>
    <Seg label={tl`Tema`} value={set.theme} opts={[['dark', tl`Escuro`], ['light', tl`Claro`]]} onChange={(theme) => p({ theme })} />
    <div className="look-row"><span>{tl`Destaque do tema`}</span><select aria-label={tl`Destaque do tema`} value={set.accent ?? 'azul'} onChange={(e) => { const { accent: _, ...rest } = look.colors ?? {}; p({ accent: e.target.value, look: { ...look, colors: rest } }); }}>{Object.entries(ACCENTS).map(([id, x]) => <option key={id} value={id}>{x.label}</option>)}</select></div>
    <div className="swatches" role="group" aria-label={tl`Cores próprias`}>{(Object.keys(COLOR_LABEL) as LookColor[]).filter((k) => k !== 'border').map((k) => <label key={k}><Color value={shown(k)} label={COLOR_LABEL[k]} onChange={(v) => color(k, v)} />{COLOR_LABEL[k]}</label>)}</div>
    {look.colors && Object.keys(look.colors).length > 0 && <button className="link" onClick={() => save({ colors: undefined })}>{tl`Voltar às cores do tema`}</button>}
    <Check label={tl`Alto contraste`} on={!!set.contrast} onChange={(contrast) => p({ contrast })} note={tl`Textos secundários, bordas e foco do teclado mais fortes.`} />
    <h3>{tl`Animações`}</h3>
    <Seg label={tl`Movimento da tela e do cubo`} value={look.motion ?? (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'off' : 'smooth')} opts={[['smooth', tl`Suaves`], ['fast', tl`Rápidas`], ['off', tl`Desligadas`]]} onChange={(motion) => save({ motion })} />
    <h3>{tl`Fontes`}</h3>
    <FontPick label={tl`Todo o site`} none={tl`Padrão (Rubik)`} value={look.font} onChange={(font) => save({ font })} /><FontPick label={tl`Tempo`} none={tl`A mesma do site`} value={look.timeFont} onChange={(timeFont) => save({ timeFont })} /><FontPick label={tl`Estatísticas`} none={tl`A mesma do site`} value={look.statFont} onChange={(statFont) => save({ statFont })} /><FontPick label="Widgets" none={tl`A mesma do site`} value={look.widgetFont} onChange={(widgetFont) => save({ widgetFont })} />
    <h3>{small ? tl`Tamanho` : tl`Posição e tamanho`}</h3>
    {!small && <><Seg label={tl`Painel da sessão`} value={look.side ?? 'left'} opts={[['left', tl`Esquerda`], ['right', tl`Direita`], ['top', tl`Em cima`], ['bottom', tl`Embaixo`]]} onChange={(side) => save({ side })} />
    <Seg label="Widgets" value={pos} opts={[['left', tl`Esquerda`], ['right', tl`Direita`], ['top', tl`Em cima`], ['bottom', tl`Embaixo`]]} onChange={(tray) => save({ tray })} />
    <Seg label={tl`Alinhar widgets`} value={look.trayAt ?? (col ? 'start' : 'center')} opts={[['start', col ? tl`No topo` : tl`À esquerda`], ['center', tl`No centro`], ['end', col ? tl`No rodapé` : tl`À direita`]]} onChange={(trayAt) => save({ trayAt })} />
    <Seg label={tl`Centro do tempo`} value={look.center ?? 'screen'} opts={[['screen', tl`Na tela`], ['free', tl`Entre os painéis`]]} onChange={(center) => save({ center })} /></>}
    <Range label={tl`Tudo`} k="scale" unit="%" />{!phone && <Range label={tl`Tempo`} k="timeSize" unit="%" />}<Range label={tl`Scramble`} k="scrSize" unit="%" />{!phone && <Range label={tl`Cubo no centro`} k="cubeSize" unit="%" />}
    {!small && <Range label={tl`Largura da sessão`} k="sideW" unit=" px" />}{!small && (col ? <Range key="w" label={tl`Largura dos widgets`} k="trayW" unit=" px" /> : <Range key="h" label={tl`Altura dos widgets`} k="trayH" unit=" px" />)}
    <h3>{tl`Bordas`}</h3>
    <p className="k">{tl`Em painéis, janelas, botões e campos.`}</p>
    <Range label={tl`Cantos arredondados`} k="radius" unit=" px" /><Range label={tl`Espessura`} k="bdW" unit=" px" />
    {lookNum(look, 'bdW') > 0 && <><div className="look-row"><span>{tl`Cor da borda`}</span><Color value={shown('border')} label={tl`Cor da borda`} onChange={(v) => color('border', v)} /></div><Range label={tl`Opacidade da borda`} k="bdOp" unit="%" /><Range label={tl`Desfoque da borda`} k="bdBlur" unit=" px" /></>}
    <h3>{tl`Imagem de fundo`}</h3>
    <input ref={file} type="file" accept="image/*" hidden onChange={(e) => void pick(e.target.files?.[0])} />
    <div className="row"><button className="btn" onClick={() => file.current?.click()}>{look.image ? tl`Trocar imagem` : tl`Escolher imagem`}</button>{look.image && <button className="btn" onClick={() => { void bgImage.clear().catch(() => {}); save({ image: undefined }); }}>{tl`Tirar imagem`}</button>}</div>
    {bad && <p className="bad-t" role="alert">{tl`Não foi possível usar esta imagem.`}</p>}
    {look.image && <><Range label={tl`Desfoque da imagem`} k="imgBlur" unit=" px" /><Range label={tl`Escurecer com a cor de fundo`} k="imgDim" unit="%" /></>}
    <p className="k">{tl`A imagem fica só neste aparelho: não vai no backup nem no Google Drive.`}</p>
    <h3>{tl`Opacidade dos fundos`}</h3>
    <label className="range"><span>{tl`Todos juntos`}</span><input type="range" min={0} max={100} value={mix} onChange={(e) => { const v = +e.target.value; setMix(v); clearTimeout(t.current); t.current = setTimeout(() => save({ opSide: v, opTray: v, opStage: v, opHist: v, opScr: v }), 60); }} /><output>{mix}%</output></label>
    {!small && <Range label={tl`Painel da sessão`} k="opSide" unit="%" />}<Range label={tl`Lista de solves`} k="opHist" unit="%" /><Range label={tl`Scramble e textos do timer`} k="opScr" unit="%" /><Range label="Timer" k="opStage" unit="%" />{!small && <Range label="Widgets" k="opTray" unit="%" />}
    {(!small || look.image) && <Range label={tl`Desfoque atrás dos painéis`} k="glass" unit=" px" />}
    <h3>{tl`Cubo`}</h3>
    <ModelPick />
    <Check label={tl`Virar a cruz para baixo durante a solve`} note={tl`No Smart Cube sem giroscópio. Com giroscópio, o cubo na tela já segue a sua mão.`} on={set.cubeHold !== false} onChange={(cubeHold) => p({ cubeHold })} />
    <div className="look-row"><span>{tl`Cores do cubo`}</span><select aria-label={tl`Cores do cubo`} value={set.cube?.scheme ?? 'western'} onChange={(e) => p({ cube: { ...set.cube, scheme: e.target.value as 'western' | 'japanese' } })}>{Object.entries(SCHEMES).map(([id, x]) => <option key={id} value={id}>{x.label}</option>)}</select></div>
    <div className="swatches" role="group" aria-label={tl`Cor de cada face`}>{FACES.map((f) => <label key={f}><Color value={cubeColors(set.cube)[f]} label={tl`Cor da face ${FACE_LABEL[f]}`} onChange={(v) => p({ cube: { ...set.cube, custom: { ...set.cube?.custom, [f]: v } } })} />{FACE_LABEL[f]}</label>)}</div>
    <p className="k">{tl`Valem em 2D e 3D, do 2x2 ao 7x7, no Smart Cube e no treino. Os outros quebra-cabeças seguem as cores oficiais.`} {set.cube?.custom && <button className="link" onClick={() => p({ cube: { model: set.cube?.model, scheme: set.cube?.scheme } })}>{tl`Restaurar as cores do esquema`}</button>}</p>
    <div className="row end"><button className="btn" onClick={() => { p({ look: undefined, accent: undefined }); void bgImage.clear().catch(() => {}); }}>{tl`Restaurar todo o visual`}</button></div>
  </>);
}
/** Modelos do cubo, com a miniatura de cada um nas cores escolhidas. */
function ModelPick() {
  const { set, patchSettings } = useApp(), [pics, setPics] = useState<Partial<Record<CubeModel, string>>>({}), colors = JSON.stringify(cubeColors(set.cube));
  useEffect(() => { let on = true; const t = setTimeout(() => void import('../cube/thumb').then((x) => { if (on) setPics(x.cubeThumbs()); }).catch(() => { /* sem WebGL: ficam só os nomes */ }), 60); return () => { on = false; clearTimeout(t); }; }, [colors]);
  return (<div className="models" role="group" aria-label={tl`Modelo do cubo`}>{(Object.keys(MODELS) as CubeModel[]).map((m) => <button key={m} aria-pressed={modelOf(set.cube) === m} onClick={() => patchSettings({ cube: { ...set.cube, model: m } })}>{pics[m] ? <img src={pics[m]} alt="" width={80} height={80} /> : <i />}{MODELS[m]}</button>)}</div>);
}
/** Seletor de cor: o do sistema dispara a cada movimento, então grava depois de uma breve pausa. */
function Color({ value, label, onChange }: { value: string; label: string; onChange(v: string): void }) {
  const [v, setV] = useState(value), t = useRef<ReturnType<typeof setTimeout>>(undefined), F = useRef(onChange); F.current = onChange; useEffect(() => setV(value), [value]); useEffect(() => () => clearTimeout(t.current), []);
  return <input type="color" aria-label={label} value={v} onChange={(e) => { const x = e.target.value; setV(x); clearTimeout(t.current); t.current = setTimeout(() => F.current(x), 80); }} />;
}
