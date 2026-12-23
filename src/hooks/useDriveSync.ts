import { tl } from '../lib/i18n';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { useApp } from '../store/AppStore';
import { readSync } from '../lib/backup';
import { NeedLogin, drive } from '../lib/drive';
import { fingerprint, syncMerge, syncText } from '../lib/sync';
import { uid } from '../store/persistence';
export interface SyncStatus { phase: 'off' | 'idle' | 'syncing' | 'login' | 'error'; at?: number; error?: string }
/** Espera depois da última mudança antes de enviar, e intervalo para buscar o que outro aparelho fez. */
const SETTLE = 4000, POLL = 60_000;
/**
 * Sincroniza as sessões com o Google Drive: ao abrir, depois de cada mudança, ao voltar para a aba e a cada minuto com ela à vista.
 * `busy`: há uma tentativa em andamento; nada é buscado nem aplicado até ela acabar.
 */
export function useDriveSync(app: ReturnType<typeof useApp>, busy: boolean) {
  const [on, setOn] = useState(drive.auto), [status, setStatus] = useState<SyncStatus>({ phase: on ? 'idle' : 'off' });
  const R = useRef({ app, busy }); R.current = { app, busy };
  const active = useRef(on), running = useRef(false), again = useRef(false);
  /** Última revisão do Drive já juntada aqui, e o resumo do que ela tem. */ const seen = useRef<{ rev: string; print: string } | null>(null);
  const run = useCallback(async () => {
    if (!active.current) return;
    if (running.current || R.current.busy) { again.current = true; return; }
    if (!drive.ready()) return setStatus((s) => ({ ...s, phase: 'login' }));
    if (!navigator.onLine) return;
    running.current = true; again.current = false; setStatus((s) => ({ ...s, phase: 'syncing' }));
    try {
      const files = await drive.syncFiles(), rev = files.map((f) => `${f.id}@${f.headRevisionId}`).join();
      if (!files.length || rev !== seen.current?.rev) {
        const docs = await Promise.all(files.map(async (f) => readSync(await drive.read(f.id))));
        if (R.current.busy || !active.current) { again.current = true; return; } // uma solve começou enquanto o arquivo baixava
        for (const doc of docs) if (!R.current.app.applySync((d) => { const x = syncMerge(d, doc, drive.known(), uid); return fingerprint(x) === fingerprint(d) ? d : x; })) throw new Error(tl`As sessões do Drive não cabem no espaço deste navegador.`);
        seen.current = { rev, print: docs.length === 1 ? fingerprint(docs[0]) : '' };
      }
      const d = R.current.app.data(), print = fingerprint(d);
      if (print !== seen.current!.print) { const x = await drive.putSync(syncText(d), files[0]?.id); seen.current = { rev: files.length > 1 ? '' : `${x.id}@${x.headRevisionId}`, print }; }
      drive.setKnown(d.sessions.map((s) => s.id));
      setStatus({ phase: 'idle', at: Date.now() });
    } catch (e) { setStatus((s) => (e instanceof NeedLogin ? { ...s, phase: 'login' } : { ...s, phase: 'error', error: (e as Error).message })); }
    finally { running.current = false; if (!active.current) setStatus({ phase: 'off' }); }
  }, []);
  useEffect(() => { // ao abrir
    if (!on) return; if (drive.ready()) return void run();
    void drive.prepare().catch(() => {}); void drive.renewOnOpen().then((away) => { if (!away) void run(); });
  }, []); // eslint-disable-line
  useEffect(() => { // depois de cada mudança, com uma folga; também o que ficou esperando a solve acabar
    if (!on || busy) return; const t = setTimeout(() => { if (again.current || fingerprint(R.current.app.data()) !== seen.current?.print) void run(); }, SETTLE); return () => clearTimeout(t);
  }, [on, busy, app.sessions, app.gone, app.del, run]);
  useEffect(() => {
    if (!on) return; const look = () => { if (document.visibilityState === 'visible') void run(); }, t = setInterval(look, POLL);
    document.addEventListener('visibilitychange', look); addEventListener('online', look);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', look); removeEventListener('online', look); };
  }, [on, run]);
  /** Liga ou renova o acesso; só funciona num clique, porque pode abrir a janela do Google. Lança o erro para quem chamou mostrar. */
  const start = async () => {
    try { await drive.login(); } catch (e) { if (active.current) setStatus((s) => ({ ...s, phase: 'login' })); throw e; }
    drive.setAuto(true); active.current = true; setOn(true); await run();
  };
  const stop = () => { drive.setAuto(false); active.current = false; seen.current = null; setOn(false); setStatus({ phase: 'off' }); };
  return { on, status, start, stop };
}
export type DriveSync = ReturnType<typeof useDriveSync>;
