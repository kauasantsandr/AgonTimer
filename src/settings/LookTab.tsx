import { tl } from '../lib/i18n';
import { useRef, useState } from 'react';
import { useApp } from '../store/AppStore';
import { ACCENTS, accentVars } from '../lib/appearance';
import { COLOR_LABEL, FONTS, LOOKS, lookNum, type LookColor } from '../lib/look';
import { BASE, MAX_THEMES, addTheme, pickTheme, removeTheme, renameTheme, switchMode, themesOf } from '../lib/themes';
import { uid } from '../store/persistence';
import { Ask, type Question } from '../components/Dialog';
import { bgImage } from '../lib/bgImage';
import { useNarrow } from '../hooks/useNarrow';
import { Check, Slider } from './parts';
import { Color, Range, Seg, useLookPatch } from './lookParts';
/** O --pb de cada tema, em styles.css. */ const GOLD = { dark: '#ffc83d', light: '#8f6400' };
/** Fonte da lista, ou o nome de uma instalada no aparelho. */
function FontPick({ label, value, none, onChange }: { label: string; value?: string; none: string; onChange(v: string | undefined): void }) {
  const own = value != null && !FONTS.includes(value), [other, setOther] = useState(own), [text, setText] = useState(own ? value : '');
  return (<div className="look-row"><span>{label}</span><div className="row"><select aria-label={label} value={other ? '*' : value ?? ''} onChange={(e) => { const v = e.target.value; setOther(v === '*'); if (v !== '*') onChange(v || undefined); }}><option value="">{none}</option>{FONTS.map((f) => <option key={f}>{f}</option>)}<option value="*">{tl`Outra, instalada aqui`}</option></select>
    {other && <input aria-label={tl`${label}: nome da fonte instalada`} placeholder={tl`Nome da fonte`} maxLength={60} value={text} onChange={(e) => setText(e.target.value)} onBlur={() => onChange(text.trim() || undefined)} onKeyDown={(e) => { if (e.key === 'Enter') onChange(text.trim() || undefined); }} />}</div></div>);
}
export function LookTab() {
  const { set, patchSettings: p } = useApp(), look = set.look ?? {}, save = useLookPatch(), file = useRef<HTMLInputElement>(null), [bad, setBad] = useState(false), small = useNarrow(); // na tela pequena a sessão é gaveta e os widgets, uma folha embaixo: a opacidade deles não tem efeito
  const { list: themes, id: themeId } = themesOf(set), theme = themes.find((t) => t.id === themeId)!, [ask, setAsk] = useState<Question | null>(null), at = `${themeId} ${set.theme}`;
  const auto = { ...BASE[set.theme], accent: accentVars(set.accent, set.theme).ac }, shown = (k: LookColor) => look.colors?.[k] ?? (k === 'time' || k === 'scr' ? look.colors?.text ?? auto.text : auto[k]);
  const color = (k: LookColor, v?: string) => { const { [k]: _, ...rest } = look.colors ?? {}; save({ colors: v ? { ...rest, [k]: v } : rest }); };
  const pick = async (f?: File) => { if (file.current) file.current.value = ''; if (!f) return; try { await bgImage.set(f); setBad(false); save({ image: true }); } catch { setBad(true); } };
  /** "Tudo" move as cinco opacidades juntas. */
  const all = Math.round((lookNum(look, 'opSide') + lookNum(look, 'opTray') + lookNum(look, 'opStage') + lookNum(look, 'opHist') + lookNum(look, 'opScr')) / 5);
  return (<>
    <h3>{tl`Perfil de tema`}</h3>
    <div className="look-row"><select aria-label={tl`Perfil de tema`} value={themeId} onChange={(e) => p(pickTheme(set, e.target.value))}>{themes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
      <div className="row tight"><button className="btn" disabled={themes.length >= MAX_THEMES} onClick={() => setAsk({ title: tl`Novo perfil de tema`, text: tl`Começa como uma cópia do atual, que fica guardado como está.`, value: tl`Tema ${themes.length + 1}`, ok: tl`Criar`, onOk: (n) => p(addTheme(set, n, uid())) })}>{tl`Novo`}</button>
        <button className="btn" onClick={() => setAsk({ title: tl`Renomear perfil`, value: theme.name, ok: tl`Salvar`, onOk: (n) => p(renameTheme(set, n)) })}>{tl`Renomear`}</button>
        <button className="btn" disabled={themes.length < 2} onClick={() => setAsk({ title: tl`Excluir o perfil "${theme.name}"?`, text: tl`Os visuais claro e escuro dele serão apagados.`, ok: tl`Excluir perfil`, danger: true, onOk: () => p(removeTheme(set)) })}>{tl`Excluir`}</button></div></div>
    <Seg label={tl`Modo`} value={set.theme} opts={[['dark', tl`Escuro`], ['light', tl`Claro`]]} onChange={(m) => p(switchMode(set, m))} />
    <p className="k">{tl`Cada modo tem as próprias cores, fontes, bordas e opacidades: o que você muda abaixo vale só para o modo escolhido aqui. O perfil é salvo sozinho.`}</p>
    <h3>{tl`Visuais prontos`}</h3>
    <div className="row tight">{LOOKS.map((x) => <button key={x.id} className="tag" onClick={() => p({ ...(x.look.colors ? switchMode(set, 'dark') : {}), look: { side: look.side, tray: look.tray, trayAt: look.trayAt, center: look.center, image: look.image, motion: look.motion, ...x.look } })}>{x.look.colors && <i className="chip" style={{ background: x.look.colors.accent }} />}{x.label}</button>)}</div>
    <h3>{tl`Cores`}</h3>
    <div className="look-row"><span>{tl`Destaque do tema`}</span><select aria-label={tl`Destaque do tema`} value={set.accent ?? 'azul'} onChange={(e) => { const { accent: _, ...rest } = look.colors ?? {}; p({ accent: e.target.value, look: { ...look, colors: rest } }); }}>{Object.entries(ACCENTS).map(([id, x]) => <option key={id} value={id}>{x.label}</option>)}</select></div>
    <div className="swatches" role="group" aria-label={tl`Cores próprias`}>{(Object.keys(COLOR_LABEL) as LookColor[]).filter((k) => k !== 'border').map((k) => <label key={k}><Color value={shown(k)} label={COLOR_LABEL[k]} onChange={(v) => color(k, v)} />{COLOR_LABEL[k]}</label>)}</div>
    {look.colors && Object.keys(look.colors).length > 0 && <button className="link" onClick={() => save({ colors: undefined })}>{tl`Voltar às cores do tema`}</button>}
    <Seg label={tl`Recorde na lista de solves`} value={set.pbMark ?? 'color'} opts={[['color', tl`Cor`], ['rainbow', tl`Arco-íris`], ['off', tl`Sem destaque`]]} onChange={(pbMark) => p({ pbMark })} />
    {(set.pbMark ?? 'color') === 'color' && <div className="look-row"><span>{tl`Cor do recorde`}</span><div className="row">{set.pbColor && <button className="link" onClick={() => p({ pbColor: undefined })}>{tl`Voltar ao dourado`}</button>}<Color value={set.pbColor ?? GOLD[set.theme]} label={tl`Cor do recorde`} onChange={(pbColor) => p({ pbColor })} /></div></div>}
    <Check label={tl`Alto contraste`} on={!!set.contrast} onChange={(contrast) => p({ contrast })} note={tl`Textos secundários, bordas e foco do teclado mais fortes.`} />
    <h3>{tl`Animações`}</h3>
    <Seg label={tl`Movimento da tela e do cubo`} value={look.motion ?? (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'off' : 'smooth')} opts={[['smooth', tl`Suaves`], ['fast', tl`Rápidas`], ['off', tl`Desligadas`]]} onChange={(motion) => save({ motion })} />
    <h3>{tl`Fontes`}</h3>
    <FontPick key={`font ${at}`} label={tl`Todo o site`} none={tl`Padrão (Rubik)`} value={look.font} onChange={(font) => save({ font })} /><FontPick key={`timeFont ${at}`} label={tl`Tempo`} none={tl`A mesma do site`} value={look.timeFont} onChange={(timeFont) => save({ timeFont })} /><FontPick key={`statFont ${at}`} label={tl`Estatísticas`} none={tl`A mesma do site`} value={look.statFont} onChange={(statFont) => save({ statFont })} /><FontPick key={`widgetFont ${at}`} label="Widgets" none={tl`A mesma do site`} value={look.widgetFont} onChange={(widgetFont) => save({ widgetFont })} />
    <h3>{tl`Bordas`}</h3>
    <p className="k">{tl`Em painéis, janelas, botões e campos.`}</p>
    <Range label={tl`Cantos arredondados`} k="radius" unit=" px" /><Range label={tl`Espessura`} k="bdW" unit=" px" />
    {lookNum(look, 'bdW') > 0 && <><div className="look-row"><span>{tl`Cor da borda`}</span><Color value={shown('border')} label={tl`Cor da borda`} onChange={(v) => color('border', v)} /></div><Range label={tl`Opacidade da borda`} k="bdOp" unit="%" /><Range label={tl`Desfoque da borda`} k="bdBlur" unit=" px" /></>}
    <h3>{tl`Imagem de fundo`}</h3>
    <input ref={file} type="file" accept="image/*" hidden onChange={(e) => void pick(e.target.files?.[0])} />
    <div className="row"><button className="btn" onClick={() => file.current?.click()}>{look.image ? tl`Trocar imagem` : tl`Escolher imagem`}</button>{look.image && <button className="btn" onClick={() => { void bgImage.clear().catch(() => {}); save({ image: undefined }); }}>{tl`Tirar imagem`}</button>}</div>
    <p className="k">{tl`Tamanho ideal: 2560 × 1440 no computador ou 1080 × 2400, em pé, no celular. Imagens maiores são reduzidas, e as bordas podem ser cortadas para preencher a tela.`}</p>
    {bad && <p className="bad-t" role="alert">{tl`Não foi possível usar esta imagem.`}</p>}
    {look.image && <><Range label={tl`Desfoque da imagem`} k="imgBlur" unit=" px" /><Range label={tl`Escurecer com a cor de fundo`} k="imgDim" unit="%" /></>}
    <p className="k">{tl`A imagem fica só neste aparelho: não vai no backup nem no Google Drive.`}</p>
    <h3>{tl`Opacidade dos fundos`}</h3>
    <Slider label={tl`Todos juntos`} value={all} min={0} max={100} step={1} def={all} unit="%" onSave={(v) => save({ opSide: v, opTray: v, opStage: v, opHist: v, opScr: v })} />
    {!small && <Range label={tl`Painel da sessão`} k="opSide" unit="%" />}<Range label={tl`Lista de solves`} k="opHist" unit="%" /><Range label={tl`Scramble e textos do timer`} k="opScr" unit="%" /><Range label="Timer" k="opStage" unit="%" />{!small && <Range label="Widgets" k="opTray" unit="%" />}
    {(!small || look.image) && <Range label={tl`Desfoque atrás dos painéis`} k="glass" unit=" px" />}
    <div className="row end"><button className="btn" onClick={() => { p({ look: undefined, alt: undefined, accent: undefined, pbMark: undefined, pbColor: undefined }); void bgImage.clear().catch(() => {}); }}>{tl`Restaurar todo o visual`}</button></div>
    {ask && <Ask q={ask} onClose={() => setAsk(null)} />}
  </>);
}
