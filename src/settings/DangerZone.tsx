import { useState } from 'react';
import { useApp } from '../store/AppStore';
import { Dialog } from '../components/Dialog';
import { drive } from '../lib/drive';
import type { DriveSync } from '../hooks/useDriveSync';
import { many } from './ImportDialog';
type Kind = 'solves' | 'reset';
const WORD: Record<Kind, string> = { solves: 'EXCLUIR', reset: 'RESETAR' };
/** Ações que apagam tudo. Cada uma pede uma palavra digitada e oferece o backup antes. */
export function DangerZone({ sync, onBackup, onCleared }: { sync: DriveSync; onBackup(): void; onCleared(): void }) {
  const a = useApp(), [kind, setKind] = useState<Kind | null>(null), total = a.sessions.reduce((n, s) => n + s.solves.length, 0);
  return (<section className="danger-zone" aria-label="Zona de risco">
    <h3>Zona de risco</h3>
    <div className="dz"><p><b>Excluir todos os solves</b><span className="k">Esvazia todas as sessões, de todas as modalidades. As sessões e os ajustes ficam.</span></p><button className="btn danger" disabled={!total} onClick={() => setKind('solves')}>Excluir solves</button></div>
    <div className="dz"><p><b>Resetar o AgonTimer</b><span className="k">Apaga tudo neste navegador e deixa o timer como na primeira visita.</span></p><button className="btn danger" onClick={() => setKind('reset')}>Resetar tudo</button></div>
    {kind && <Confirm kind={kind} total={total} sessions={a.sessions.length} sync={sync} onBackup={onBackup} onClose={() => setKind(null)} onOk={() => { if (kind === 'reset') { sync.stop(); return a.resetAll(); } a.removeAllSolves(); onCleared(); }} />}
  </section>);
}
function Confirm({ kind, total, sessions, sync, onBackup, onClose, onOk }: { kind: Kind; total: number; sessions: number; sync: DriveSync; onBackup(): void; onClose(): void; onOk(): void | Promise<void> }) {
  const [v, setV] = useState(''), [busy, setBusy] = useState(false), reset = kind === 'reset', word = WORD[kind], ok = v.trim().toUpperCase() === word && !busy;
  return (<Dialog title={reset ? 'Resetar o AgonTimer?' : `Excluir ${many(total, 'solve', 'solves')}?`} onClose={onClose}>
    <form onSubmit={(e) => { e.preventDefault(); if (!ok) return; setBusy(true); void onOk(); }}>
      {reset ? <><p className="sub">Serão apagados deste navegador: {many(total, 'solve', 'solves')}, {many(sessions, 'sessão', 'sessões')}, ajustes, visual, imagem de fundo, atalhos, aparelhos lembrados e a ligação com o Google Drive. <b className="bad-t">Não dá para desfazer.</b></p>
        <p className="sub">O que está no seu Google Drive não é apagado{sync.on ? ': se você ligar a sincronização de novo, os solves voltam. Para apagar também lá e nos outros aparelhos, exclua antes todos os solves e espere sincronizar' : ''}.</p></>
        : <>{(sync.on || drive.known().size > 0) && <p className="dz-alert" role="alert"><b>Atenção: apaga também nos seus outros aparelhos.</b> {sync.on ? 'A sincronização com o Google Drive está ligada: os solves somem de todos os aparelhos sincronizados, não só deste.' : 'Este navegador já foi sincronizado com o Google Drive: se você ligar a sincronização de novo, os solves somem de todos os aparelhos.'}</p>}
        <p className="sub">Os solves saem de {many(sessions, 'sessão', 'sessões')}. Dá para desfazer por 1 minuto, no aviso que aparece embaixo; depois, só com um backup.</p></>}
      <p className="row"><button type="button" className="btn" onClick={onBackup}>Baixar backup antes</button></p>
      <label className="dz-word">Para confirmar, digite {word}<input data-autofocus className="full" value={v} onChange={(e) => setV(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} /></label>
      <div className="row end"><button type="button" className="btn" onClick={onClose}>Cancelar</button><button className="btn danger" disabled={!ok}>{reset ? 'Resetar tudo' : 'Excluir todos'}</button></div>
    </form>
  </Dialog>);
}
