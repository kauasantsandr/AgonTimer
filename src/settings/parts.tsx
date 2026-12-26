import { tl } from '../lib/i18n';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { scopeOf, type Scope, type ScopedKey } from '../lib/scope';
import { useApp } from '../store/AppStore';
/** Campo numérico: só grava valores válidos, sem brigar com a digitação. */
export function Num({ value, min, max, step, onSave, label }: { value: number; min: number; max: number; step: number; label: string; onSave(v: number): void }) {
  const [t, setT] = useState(String(value));
  const done = () => { const v = Math.min(max, Math.max(min, Math.round(+t))); if (t.trim() && Number.isFinite(v)) { onSave(v); setT(String(v)); } else setT(String(value)); };
  return <input type="number" aria-label={label} min={min} max={max} step={step} value={t} onChange={(e) => setT(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') done(); }} />;
}
/** Controle deslizante: grava depois de uma breve pausa, para arrastar não reescrever os dados a cada pixel. Dois cliques voltam ao padrão. Clicar no valor permite digitá-lo: Enter ou sair do campo grava, Esc desiste. */
export function Slider({ label, value, min, max, step, def, unit, bare, onSave }: { label: string; value: number; min: number; max: number; step: number; def: number; unit: string; /** o nome já está ao lado */ bare?: boolean; onSave(v: number): void }) {
  const [v, setV] = useState(value), t = useRef<ReturnType<typeof setTimeout>>(undefined), S = useRef(onSave); S.current = onSave;
  useEffect(() => setV(value), [value]); useEffect(() => () => clearTimeout(t.current), []);
  const [typed, setTyped] = useState<string | null>(null), back = useRef(false);
  const done = (save: boolean, refocus = false) => {
    if (typed == null) return; back.current = refocus; setTyped(null); const n = parseFloat(typed.replace(',', '.')); if (!save || !Number.isFinite(n)) return;
    const x = Math.min(max, Math.max(min, Math.round(n))); clearTimeout(t.current); setV(x); if (x !== value) S.current(x);
  };
  return (<div className={bare ? 'range bare' : 'range'}>{!bare && <span>{label}</span>}<input type="range" aria-label={label} min={min} max={max} step={step} value={v} onDoubleClick={() => S.current(def)} onChange={(e) => { const x = +e.target.value; setV(x); clearTimeout(t.current); t.current = setTimeout(() => S.current(x), 60); }} />
    {typed == null ? <button className="range-v" autoFocus={back.current} aria-label={tl`${label}: ${v + unit}. Clique para digitar`} title={tl`Clique para digitar`} onClick={() => setTyped(String(v))}>{v}{unit}</button>
      : <input className="range-v" inputMode="numeric" autoFocus maxLength={6} aria-label={label} value={typed} onFocus={(e) => e.target.select()} onChange={(e) => setTyped(e.target.value)} onBlur={() => done(true)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); done(true, true); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false, true); } }} />}</div>);
}
export const Check = ({ label, on, note, onChange }: { label: string; on: boolean; note?: string; onChange(v: boolean): void }) => <label className="opt"><input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} /><span>{label}{note && <small>{note}</small>}</span></label>;
/** Linha de um ajuste do timer: nome, controle e onde ele vale. */
export function Row({ label, note, scope, onScope, children }: { label: string; note?: string; scope: Scope; onScope(s: Scope): void; children: ReactNode }) {
  const id = useId();
  return (<div className="cfg-row" role="group" aria-labelledby={id}><div className="cfg-name"><span id={id}>{label}</span>{note && <small>{note}</small>}</div>
    <div className="cfg-ctl">{children}</div>
    <div className="seg small" role="group" aria-label={tl`Onde vale: ${label}`}>{([['global', tl`Global`], ['session', tl`Sessão`]] as const).map(([s, l]) => <button key={s} className={scope === s ? 'on' : ''} aria-pressed={scope === s} onClick={() => onScope(s)}>{l}</button>)}</div></div>);
}
/** Onde o ajuste vale e como mudar isso. A chave remonta o campo numérico quando o valor em uso troca junto. */
export function useScope() {
  const a = useApp();
  return (key: ScopedKey) => ({ scope: scopeOf(a.session, key), onScope: (s: 'global' | 'session') => a.setScope(key, s) });
}
export const Toggle = ({ on, label, onChange }: { on: boolean; label: string; onChange(v: boolean): void }) => <input type="checkbox" role="switch" aria-label={label} checked={on} onChange={(e) => onChange(e.target.checked)} />;
