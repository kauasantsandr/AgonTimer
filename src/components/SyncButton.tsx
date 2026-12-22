import type { DriveSync, SyncStatus } from '../hooks/useDriveSync';
export const syncLabel = (s: SyncStatus) => s.phase === 'syncing' ? 'Sincronizando…' : s.phase === 'login' ? 'Pausado: entre no Google de novo' : s.phase === 'error' ? s.error ?? 'Falha ao sincronizar' : s.at ? `Sincronizado às ${new Date(s.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : 'Aguardando conexão';
import { Icon } from './Icon';
/** Estado da sincronização no menu. Um clique sincroniza agora, ou entra no Google de novo. */
export function SyncButton({ sync }: { sync: DriveSync }) {
  const { status: s } = sync, label = syncLabel(s), dot = s.phase === 'login' || s.phase === 'error' ? 'bad' : s.phase === 'syncing' ? 'wait' : s.at ? 'on' : 'off';
  return <button title={label} aria-label={`Google Drive: ${label}`} disabled={s.phase === 'syncing'} onClick={() => { sync.start().catch(() => { /* o estado já mostra que falta entrar */ }); }}><Icon name="cloud" /><span className="nl">{s.phase === 'login' ? 'Entrar no Drive' : 'Drive'}</span><span className={s.phase === 'syncing' ? 'dot pulse' : 'dot'} data-on={dot} /></button>;
}
