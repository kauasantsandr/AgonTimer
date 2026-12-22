import { useState } from 'react';
import { useApp } from '../store/AppStore';
import { KEY_ACTIONS, keyLabel, keyName, keymapOf, type KeyAction } from '../timer/keymap';
import { SWIPE_ACTIONS, SWIPE_DIRS, swipesOf, type SwipeAction } from '../timer/swipe';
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
export function KeysTab() {
  const { set, patchSettings: p } = useApp();
  return (<>
    <h3>Gestos no celular</h3><p className="k">Deslize o dedo na tela do Timer, com o tempo parado. No Smart Cube, "Penalidade" vira exclusão: quem decide a penalidade é o cubo.</p>
    <div className="swipes">{SWIPE_DIRS.map((d) => <label key={d.id}><span>{d.label}</span><select value={swipesOf(set.swipes)[d.id]} onChange={(e) => p({ swipes: { ...swipesOf(set.swipes), [d.id]: e.target.value as SwipeAction } })}>{SWIPE_ACTIONS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label>)}</div>
    {set.swipes && <button className="link" onClick={() => p({ swipes: undefined })}>Restaurar os gestos padrão</button>}
    <h3>De uma tecla</h3><p className="k">Clique e aperte a nova tecla (Esc desiste).</p>
    <dl className="keys">{KEY_ACTIONS.map((x) => <KeyEdit key={x.id} id={x.id} label={x.label} map={keymapOf(set.keys)} onSave={(k) => p({ keys: { ...keymapOf(set.keys), [x.id]: k } })} />)}</dl>
    {set.keys && <button className="link" onClick={() => p({ keys: undefined })}>Restaurar os atalhos padrão</button>}
    <h3>Fixos</h3><dl className="keys">{KEYS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
  </>);
}
