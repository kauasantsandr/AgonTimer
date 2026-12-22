import { useApp } from '../store/AppStore';
import { ACCENTS, FACES, FACE_LABEL, SCHEMES, cubeColors } from '../lib/appearance';
import { Check } from './parts';
export function LookTab() {
  const { set, patchSettings: p } = useApp();
  return (<>
    <label className="opt col">Tema<select value={set.theme} onChange={(e) => p({ theme: e.target.value as 'dark' | 'light' })}><option value="dark">Escuro</option><option value="light">Claro</option></select></label>
    <label className="opt col">Cor de destaque<select value={set.accent ?? 'azul'} onChange={(e) => p({ accent: e.target.value })}>{Object.entries(ACCENTS).map(([id, x]) => <option key={id} value={id}>{x.label}</option>)}</select></label>
    <Check label="Alto contraste" on={!!set.contrast} onChange={(contrast) => p({ contrast })} note="Textos secundários, bordas e foco do teclado mais fortes." />
    <h3>Cubo 3D</h3>
    <label className="opt col">Cores do cubo<select value={set.cube?.scheme ?? 'western'} onChange={(e) => p({ cube: { ...set.cube, scheme: e.target.value as 'western' | 'japanese' } })}>{Object.entries(SCHEMES).map(([id, x]) => <option key={id} value={id}>{x.label}</option>)}</select></label>
    <div className="swatches" role="group" aria-label="Cor de cada face">{FACES.map((f) => <label key={f}><input type="color" aria-label={`Cor da face ${FACE_LABEL[f]}`} value={cubeColors(set.cube)[f]} onChange={(e) => p({ cube: { ...set.cube, custom: { ...set.cube?.custom, [f]: e.target.value } } })} />{FACE_LABEL[f]}</label>)}</div>
    <p className="k">Valem para o cubo 3D (Smart Cube, salas e reconstrução). O desenho 2D do scramble segue as cores oficiais. {set.cube?.custom && <button className="link" onClick={() => p({ cube: { scheme: set.cube?.scheme } })}>Restaurar as cores do esquema</button>}</p>
  </>);
}
