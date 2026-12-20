import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Penalty, Session, Settings, Solve, Source } from '../types';
import { isDuplicate } from '../lib/dedupe';
import { KEY, openStore, uid, type Data } from './persistence';
const DEF: Data = { sessions: [{ id: 's1', name: 'Sessão 1', event: '333', solves: [] }], cur: 's1',
  set: { theme: 'dark', insp: true, hold: 300, name: 'Cubista', serverUrl: `http://${window.location.hostname}:3001` } };
interface Ctx extends Data {
  session: Session; trash: Solve | null;
  /** Retorna false se for duplicado (evento repetido do dispositivo) ou se o tempo for inválido. */ addSolve(t: number, pen: Penalty, scr: string, extra?: { src?: Source; mv?: string }): boolean; patchSolve(id: string, p: Partial<Solve>): void;
  removeSolve(id: string): void; restore(): void;
  newSession(name: string, event: string): void; renameSession(name: string): void; selectSession(id: string): void; setEvent(e: string): void;
  patchSettings(p: Partial<Settings>): void;
}
const C = createContext<Ctx>(null!);
export const useApp = () => useContext(C);
export function AppProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => openStore(localStorage, DEF));
  const [d, setD] = useState<Data>(store.get); const [trash, setTrash] = useState<Solve | null>(null);
  const commit = (f: (p: Data) => Data) => setD(store.commit(f));
  useEffect(() => { document.documentElement.dataset.theme = d.set.theme; }, [d.set.theme]);
  useEffect(() => { // outra aba gravou
    const on = (e: StorageEvent) => { if (e.key === KEY && e.newValue) setD(store.sync()); };
    addEventListener('storage', on); return () => removeEventListener('storage', on);
  }, [store]);
  const recent = useRef<Solve[]>([]);
  const current = (p: Data) => p.sessions.find((s) => s.id === p.cur) ?? p.sessions[0];
  const session = current(d);
  const patchSession = (f: (s: Session) => Session) => commit((p) => ({ ...p, sessions: p.sessions.map((s) => (s.id === p.cur ? f(s) : s)) }));
  const api = useMemo<Ctx>(() => ({
    ...d, session, trash,
    addSolve: (t, pen, scr, extra) => {
      if (!Number.isFinite(t) || t < 0) return false;
      const src = extra?.src ?? 'timer', now = Date.now(); recent.current = recent.current.filter((x) => now - x.ts < 10000);
      if (isDuplicate([...current(store.get()).solves, ...recent.current], { t, scr, src }, now)) return false;
      const solve: Solve = { id: uid(), t, pen, scr, c: '', ts: now, src, ...(extra?.mv ? { mv: extra.mv } : {}) };
      recent.current.push(solve); store.own(solve.id); patchSession((s) => ({ ...s, solves: [...s.solves, solve] })); return true;
    },
    patchSolve: (id, p) => patchSession((s) => ({ ...s, solves: s.solves.map((x) => (x.id === id ? { ...x, ...p } : x)) })),
    removeSolve: (id) => { const x = session.solves.find((y) => y.id === id); if (x) setTrash(x); store.disown(id); patchSession((s) => ({ ...s, solves: s.solves.filter((y) => y.id !== id) })); },
    restore: () => { if (!trash) return; store.own(trash.id); patchSession((s) => ({ ...s, solves: [...s.solves.filter((x) => x.id !== trash.id), trash].sort((a, b) => a.ts - b.ts) })); setTrash(null); },
    newSession: (name, event) => commit((p) => { const id = 's' + uid(); return { ...p, sessions: [...p.sessions, { id, name, event, solves: [] }], cur: id }; }),
    renameSession: (name) => patchSession((s) => ({ ...s, name })),
    selectSession: (id) => commit((p) => ({ ...p, cur: id })),
    setEvent: (event) => patchSession((s) => ({ ...s, event })),
    patchSettings: (p) => commit((x) => ({ ...x, set: { ...x.set, ...p } })),
  }), [d, trash]); // eslint-disable-line
  return <C.Provider value={api}>{children}</C.Provider>;
}
