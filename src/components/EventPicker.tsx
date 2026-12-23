import { tl } from '../lib/i18n';
import { FAMILIES, GROUPS, eventDef, familyOf, variantLabel } from '../services/scrambles';
/** Modalidade em dois passos: o quebra-cabeça e, quando ele tem mais de uma, a variação (OH, Blind, treino de PLL…). */
export function EventPicker({ value, onChange }: { value: string; onChange(event: string): void }) {
  const fam = familyOf(value), groups = GROUPS.map((g) => ({ ...g, list: fam.events.filter((e) => eventDef(e)!.group === g.id) })).filter((g) => g.list.length);
  const change = (e: React.ChangeEvent<HTMLSelectElement>) => { e.currentTarget.blur(); onChange(e.target.value); }; // sem foco, a barra de espaço volta a ser do timer
  const opt = (e: string) => <option key={e} value={e}>{variantLabel(e)}</option>;
  return (<div className="ev-pick">
    <select aria-label={tl`Modalidade`} value={fam.events[0]} onChange={change}>{GROUPS.map((g) => { const list = FAMILIES.filter((f) => eventDef(f.events[0])!.group === g.id); return list.length > 0 && <optgroup key={g.id} label={g.label}>{list.map((f) => <option key={f.id} value={f.events[0]}>{f.label}</option>)}</optgroup>; })}</select>
    {fam.events.length > 1 && <select aria-label={tl`Variação`} value={value} onChange={change}>{groups.length > 1 ? groups.map((g) => <optgroup key={g.id} label={g.label}>{g.list.map(opt)}</optgroup>) : fam.events.map(opt)}</select>}
  </div>);
}
