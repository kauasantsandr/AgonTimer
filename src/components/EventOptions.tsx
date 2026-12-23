import { EVENTS, GROUPS } from '../services/scrambles';
/** Opções de modalidade agrupadas, para qualquer <select>. `skip`: as que não servem ali. */
export const EventOptions = ({ skip = [] }: { skip?: string[] }) => <>{GROUPS.map((g) => <optgroup key={g.id} label={g.label}>{EVENTS.filter((e) => e.group === g.id && !e.old && !skip.includes(e.id)).map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}</optgroup>)}</>;
