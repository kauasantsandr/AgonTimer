import { tl } from '../lib/i18n';
import { useRef, useState, type ReactNode } from 'react';
import { BATTLES } from '../lib/features';
import type { DriveSync } from '../hooks/useDriveSync';
import { useApp } from '../store/AppStore';
import { Dialog } from '../components/Dialog';
import { VERSION } from '../version';
import { eventLabel } from '../services/scrambles';
import { TimerTab, SolvingTab } from './TimerTabs';
import { LookTab } from './LookTab';
import { KeysTab } from './KeysTab';
import { DataTab } from './DataTab';
import { AppTab } from './AppTab';
import { GuideTab } from './GuideTab';
const TABS: { id: string; label: string; scoped?: boolean; body: ReactNode | ((sync: DriveSync, close: () => void) => ReactNode) }[] = [
  { id: 'timer', label: 'Timer', scoped: true, body: <TimerTab /> }, { id: 'solving', label: tl`Durante a solve`, scoped: true, body: <SolvingTab /> }, { id: 'look', label: tl`Aparência`, body: <LookTab /> },
  { id: 'keys', label: tl`Atalhos e gestos`, body: <KeysTab /> }, { id: 'data', label: tl`Dados`, body: (sync, close) => <DataTab sync={sync} onClose={close} /> }, ...(BATTLES ? [{ id: 'battle', label: tl`Perfil e salas`, body: <BattleTab /> }] : []), { id: 'app', label: tl`Idioma e app`, body: <AppTab /> }, { id: 'guide', label: tl`Guia de uso`, body: <GuideTab /> },
];
/** Ajustes em janela, por seções. Fica por cima da página, então nada do timer se perde ao abrir. */
export function SettingsDialog({ sync, first = 'timer', onClose }: { sync: DriveSync; /** seção aberta de início */ first?: string; onClose(): void }) {
  const { session } = useApp(), [id, setId] = useState(first), tab = TABS.find((t) => t.id === id)!, list = useRef<HTMLDivElement>(null);
  const arrow = (e: React.KeyboardEvent) => { // setas trocam de seção, como em qualquer lista de abas
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return;
    e.preventDefault(); const i = (TABS.findIndex((t) => t.id === id) + d + TABS.length) % TABS.length; setId(TABS[i].id); list.current?.querySelectorAll('button')[i].focus();
  };
  return (<Dialog title={tl`Ajustes`} className={id === 'look' ? 'cfg peek' : 'cfg'} onClose={onClose} footer={<><span className="k">{tl`Salvo na hora, neste navegador · AgonTimer v${VERSION}`}</span><button className="btn primary" onClick={onClose}>{tl`Pronto`}</button></>}>
    <div className="cfg-in">
      <div className="cfg-tabs" role="tablist" aria-label={tl`Seções`} ref={list} onKeyDown={arrow}>{TABS.map((t) => <button key={t.id} id={`cfg-t-${t.id}`} role="tab" aria-selected={t.id === id} aria-controls="cfg-panel" tabIndex={t.id === id ? 0 : -1} onClick={() => setId(t.id)}>{t.label}</button>)}</div>
      <div className="cfg-body" id="cfg-panel" role="tabpanel" aria-labelledby={`cfg-t-${id}`} key={id}>
        {tab.scoped && <p className="cfg-note"><b>{tl`Global`}</b> {tl`vale para todas as sessões.`} <b>{tl`Sessão`}</b> {tl`vale só para ${session.name} (${eventLabel(session.event)}).`}</p>}
        {typeof tab.body === 'function' ? tab.body(sync, onClose) : tab.body}
      </div>
    </div>
  </Dialog>);
}
function BattleTab() {
  const { set, patchSettings: p } = useApp();
  return (<><label className="opt col">{tl`Nome nas salas`}<input value={set.name} maxLength={40} onChange={(e) => p({ name: e.target.value })} /></label>
    <label className="opt col">{tl`Servidor do Online Battle`}<input value={set.serverUrl} onChange={(e) => p({ serverUrl: e.target.value })} /></label></>);
}
