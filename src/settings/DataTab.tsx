import { LOCALE, tl } from '../lib/i18n';
import { useEffect, useRef, useState } from 'react';
import { useApp } from '../store/AppStore';
import { backupText, readImport, type ImportFile } from '../lib/backup';
import { csTimerFile, csTimerText } from '../lib/cstimer';
import { download, fileDate } from '../lib/download';
import { drive, type DriveFile } from '../lib/drive';
import type { DriveSync } from '../hooks/useDriveSync';
import { syncLabel } from '../components/SyncButton';
import { ImportDialog, many } from './ImportDialog';
import { DangerZone } from './DangerZone';
import { ExportDialog } from '../panels/ExportDialog';
import { Ask, type Question } from '../components/Dialog';
/** Backup e importação, em arquivo ou no Google Drive. O que chega é conferido numa janela antes de entrar; importar acrescenta ou, se a pessoa escolher, substitui. */
export function DataTab({ sync, onClose }: { sync: DriveSync; onClose(): void }) {
  const a = useApp(), input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<ImportFile | null>(null), [msg, setMsg] = useState<{ bad?: boolean; text: string } | null>(null);
  const [exp, setExp] = useState(false);
  const [busy, setBusy] = useState(''), [saved, setSaved] = useState<DriveFile[] | null>(null), [ask, setAsk] = useState<Question | null>(null);
  const total = a.sessions.reduce((n, s) => n + s.solves.length, 0), text = () => backupText({ sessions: a.sessions, cur: a.cur, set: a.set });
  useEffect(() => { if (drive.enabled) drive.prepare().catch(() => { /* o erro aparece ao clicar */ }); }, []);
  /** Uma operação por vez, com o erro mostrado no alto da seção. */
  const run = async (label: string, f: () => Promise<void>) => { setMsg(null); setBusy(label); try { await f(); } catch (e) { setMsg({ bad: true, text: (e as Error).message }); } finally { setBusy(''); } };
  const pick = (f: File | undefined) => { if (input.current) input.current.value = ''; if (f) void run('file', async () => setFile(readImport(await f.text()))); };
  const save = () => download(`cubing-backup-${fileDate()}.json`, text(), 'application/json');
  const toDrive = () => run('save', async () => { await drive.login(); await drive.backup(`cubing-backup-${fileDate()}.json`, text()); setSaved(null); setMsg({ text: tl`Backup salvo no seu Google Drive: ${many(total, 'solve', 'solves')}.` }); });
  const overwrite = () => run('over', async () => { await drive.login(); const n = await drive.replaceBackups(`cubing-backup-${fileDate()}.json`, text()); setSaved(null); setMsg({ text: tl`Backup salvo com ${many(total, 'solve', 'solves')}. ${n ? tl`${many(n, tl`backup antigo foi`, tl`backups antigos foram`)} para a lixeira do Drive.` : tl`Não havia backup antigo.`}` }); });
  /** A sincronização para antes: ligada, ela gravaria o arquivo de novo. */
  const wipeDrive = () => run('wipe', async () => { await drive.login(); sync.stop(); const n = await drive.clear(); setSaved(null); setMsg({ text: n ? tl`${many(n, tl`arquivo do AgonTimer foi`, tl`arquivos do AgonTimer foram`)} para a lixeira do Drive. A sincronização está desligada neste aparelho.` : tl`Não havia nada do AgonTimer neste Drive.` }); });
  const when = (x: DriveFile) => new Date(x.createdTime).toLocaleString(LOCALE, { dateStyle: 'medium', timeStyle: 'short' });
  return (<>
    {msg && <p className={msg.bad ? 'cfg-msg bad-t' : 'cfg-msg ok-t'} role={msg.bad ? 'alert' : 'status'}>{msg.text}</p>}
    <p className="k">{tl`Você tem ${many(a.sessions.length, tl`sessão`, tl`sessões`)} e ${many(total, 'solve', 'solves')}, ${sync.on ? tl`guardados neste navegador e sincronizados com o seu Google Drive` : tl`guardados só neste navegador: limpar os dados do site apaga tudo`}. O backup leva as sessões e os ajustes.`}</p>
    <h3>{tl`Arquivo`}</h3>
    <input ref={input} type="file" accept=".json,.txt,application/json,text/plain" hidden onChange={(e) => pick(e.target.files?.[0])} />
    <div className="row"><button className="btn primary" onClick={save}>{tl`Baixar backup`}</button><button className="btn" disabled={!!busy} onClick={() => input.current?.click()}>{tl`Importar arquivo`}</button><button className="btn" disabled={!a.session.solves.length} onClick={() => setExp(true)}>{tl`Exportar sessão`}</button><button className="btn" disabled={!total} onClick={() => download(csTimerFile(), csTimerText(a.sessions), 'text/plain;charset=utf-8')}>{tl`Exportar para o csTimer`}</button></div>
    {exp && <ExportDialog onClose={() => setExp(false)} />}
    <p className="k">{tl`Importa o backup do AgonTimer, do csTimer (Export, Export to file), do UkraTimer (Export) e do CubeDesk (Export data). Antes de entrar, você escolhe entre adicionar às sessões atuais ou substituir tudo.`}</p>
    <p className="k">{tl`O arquivo para o csTimer leva todas as sessões e também serve em outros timers que leem esse formato. Ao importar no csTimer, ele substitui tudo o que está lá: exporte de lá antes. Para restaurar aqui, use o backup, que guarda mais dados.`}</p>
    {drive.enabled && <><h3>{tl`Sincronizar aparelhos`}</h3>
      <div className="row">{sync.on ? <><button className={sync.status.phase === 'login' ? 'btn primary' : 'btn'} disabled={!!busy || sync.status.phase === 'syncing'} onClick={() => void run('sync', sync.start)}>{sync.status.phase === 'login' ? tl`Entrar de novo` : tl`Sincronizar agora`}</button><button className="btn" onClick={sync.stop}>{tl`Desligar`}</button><span className="k" role="status">{syncLabel(sync.status)}</span></>
        : <button className="btn primary" disabled={!!busy} onClick={() => void run('sync', sync.start)}>{busy === 'sync' ? tl`Ligando…` : tl`Sincronizar pelo Google Drive`}</button>}</div>
      <p className="k">{tl`Ligue nos seus aparelhos com a mesma conta Google${sync.on && drive.email() ? tl` (aqui: ${drive.email()})` : ''}. As sessões são buscadas ao abrir e enviadas depois de cada solve. Editar ou excluir num aparelho vale nos outros. O método e os ajustes continuam de cada um.`} <a className="link" href="/privacidade.html" target="_blank" rel="noopener">{tl`Política de Privacidade`}</a></p>
      <h3>{tl`Backup no Google Drive`}</h3>
      <div className="row"><button className="btn primary" disabled={!!busy} onClick={() => void toDrive()}>{busy === 'save' ? tl`Salvando…` : tl`Salvar no Drive`}</button>
        <button className="btn" disabled={!!busy} onClick={() => void run('list', async () => { await drive.login(); setSaved(await drive.backups()); })}>{busy === 'list' ? tl`Buscando…` : tl`Restaurar do Drive`}</button>
        <button className="btn" disabled={!!busy} onClick={() => setAsk({ title: tl`Sobrescrever os backups do Drive?`, text: tl`Fica só um backup, com o que está neste aparelho agora: ${many(total, 'solve', 'solves')}. Os antigos vão para a lixeira do Drive, de onde dá para recuperar por 30 dias.`, ok: tl`Sobrescrever`, danger: true, onOk: () => void overwrite() })}>{busy === 'over' ? tl`Sobrescrevendo…` : tl`Sobrescrever tudo`}</button>
        <button className="btn danger" disabled={!!busy || sync.status.phase === 'syncing'} onClick={() => setAsk({ title: tl`Apagar tudo do AgonTimer no Drive?`, text: tl`Os backups e o arquivo de sincronização vão para a lixeira do Drive, de onde dá para recuperar por 30 dias. Os solves deste aparelho ficam. A sincronização é desligada aqui; se ela estiver ligada em outro aparelho, ele envia as sessões dele de novo.`, ok: tl`Apagar do Drive`, danger: true, onOk: () => void wipeDrive() })}>{busy === 'wipe' ? tl`Apagando…` : tl`Resetar o Drive`}</button></div>
      <p className="k">{tl`Salvar cria um arquivo novo no seu Drive; sobrescrever deixa só o mais novo. O AgonTimer só enxerga os arquivos que ele criou.`}</p>
      {saved && (saved.length ? <ul className="order">{saved.map((x) => <li key={x.id}><label><span>{when(x)}<small>{x.name}{x.size ? ` · ${Math.max(1, Math.round(+x.size / 1024)).toLocaleString(LOCALE)} KB` : ''}</small></span></label><button className="btn" aria-label={tl`Restaurar o backup de ${when(x)}`} disabled={!!busy} onClick={() => void run(x.id, async () => { await drive.login(); setFile(readImport(await drive.read(x.id))); })}>{busy === x.id ? tl`Abrindo…` : tl`Restaurar`}</button></li>)}</ul> : <p className="k">{tl`Nenhum backup do AgonTimer neste Drive.`}</p>)}
    </>}
    <DangerZone sync={sync} onBackup={save} onCleared={onClose} />
    {ask && <Ask q={ask} onClose={() => setAsk(null)} />}
    {file && <ImportDialog file={file} synced={sync.on || drive.known().size > 0} onBackup={save} onClose={() => setFile(null)} onDone={(t) => { setFile(null); setMsg({ text: t }); }} />}
  </>);
}
