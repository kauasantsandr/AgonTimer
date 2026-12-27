import { tl } from '../lib/i18n';
import { useEffect, useState } from 'react';
import { useApp } from '../store/AppStore';
import { FACES, FACE_LABEL, MODELS, SCHEMES, cubeColors, modelOf, type CubeModel } from '../lib/appearance';
import { Check } from './parts';
import { Color } from './lookParts';
/** Tudo do cubo: o que o Smart Cube faz na tela, a reconstrução e a aparência em 2D e 3D. Vale para todas as sessões. */
export function CubeTab() {
  const { set, patchSettings: p } = useApp();
  return (<>
    <h3>Smart Cube</h3>
    <Check label={tl`Cubo 3D no centro do timer`} note={tl`Quando o cubo está conectado. Vale para todas as sessões.`} on={set.cubeStage !== false} onChange={(cubeStage) => p({ cubeStage })} />
    <Check label={tl`Na solve, só o cubo, o tempo e o TPS`} note={tl`No método Smart Cube, no lugar do que está marcado em Durante a solve.`} on={set.cubeFocus !== false} onChange={(cubeFocus) => p({ cubeFocus })} />
    <Check label={tl`Virar a cruz para baixo durante a solve`} note={tl`No Smart Cube sem giroscópio. Com giroscópio, o cubo na tela já segue a sua mão.`} on={set.cubeHold !== false} onChange={(cubeHold) => p({ cubeHold })} />
    <h3>{tl`Reconstrução e GIF`}</h3>
    <Check label={tl`Previsão experimental de rotação`} note={tl`Na reconstrução e no GIF de solves sem giroscópio, tenta adivinhar como você virou o cubo. É só visual e pode errar; sem confiança suficiente, mostra a cruz embaixo.`} on={!!set.guessRot} onChange={(guessRot) => p({ guessRot })} />
    <Check label={tl`Estabilizar o giroscópio`} note={tl`Endireita o cubo e tira o tremor da mão na reconstrução e no GIF, também nas solves antigas. Desligado, mostra o movimento como foi medido.`} on={set.gyroSmooth !== false} onChange={(gyroSmooth) => p({ gyroSmooth })} />
    <h3>{tl`Aparência do cubo`}</h3>
    <ModelPick />
    <div className="look-row"><span>{tl`Cores do cubo`}</span><select aria-label={tl`Cores do cubo`} value={set.cube?.scheme ?? 'western'} onChange={(e) => p({ cube: { ...set.cube, scheme: e.target.value as 'western' | 'japanese' } })}>{Object.entries(SCHEMES).map(([id, x]) => <option key={id} value={id}>{x.label}</option>)}</select></div>
    <div className="swatches" role="group" aria-label={tl`Cor de cada face`}>{FACES.map((f) => <label key={f}><Color value={cubeColors(set.cube)[f]} label={tl`Cor da face ${FACE_LABEL[f]}`} onChange={(v) => p({ cube: { ...set.cube, custom: { ...set.cube?.custom, [f]: v } } })} />{FACE_LABEL[f]}</label>)}</div>
    <p className="k">{tl`Valem em 2D e 3D, do 2x2 ao 7x7, no Smart Cube e no treino. Os outros quebra-cabeças seguem as cores oficiais.`} {set.cube?.custom && <button className="link" onClick={() => p({ cube: { model: set.cube?.model, scheme: set.cube?.scheme } })}>{tl`Restaurar as cores do esquema`}</button>}</p>
  </>);
}
/** Modelos do cubo, com a miniatura de cada um nas cores escolhidas. */
function ModelPick() {
  const { set, patchSettings } = useApp(), [pics, setPics] = useState<Partial<Record<CubeModel, string>>>({}), colors = JSON.stringify(cubeColors(set.cube));
  useEffect(() => { let on = true; const t = setTimeout(() => void import('../cube/thumb').then((x) => { if (on) setPics(x.cubeThumbs()); }).catch(() => { /* sem WebGL: ficam só os nomes */ }), 60); return () => { on = false; clearTimeout(t); }; }, [colors]);
  return (<div className="models" role="group" aria-label={tl`Modelo do cubo`}>{(Object.keys(MODELS) as CubeModel[]).map((m) => <button key={m} aria-pressed={modelOf(set.cube) === m} onClick={() => patchSettings({ cube: { ...set.cube, model: m } })}>{pics[m] ? <img src={pics[m]} alt="" width={80} height={80} /> : <i />}{MODELS[m]}</button>)}</div>);
}
