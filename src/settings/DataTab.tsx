import { useEffect, useRef, useState } from 'react';
import { useApp } from '../store/AppStore';
import { backupText, readImport, type ImportFile } from '../lib/backup';
import { download, fileDate } from '../lib/download';
import { drive, type DriveFile } from '../lib/drive';
import type { DriveSync } from '../hooks/useDriveSync';
import { syncLabel } from '../components/SyncButton';
import { ImportDialog, many } from './ImportDialog';
import { DangerZone } from './DangerZone';
/** Backup e importação, em arquivo ou no Google Drive. O que chega é conferido numa janela antes de entrar; importar só acrescenta. */
export function DataTab({ sync, onClose }: { sync: DriveSync; onClose(): void }) {
  const a = useApp(), input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<ImportFile | null>(null), [msg, setMsg] = useState<{ bad?: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(''), [saved, setSaved] = useState<DriveFile[] | null>(null);
  const total = a.sessions.reduce((n, s) => n + s.solves.length, 0), text = () => backupText({ sessions: a.sessions, cur: a.cur, set: a.set });
  useEffect(() => { if (drive.enabled) drive.prepare().catch(() => { /* o erro aparece ao clicar */ }); }, []);
  /** Uma operação por vez, com o erro mostrado no alto da seção. */
  const run = async (label: string, f: () => Promise<void>) => { setMsg(null); setBusy(label); try { await f(); } catch (e) { setMsg({ bad: true, text: (e as Error).message }); } finally { setBusy(''); } };
  const pick = (f: File | undefined) => { if (input.current) input.current.value = ''; if (f) void run('file', async () => setFile(readImport(await f.text()))); };
  const save = () => download(`cubing-backup-${fileDate()}.json`, text(), 'application/json');
  const toDrive = () => run('save', async () => { await drive.login(); await drive.backup(`cubing-backup-${fileDate()}.json`, text()); setSaved(null); setMsg({ text: `Backup salvo no seu Google Drive: ${many(total, 'solve', 'solves')}.` }); });
  const when = (x: DriveFile) => new Date(x.createdTime).toLocaleString('pt-BR', { dateStyle: 'medium', timeStyle: 'short' });
  return (<>
    {msg && <p className={msg.bad ? 'cfg-msg bad-t' : 'cfg-msg ok-t'} role={msg.bad ? 'alert' : 'status'}>{msg.text}</p>}
    <p className="k">Você tem {many(a.sessions.length, 'sessão', 'sessões')} e {many(total, 'solve', 'solves')}, {sync.on ? 'guardados neste navegador e sincronizados com o seu Google Drive' : 'guardados só neste navegador: limpar os dados do site apaga tudo'}. O backup leva as sessões e os ajustes.</p>
    <h3>Arquivo</h3>
    <input ref={input} type="file" accept=".json,.txt,application/json,text/plain" hidden onChange={(e) => pick(e.target.files?.[0])} />
    <div className="row"><button className="btn primary" onClick={save}>Baixar backup</button><button className="btn" disabled={!!busy} onClick={() => input.current?.click()}>Importar arquivo</button></div>
    <p className="k">Importa o backup do AgonTimer, do csTimer (Export, Export to file), do UkraTimer (Export) e do CubeDesk (Export data). Nada é apagado, e solves repetidos não entram de novo.</p>
    {drive.enabled && <><h3>Sincronizar aparelhos</h3>
      <div className="row">{sync.on ? <><button className={sync.status.phase === 'login' ? 'btn primary' : 'btn'} disabled={!!busy || sync.status.phase === 'syncing'} onClick={() => void run('sync', sync.start)}>{sync.status.phase === 'login' ? 'Entrar de novo' : 'Sincronizar agora'}</button><button className="btn" onClick={sync.stop}>Desligar</button><span className="k" role="status">{syncLabel(sync.status)}</span></>
        : <button className="btn primary" disabled={!!busy} onClick={() => void run('sync', sync.start)}>{busy === 'sync' ? 'Ligando…' : 'Sincronizar pelo Google Drive'}</button>}</div>
      <p className="k">Ligue nos seus aparelhos com a mesma conta Google{sync.on && drive.email() ? ` (aqui: ${drive.email()})` : ''}. As sessões são buscadas ao abrir e enviadas depois de cada solve. Editar ou excluir num aparelho vale nos outros. O método e os ajustes continuam de cada um. <a className="link" href="/privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a></p>
      <h3>Backup no Google Drive</h3>
      <div className="row"><button className="btn primary" disabled={!!busy} onClick={() => void toDrive()}>{busy === 'save' ? 'Salvando…' : 'Salvar no Drive'}</button>
        <button className="btn" disabled={!!busy} onClick={() => void run('list', async () => { await drive.login(); setSaved(await drive.backups()); })}>{busy === 'list' ? 'Buscando…' : 'Restaurar do Drive'}</button></div>
      <p className="k">Cada backup vira um arquivo novo no seu Drive. O AgonTimer só enxerga os arquivos que ele criou.</p>
      {saved && (saved.length ? <ul className="order">{saved.map((x) => <li key={x.id}><label><span>{when(x)}<small>{x.name}{x.size ? ` · ${Math.max(1, Math.round(+x.size / 1024)).toLocaleString('pt-BR')} KB` : ''}</small></span></label><button className="btn" aria-label={`Restaurar o backup de ${when(x)}`} disabled={!!busy} onClick={() => void run(x.id, async () => { await drive.login(); setFile(readImport(await drive.read(x.id))); })}>{busy === x.id ? 'Abrindo…' : 'Restaurar'}</button></li>)}</ul> : <p className="k">Nenhum backup do AgonTimer neste Drive.</p>)}
    </>}
    <DangerZone sync={sync} onBackup={save} onCleared={onClose} />
    {file && <ImportDialog file={file} onClose={() => setFile(null)} onDone={(t) => { setFile(null); setMsg({ text: t }); }} />}
  </>);
}
