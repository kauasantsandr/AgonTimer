/** Instalação (PWA) e uso sem internet. O service worker (scripts/sw.js) só existe no build. */
interface State { canInstall: boolean; installed: boolean; offline: boolean }
type InstallEvent = Event & { prompt(): Promise<unknown> };
let state: State = { canInstall: false, installed: false, offline: false }, ask: InstallEvent | null = null;
const subs = new Set<() => void>(), put = (p: Partial<State>) => { state = { ...state, ...p }; subs.forEach((f) => f()); };
export const pwa = {
  get: () => state, subscribe: (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; },
  /** O convite do navegador só serve uma vez. */ async install() { const e = ask; ask = null; put({ canInstall: false }); await e?.prompt(); },
  start() {
    put({ installed: matchMedia('(display-mode:standalone)').matches });
    addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e as InstallEvent; put({ canInstall: true }); });
    addEventListener('appinstalled', () => { ask = null; put({ canInstall: false, installed: true }); });
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).then(() => put({ offline: true })).catch(() => { /* sem service worker, o site segue normal, só com internet */ });
  },
};
