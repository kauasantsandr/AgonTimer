import { useEffect, useRef, useState } from 'react';
import { useApp } from '../store/AppStore';
import { RANGES, lookNum, type Look, type LookNum } from '../lib/look';
import { Slider } from './parts';
/** Peças das seções de Aparência, Layout e Cubo. */
/** Um número do visual, com os limites e o padrão dele. */
export function Range({ label, k, unit }: { label: string; k: LookNum; unit: string }) { const { set } = useApp(), save = useLookPatch(), [min, max, def] = RANGES[k]; return <Slider label={label} value={lookNum(set.look, k)} min={min} max={max} step={max - min > 150 ? 2 : 1} def={def} unit={unit} onSave={(v) => save({ [k]: v })} />; }
export function useLookPatch() { const { set, patchSettings } = useApp(); return (p: Partial<Look>) => patchSettings({ look: { ...set.look, ...p } }); }
export const Seg = <T extends string>({ label, value, opts, onChange }: { label: string; value: T; opts: [T, string][]; onChange(v: T): void }) => <div className="look-row"><span>{label}</span><div className="seg small" role="group" aria-label={label}>{opts.map(([id, l]) => <button key={id} className={value === id ? 'on' : ''} aria-pressed={value === id} onClick={() => onChange(id)}>{l}</button>)}</div></div>;
/** Seletor de cor: o do sistema dispara a cada movimento, então grava depois de uma breve pausa. */
export function Color({ value, label, onChange }: { value: string; label: string; onChange(v: string): void }) {
  const [v, setV] = useState(value), t = useRef<ReturnType<typeof setTimeout>>(undefined), F = useRef(onChange); F.current = onChange; useEffect(() => setV(value), [value]); useEffect(() => () => clearTimeout(t.current), []);
  return <input type="color" aria-label={label} value={v} onChange={(e) => { const x = e.target.value; setV(x); clearTimeout(t.current); t.current = setTimeout(() => F.current(x), 80); }} />;
}
