import { useState } from 'react';
import { useApp } from '../store/AppStore';
import { INSPECTION } from '../timer/mode';
import { VERSION } from '../version';
import { KEY_ACTIONS, keyLabel, keyName, keymapOf, type KeyAction } from '../timer/keymap';
import { ACCENTS, FACES, FACE_LABEL, SCHEMES, cubeColors } from '../lib/appearance';
/** Campo numérico: só grava valores válidos, sem brigar com a digitação. */
function Num({ value, min, max, step, onSave, label }: { value: number; min: number; max: number; step: number; label: string; onSave(v: number): void }) {
  const [t, setT] = useState(String(value));
  const done = () => { const v = Math.min(max, Math.max(min, Math.round(+t))); if (t.trim() && Number.isFinite(v)) { onSave(v); setT(String(v)); } else setT(String(value)); };
  return <input type="number" aria-label={label} min={min} max={max} step={step} value={t} onChange={(e) => setT(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') done(); }} />;
}
const KEYS = [['Espaço', 'Preparar e iniciar'], ['Qualquer tecla', 'Parar'], ['Esc', 'Cancelar a preparação'], ['Ctrl+1 / 2 / 3', 'Sem penalidade / +2 / DNF no último'], ['Alt+← / →', 'Scramble anterior / próximo'], ['Alt+número ou letra', 'Trocar a modalidade (1 = Square-1, 2–7 = cubos, C, M, P, S)']];
/** Um atalho de uma tecla: clicar e apertar a nova tecla. Recusa tecla reservada ou já usada por outra ação. */
function KeyEdit({ id, label, map, onSave }: { id: KeyAction; label: string; map: Record<KeyAction, string>; onSave(k: string): void }) {
  const [wait, setWait] = useState(false), [msg, setMsg] = useState('');
  const key = (e: React.KeyboardEvent) => {
    e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') { setWait(false); setMsg(''); return; }
    const k = keyName(e.key), other = KEY_ACTIONS.find((a) => a.id !== id && map[a.id] === k);
    if (!k) return setMsg('Essa tecla não pode ser atalho.');
    if (other) return setMsg(`Já é o atalho de "${other.label}".`);
    onSave(k); setWait(false); setMsg('');
  };
  return (<div><dt><button className="btn key" aria-label={`Atalho de ${label}: ${keyLabel(map[id])}. Clique para trocar`} onClick={() => { setWait(true); setMsg(''); }} onKeyDown={wait ? key : undefined} onBlur={() => { setWait(false); setMsg(''); }}>{wait ? 'Aperte uma tecla…' : keyLabel(map[id])}</button></dt><dd>{label}{msg && <small className="bad-t"> · {msg}</small>}</dd></div>);
}
export function SettingsView() {
  const { set, patchSettings: p } = useApp();
  const check = (label: string, on: boolean, f: (v: boolean) => void, note?: string) => <label className="opt"><input type="checkbox" checked={on} onChange={(e) => f(e.target.checked)} /><span>{label}{note && <small>{note}</small>}</span></label>;
  return (<div className="narrow"><h2>Perfil e ajustes</h2><p className="sub">Salvos neste navegador.</p>
    <h3>Perfil</h3>
    <label className="opt col">Nome nas salas<input value={set.name} maxLength={40} onChange={(e) => p({ name: e.target.value })} /></label>
    <label className="opt col">Tema<select value={set.theme} onChange={(e) => p({ theme: e.target.value as 'dark' | 'light' })}><option value="dark">Escuro</option><option value="light">Claro</option></select></label>
    <h3>Aparência</h3>
    <label className="opt col">Cor de destaque<select value={set.accent ?? 'azul'} onChange={(e) => p({ accent: e.target.value })}>{Object.entries(ACCENTS).map(([id, x]) => <option key={id} value={id}>{x.label}</option>)}</select></label>
    {check('Alto contraste', !!set.contrast, (contrast) => p({ contrast }), 'Textos secundários, bordas e foco do teclado mais fortes.')}
    <label className="opt col">Cores do cubo<select value={set.cube?.scheme ?? 'western'} onChange={(e) => p({ cube: { ...set.cube, scheme: e.target.value as 'western' | 'japanese' } })}>{Object.entries(SCHEMES).map(([id, x]) => <option key={id} value={id}>{x.label}</option>)}</select></label>
    <div className="swatches" role="group" aria-label="Cor de cada face">{FACES.map((f) => <label key={f}><input type="color" aria-label={`Cor da face ${FACE_LABEL[f]}`} value={cubeColors(set.cube)[f]} onChange={(e) => p({ cube: { ...set.cube, custom: { ...set.cube?.custom, [f]: e.target.value } } })} />{FACE_LABEL[f]}</label>)}</div>
    <p className="k" style={{ marginTop: -6, marginBottom: 14 }}>Valem para o cubo 3D (Smart Cube, salas e reconstrução). O desenho 2D do scramble segue as cores oficiais. {set.cube?.custom && <button className="link" onClick={() => p({ cube: { scheme: set.cube?.scheme } })}>Restaurar as cores do esquema</button>}</p>
    <h3>Timer</h3>
    {INSPECTION && check('Inspeção antes do solve', set.insp, (insp) => p({ insp }), 'Passar do limite vale +2; mais de 2 segundos além dele, DNF.')}
    {INSPECTION && set.insp && <div className="opt col">Duração da inspeção (segundos)<Num label="Duração da inspeção" value={set.inspS ?? 15} min={3} max={60} step={1} onSave={(inspS) => p({ inspS })} /></div>}
    <p className="k" style={{ marginBottom: 14 }}>O método (Cubo Smart, digitação, Smart Timer ou teclado) e a fonte do tempo são escolhidos no Timer, para cada sessão.</p>
    <div className="opt col">Tempo segurando para iniciar (ms)<Num label="Tempo segurando para iniciar" value={set.hold} min={0} max={1500} step={50} onSave={(hold) => p({ hold })} /></div>
    {check('Esconder os painéis durante o solve', set.focus !== false, (focus) => p({ focus }))}
    <h3>Online Battle</h3>
    <label className="opt col">Servidor<input value={set.serverUrl} onChange={(e) => p({ serverUrl: e.target.value })} /></label>
    <h3>Atalhos</h3><dl className="keys">{KEYS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    <p className="k" style={{ margin: '14px 0 6px' }}>Atalhos de uma tecla, no Timer: clique e aperte a nova tecla (Esc desiste).</p>
    <dl className="keys">{KEY_ACTIONS.map((x) => <KeyEdit key={x.id} id={x.id} label={x.label} map={keymapOf(set.keys)} onSave={(k) => p({ keys: { ...keymapOf(set.keys), [x.id]: k } })} />)}</dl>
    {set.keys && <button className="link" onClick={() => p({ keys: undefined })}>Restaurar os atalhos padrão</button>}
    <p className="k" style={{ marginTop: 24 }}>CUBING v{VERSION}</p></div>);
}
