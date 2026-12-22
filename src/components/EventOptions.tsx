import { EVENTS, GROUPS } from '../services/scrambles';
/** Opções de modalidade agrupadas (WCA, não oficiais, treino de casos), para qualquer <select>. */
export const EventOptions = () => <>{GROUPS.map((g) => <optgroup key={g.id} label={g.label}>{EVENTS.filter((e) => e.group === g.id).map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}</optgroup>)}</>;
