import { tl } from '../lib/i18n';
import { useId, useState, type ReactNode } from 'react';
import type { Scope } from '../lib/scope';
/** Campo numérico: só grava valores válidos, sem brigar com a digitação. */
export function Num({ value, min, max, step, onSave, label }: { value: number; min: number; max: number; step: number; label: string; onSave(v: number): void }) {
  const [t, setT] = useState(String(value));
  const done = () => { const v = Math.min(max, Math.max(min, Math.round(+t))); if (t.trim() && Number.isFinite(v)) { onSave(v); setT(String(v)); } else setT(String(value)); };
  return <input type="number" aria-label={label} min={min} max={max} step={step} value={t} onChange={(e) => setT(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') done(); }} />;
}
export const Check = ({ label, on, note, onChange }: { label: string; on: boolean; note?: string; onChange(v: boolean): void }) => <label className="opt"><input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} /><span>{label}{note && <small>{note}</small>}</span></label>;
/** Linha de um ajuste do timer: nome, controle e onde ele vale. */
export function Row({ label, note, scope, onScope, children }: { label: string; note?: string; scope: Scope; onScope(s: Scope): void; children: ReactNode }) {
  const id = useId();
  return (<div className="cfg-row" role="group" aria-labelledby={id}><div className="cfg-name"><span id={id}>{label}</span>{note && <small>{note}</small>}</div>
    <div className="cfg-ctl">{children}</div>
    <div className="seg small" role="group" aria-label={tl`Onde vale: ${label}`}>{([['global', tl`Global`], ['session', tl`Sessão`]] as const).map(([s, l]) => <button key={s} className={scope === s ? 'on' : ''} aria-pressed={scope === s} onClick={() => onScope(s)}>{l}</button>)}</div></div>);
}
