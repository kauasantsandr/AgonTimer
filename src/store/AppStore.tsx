import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Penalty, Session, Settings, Solve, Source } from '../types';
import { isDuplicate } from '../lib/dedupe';
const KEY = 'cubing.v2';
interface Data { sessions: Session[]; cur: string; set: Settings }
const uid = () => Math.random().toString(36).slice(2, 10);
const DEF: Data = { sessions: [{ id: 's1', name: 'Sessão 1', event: '333', solves: [] }], cur: 's1',
  set: { theme: 'dark', insp: true, hold: 300, name: 'Cubista', serverUrl: `http://${window.location.hostname}:3001` } };
function load(): Data {
  try {
    const v2 = localStorage.getItem(KEY); if (v2) return { ...DEF, ...JSON.parse(v2) };
    const v1 = localStorage.getItem('cubing.v1'); // migra dados do protótipo
    if (v1) { const o = JSON.parse(v1); return { sessions: o.sessions.map((s: any) => ({ id: 's' + s.id, name: s.name, event: '333', solves: s.solves.map((x: any) => ({ id: uid(), c: '', ...x })) })), cur: 's' + o.cur, set: { ...DEF.set, ...o.set } }; }
  } catch { /* ignora */ }
  return DEF;
}
interface Ctx extends Data {
  session: Session; trash: Solve | null;
  /** Retorna false se for duplicado (evento repetido do dispositivo). */ addSolve(t: number, pen: Penalty, scr: string, extra?: { src?: Source; mv?: string }): boolean; patchSolve(id: string, p: Partial<Solve>): void;
  removeSolve(id: string): void; restore(): void;
  newSession(name: string, event: string): void; renameSession(name: string): void; selectSession(id: string): void; setEvent(e: string): void;
  patchSettings(p: Partial<Settings>): void;
}
const C = createContext<Ctx>(null!);
export const useApp = () => useContext(C);
export function AppProvider({ children }: { children: ReactNode }) {
  const [d, setD] = useState<Data>(load); const [trash, setTrash] = useState<Solve | null>(null);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* quota */ } document.documentElement.dataset.theme = d.set.theme; }, [d]);
  const recent = useRef<Solve[]>([]); const sessionRef = useRef<Session>(null!);
  const session = d.sessions.find((s) => s.id === d.cur) ?? d.sessions[0];
  sessionRef.current = session;
  const patchSession = (f: (s: Session) => Session) => setD((p) => ({ ...p, sessions: p.sessions.map((s) => (s.id === p.cur ? f(s) : s)) }));
  const api = useMemo<Ctx>(() => ({
    ...d, session, trash,
    addSolve: (t, pen, scr, extra) => {
      const src = extra?.src ?? 'timer', now = Date.now(); recent.current = recent.current.filter((x) => now - x.ts < 10000);
      if (isDuplicate([...sessionRef.current.solves, ...recent.current], { t, scr, src }, now)) return false;
      const solve: Solve = { id: uid(), t, pen, scr, c: '', ts: now, src, ...(extra?.mv ? { mv: extra.mv } : {}) };
      recent.current.push(solve); patchSession((s) => ({ ...s, solves: [...s.solves, solve] })); return true;
    },
    patchSolve: (id, p) => patchSession((s) => ({ ...s, solves: s.solves.map((x) => (x.id === id ? { ...x, ...p } : x)) })),
    removeSolve: (id) => { const x = session.solves.find((y) => y.id === id); if (x) setTrash(x); patchSession((s) => ({ ...s, solves: s.solves.filter((y) => y.id !== id) })); },
    restore: () => { if (!trash) return; patchSession((s) => ({ ...s, solves: [...s.solves, trash].sort((a, b) => a.ts - b.ts) })); setTrash(null); },
    newSession: (name, event) => setD((p) => { const id = 's' + uid(); return { ...p, sessions: [...p.sessions, { id, name, event, solves: [] }], cur: id }; }),
    renameSession: (name) => patchSession((s) => ({ ...s, name })),
    selectSession: (id) => setD((p) => ({ ...p, cur: id })),
    setEvent: (event) => patchSession((s) => ({ ...s, event })),
    patchSettings: (p) => setD((x) => ({ ...x, set: { ...x.set, ...p } })),
  }), [d, trash]); // eslint-disable-line
  return <C.Provider value={api}>{children}</C.Provider>;
}
