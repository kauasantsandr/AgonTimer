import { useApp } from '../store/AppStore';
import { EVENTS } from '../services/scrambles';
export function SessionBar({ events = false }: { events?: boolean }) {
  const a = useApp();
  return (<div className="row">
    <select value={a.cur} onChange={(e) => a.selectSession(e.target.value)}>{a.sessions.map((s) => <option key={s.id} value={s.id}>{s.name} · {EVENTS.find((x) => x.id === s.event)?.label}</option>)}</select>
    {events && <select value={a.session.event} onChange={(e) => a.setEvent(e.target.value)}>{EVENTS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select>}
    <button className="btn" onClick={() => { const n = prompt('Nome da nova sessão'); if (n) a.newSession(n, a.session.event); }}>Nova</button>
    <button className="btn" onClick={() => { const n = prompt('Renomear sessão', a.session.name); if (n) a.renameSession(n); }}>Renomear</button>
  </div>);
}
