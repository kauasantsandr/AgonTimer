import { tl } from '../lib/i18n';
import { renameLegacySessions } from '../lib/sessionNames';
import { useLook } from '../hooks/useLook';
import { cubePalette } from '../cube/colors';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Penalty, Session, SessionSettings, Settings, Solve, Source } from '../types';
import { effective, splitPatch, withScope, type Scope, type ScopedKey } from '../lib/scope';
import { mergeImport, replaceImport, type Incoming } from '../lib/backup';
import { cleanRelay, relayOf, sameEvent } from '../lib/relay';
import { isDuplicate } from '../lib/dedupe';
import { KEY, openStore, uid, type Data } from './persistence';
import { clearSolves, restoreSolves, wipeStorage } from './wipe';
import { bgImage } from '../lib/bgImage';
import { defaultServerUrl, migrateServerUrl } from '../lib/serverUrl';
const DEF: Data = { sessions: [{ id: 's1', name: tl`Sessão 1`, event: '333', solves: [] }], cur: 's1',
  set: { theme: 'dark', insp: false, hold: 300, name: tl`Cubista`, serverUrl: defaultServerUrl(import.meta.env.VITE_SERVER_URL, window.location.hostname) } };
export type Trash = { solve: Solve; sid: string } | { session: Session } | { /** exclusão de todos os solves: as sessões como eram */ all: Session[] };
interface Ctx extends Data {
  session: Session; /** ajustes que valem na sessão atual: os globais com as trocas dela */ eff: Settings; /** última exclusão, que pode ser desfeita */ trash: Trash | null;
  /** Retorna o id gravado, ou null se for duplicado (evento repetido do dispositivo) ou se o tempo for inválido. `sid`: sessão de destino (padrão: a atual). */
  addSolve(t: number, pen: Penalty, scr: string, extra?: { src?: Source; mv?: string; f0?: string; gy?: string; sid?: string; fm?: number; sol?: string; mb?: [number, number]; ph?: number[]; /** scramble fixo: repetir o scramble não indica evento duplicado */ repeat?: boolean }): string | null;
  patchSolve(id: string, p: Partial<Solve>): void; removeSolve(id: string): void; restore(): void; dropTrash(): void;
  /** Esvazia todas as sessões; `restore` desfaz. */ removeAllSolves(): void; /** Apaga tudo deste navegador e recarrega a página. Não tem volta. */ resetAll(): Promise<void>;
  /** Método e fonte do tempo da sessão atual. */ setTiming(p: Pick<Session, 'method' | 'clock'>): void;
  newSession(name: string, event: string): void; renameSession(name: string): void; selectSession(id: string): void; removeSession(id: string): void;
  /** Vai para a sessão da modalidade, sem misturar modalidades numa mesma sessão; cria uma se não houver. */ goToEvent(event: string, /** cubos do relay personalizado */ relay?: string): void;
  patchSettings(p: Partial<Settings>): void;
  /** Ajustes do timer: cada um é gravado onde ele vale, na sessão ou no global. */ patchTimer(p: SessionSettings): void; setScope(key: ScopedKey, scope: Scope): void;
  /** Junta sessões de um arquivo ou, com `replace`, troca todas por elas. null: não coube no navegador, e nada mudou. */ importSessions(list: (Incoming & { event: string })[], set?: Partial<Settings>, replace?: boolean): { sessions: number; solves: number } | null;
  /** Dados gravados agora, sem esperar a tela atualizar. */ data(): Data;
  /** Aplica a junção com outro aparelho. false: não coube no navegador, e nada mudou. */ applySync(f: (d: Data) => Data): boolean;
}
const C = createContext<Ctx>(null!);
export const useApp = () => useContext(C);
export function AppProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => openStore(localStorage, DEF));
  const [d, setD] = useState<Data>(store.get); const [trash, setTrash] = useState<Trash | null>(null);
  const commit = (f: (p: Data) => Data) => setD(store.commit(f));
  useEffect(() => { cubePalette.set(d.set.cube); }, [d.set.cube]);
  useEffect(() => { // padrão antigo do servidor, salvo antes de VITE_SERVER_URL existir
    const url = migrateServerUrl(store.get().set.serverUrl, DEF.set.serverUrl, window.location.hostname);
    if (url) commit((x) => ({ ...x, set: { ...x.set, serverUrl: url } }));
  }, [store]); // eslint-disable-line
  useEffect(() => { // sessões antigas com o nome da modalidade viram "Sessão N"
    if (renameLegacySessions(store.get().sessions) !== store.get().sessions) commit((x) => ({ ...x, sessions: renameLegacySessions(x.sessions) }));
  }, [store]); // eslint-disable-line
  useEffect(() => { // outra aba gravou
    const on = (e: StorageEvent) => { if (e.key !== KEY) return; if (e.newValue) return setD(store.sync()); store.close(); location.reload(); /* o app foi resetado em outra aba */ };
    addEventListener('storage', on); return () => removeEventListener('storage', on);
  }, [store]);
  const recent = useRef<Solve[]>([]);
  const current = (p: Data) => p.sessions.find((s) => s.id === p.cur) ?? p.sessions[0];
  const session = current(d), eff = useMemo(() => effective(d.set, session.set), [d.set, session.set]);
  useLook(d.set, eff.scrSize);
  const patchSession = (f: (s: Session) => Session, sid?: string) => commit((p) => ({ ...p, sessions: p.sessions.map((s) => (s.id === (sid ?? p.cur) ? f(s) : s)) }));
  const addSession = (p: Data, name: string, event: string, relay?: string): Data => { const id = 's' + uid(); return { ...p, sessions: [...p.sessions, { id, name, event, solves: [], ...(relay ? { relay } : {}) }], cur: id }; };
  const api = useMemo<Ctx>(() => ({
    ...d, session, eff, trash,
    addSolve: (t, pen, scr, extra) => {
      if (!Number.isFinite(t) || t < 0) return null;
      const src = extra?.src ?? 'timer', now = Date.now(), p = store.get(); recent.current = recent.current.filter((x) => now - x.ts < 10000);
      const to = p.sessions.find((s) => s.id === extra?.sid) ?? current(p);
      // O núcleo do timer já garante um registro por tentativa manual; a trava existe para eventos repetidos de dispositivos.
      if (src !== 'timer' && isDuplicate([...to.solves, ...recent.current], { t, scr, src, repeat: extra?.repeat }, now)) return null;
      const solve: Solve = { id: uid(), t, pen, scr, c: '', ts: now, src, ...(extra?.mv ? { mv: extra.mv } : {}), ...(extra?.f0 ? { f0: extra.f0 } : {}), ...(extra?.gy ? { gy: extra.gy } : {}), ...(extra?.fm != null ? { fm: extra.fm } : {}), ...(extra?.sol ? { sol: extra.sol } : {}), ...(extra?.mb ? { mb: extra.mb } : {}), ...(extra?.ph?.length ? { ph: extra.ph } : {}) };
      recent.current.push(solve); store.own(solve.id); patchSession((s) => ({ ...s, solves: [...s.solves, solve] }), to.id); return solve.id;
    },
    patchSolve: (id, p) => commit((x) => ({ ...x, sessions: x.sessions.map((s) => (s.solves.some((y) => y.id === id) ? { ...s, solves: s.solves.map((y) => (y.id === id ? { ...y, ...p, m: Date.now() } : y)) } : s)) })),
    removeSolve: (id) => {
      const s = store.get().sessions.find((y) => y.solves.some((x) => x.id === id)); if (!s) return;
      setTrash({ solve: s.solves.find((x) => x.id === id)!, sid: s.id }); store.disown(id);
      commit((p) => ({ ...p, gone: { ...p.gone, [id]: Date.now() }, sessions: p.sessions.map((y) => (y.id === s.id ? { ...y, solves: y.solves.filter((x) => x.id !== id) } : y)) }));
    },
    restore: () => {
      if (!trash) return;
      if ('all' in trash) commit((p) => restoreSolves(p, trash.all, uid));
      else if ('session' in trash) { const x = { ...trash.session, id: 's' + uid() }; commit((p) => ({ ...p, sessions: [...p.sessions, x], cur: x.id })); } // id novo: o antigo segue marcado como excluído
      else { const { sid } = trash, solve = { ...trash.solve, m: Date.now() }; store.own(solve.id); // editado depois da exclusão: volta também nos outros aparelhos
         patchSession((s) => ({ ...s, solves: [...s.solves.filter((x) => x.id !== solve.id), solve].sort((a, b) => a.ts - b.ts) }), store.get().sessions.some((s) => s.id === sid) ? sid : undefined); }
      setTrash(null);
    },
    dropTrash: () => setTrash(null),
    removeAllSolves: () => {
      let old: Session[] = []; commit((p) => { old = p.sessions; return clearSolves(p); });
      for (const s of old) for (const x of s.solves) store.disown(x.id); recent.current = []; setTrash({ all: old });
    },
    resetAll: async () => {
      store.close(); await bgImage.clear().catch(() => { /* sem IndexedDB não há imagem */ });
      wipeStorage(sessionStorage, localStorage); location.reload();
    },
    newSession: (name, event) => commit((p) => { const now = current(p); return addSession(p, name, event, now.event === event ? relayOf(now) : undefined); }),
    renameSession: (name) => patchSession((s) => ({ ...s, name, m: Date.now() })),
    setTiming: (p) => patchSession((s) => ({ ...s, ...p })),
    selectSession: (id) => commit((p) => ({ ...p, cur: id })),
    removeSession: (id) => {
      const x = store.get().sessions.find((s) => s.id === id); if (!x) return;
      setTrash({ session: x });
      commit((p) => {
        const rest = p.sessions.filter((s) => s.id !== id), del = [...(p.del ?? []), id];
        if (!rest.length) return { ...addSession({ ...p, sessions: [] }, tl`Sessão 1`, x.event, relayOf(x)), del };
        return { ...p, del, sessions: rest, cur: p.cur === id ? (rest.find((s) => sameEvent(s, x)) ?? rest.find((s) => s.event === x.event) ?? rest[0]).id : p.cur };
      });
    },
    goToEvent: (event, cubes) => commit((p) => {
      const now = current(p), relay = event === 'relay' ? cleanRelay(cubes) ?? relayOf({ event }) : undefined, to = { event, relay }; if (sameEvent(now, to)) return p;
      const used = (s: Session) => s.solves.at(-1)?.ts ?? 0, same = p.sessions.filter((s) => sameEvent(s, to)).sort((a, b) => used(b) - used(a))[0];
      if (same) return { ...p, cur: same.id };
      // Sessões novas se chamam "Sessão N", contadas dentro da modalidade.
      const name = tl`Sessão ${p.sessions.filter((s) => sameEvent(s, to)).length + 1}`;
      if (!now.solves.length) return { ...p, sessions: p.sessions.map((s) => (s.id === now.id ? { ...s, event, relay, name, m: Date.now() } : s)) };
      return addSession(p, name, event, relay);
    }),
    patchSettings: (p) => commit((x) => ({ ...x, set: { ...x.set, ...p } })),
    patchTimer: (p) => commit((x) => { const s = current(x), { own, global } = splitPatch(s, p); return { ...x, set: { ...x.set, ...global }, sessions: Object.keys(own).length ? x.sessions.map((y) => (y === s ? { ...y, set: { ...y.set, ...own } } : y)) : x.sessions }; }),
    setScope: (key, scope) => commit((x) => { const s = current(x); return { ...x, sessions: x.sessions.map((y) => (y === s ? withScope(y, x.set, key, scope) : y)) }; }),
    importSessions: (list, set, replace) => {
      let before!: Data, done = { sessions: 0, solves: 0 };
      commit((x) => { before = x; const r = (replace ? replaceImport : mergeImport)(x, list, uid); done = r; return set ? { ...r.data, set: { ...r.data.set, ...set } } : r.data; });
      if (!store.saved()) { commit(() => before); return null; }
      if (replace) { for (const s of before.sessions) for (const x of s.solves) store.disown(x.id); recent.current = []; setTrash(null); }
      return { sessions: done.sessions, solves: done.solves };
    },
    data: () => store.get(),
    applySync: (f) => { let before!: Data; commit((x) => { before = x; return f(x); }); if (store.saved()) return true; commit(() => before); return false; },
  }), [d, trash]); // eslint-disable-line
  return <C.Provider value={api}>{children}</C.Provider>;
}
