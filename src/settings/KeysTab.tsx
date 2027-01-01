import { tl } from '../lib/i18n';
import { useState } from 'react';
import { useTouch } from '../hooks/useNarrow';
import { useApp } from '../store/AppStore';
import { GestureTour } from '../timer/GestureTour';
import { KEY_ACTIONS, START_KEY, STOP_KEY, altKeyOf, type KeyMode, keyLabel, keyName, keymapOf, type KeyAction } from '../timer/keymap';
import { PENALTY_BY, SWIPE_ACTIONS, SWIPE_DIRS, penaltyBy, swipesOf, type PenaltyBy, type SwipeAction } from '../timer/swipe';
const MODES: [KeyMode, string][] = [['space', tl`Só espaço`], ['any', tl`Qualquer tecla, menos Esc`]];
const KEYS = [['Esc', tl`Cancelar a preparação`], ['Alt+Z', tl`Excluir o último solve`], ['Alt+0', tl`Sem penalidade no último`], ['Alt+← / →', tl`Scramble anterior / próximo`], [tl`Alt+número ou letra`, tl`Trocar a modalidade (1 = Square-1, 2–7 = cubos, C, M, P, S)`]];
/** Um atalho: clicar e apertar a nova tecla, com ou sem Alt (ele é sempre exigido no uso). Recusa tecla reservada ou já usada por outra ação. */
function KeyEdit({ id, label, map, onSave }: { id: KeyAction; label: string; map: Record<KeyAction, string>; onSave(k: string): void }) {
  const [wait, setWait] = useState(false), [msg, setMsg] = useState('');
  const key = (e: React.KeyboardEvent) => {
    e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') { setWait(false); setMsg(''); return; }
    if (/^(Alt|AltGraph|Control|Shift|Meta)$/.test(e.key)) return; // ainda falta a tecla da combinação
    const k = keyName(altKeyOf(e)), other = KEY_ACTIONS.find((a) => a.id !== id && map[a.id] === k);
    if (!k) return setMsg(tl`Essa tecla não pode ser atalho.`);
    if (other) return setMsg(tl`Já é o atalho de "${other.label}".`);
    onSave(k); setWait(false); setMsg('');
  };
  return (<div><dt><button className="btn key" aria-label={tl`Atalho de ${label}: ${keyLabel(map[id])}. Clique para trocar`} onClick={() => { setWait(true); setMsg(''); }} onKeyDown={wait ? key : undefined} onBlur={() => { setWait(false); setMsg(''); }}>{wait ? tl`Aperte uma tecla…` : keyLabel(map[id])}</button></dt><dd>{label}{msg && <small className="bad-t"> · {msg}</small>}</dd></div>);
}
export function KeysTab() {
  const { set, patchSettings: p } = useApp(), touch = useTouch(), [tour, setTour] = useState(false);
  const mode = (label: string, value: KeyMode, onChange: (v: KeyMode) => void) => <label><span>{label}</span><select value={value} onChange={(e) => onChange(e.target.value as KeyMode)}>{MODES.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></label>;
  return (<>
    {!touch && <><h3>{tl`Iniciar e parar o tempo`}</h3><p className="k">{tl`Vale para o teclado. No celular, é sempre pelo toque; o mouse não inicia nem para.`}</p>
    <div className="swipes">{mode(tl`Iniciar com`, set.startKey ?? START_KEY, (startKey) => p({ startKey }))}{mode(tl`Parar com`, set.stopKey ?? STOP_KEY, (stopKey) => p({ stopKey }))}</div></>}
    <h3>{tl`Penalidade no celular`}</h3><p className="k">{tl`Como dar +2 ou DNF e excluir a última solve. Os gestos de scramble e de painéis continuam nos três casos.`}</p>
    <div className="swipes"><label><span>{tl`Penalidade e exclusão`}</span><select value={penaltyBy(set.penBy)} onChange={(e) => p({ penBy: e.target.value as PenaltyBy })}>{PENALTY_BY.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label></div>
    {touch && <button className="btn" onClick={() => setTour(true)}>{tl`Ver o guia dos gestos`}</button>}{tour && <GestureTour onClose={() => setTour(false)} />}
    <h3>{tl`Gestos no celular`}</h3><p className="k">{tl`Deslize o dedo na tela do Timer, com o tempo parado. No Smart Cube, "Penalidade" vira exclusão: quem decide a penalidade é o cubo.`}</p>
    <div className="swipes">{SWIPE_DIRS.map((d) => <label key={d.id}><span>{d.label}</span><select value={swipesOf(set.swipes)[d.id]} onChange={(e) => p({ swipes: { ...swipesOf(set.swipes), [d.id]: e.target.value as SwipeAction } })}>{SWIPE_ACTIONS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label>)}</div>
    {set.swipes && <button className="link" onClick={() => p({ swipes: undefined })}>{tl`Restaurar os gestos padrão`}</button>}
    {!touch && <><h3>{tl`Com Alt`}</h3><p className="k">{tl`Todo atalho usa Alt, para nenhuma tecla solta ativar algo sem querer. Clique e aperte a nova tecla (Esc desiste).`}</p>
    <dl className="keys">{KEY_ACTIONS.map((x) => <KeyEdit key={x.id} id={x.id} label={x.label} map={keymapOf(set.keys)} onSave={(k) => p({ keys: { ...keymapOf(set.keys), [x.id]: k } })} />)}</dl>
    {set.keys && <button className="link" onClick={() => p({ keys: undefined })}>{tl`Restaurar os atalhos padrão`}</button>}
    <h3>{tl`Fixos`}</h3><dl className="keys">{KEYS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></>}
  </>);
}
