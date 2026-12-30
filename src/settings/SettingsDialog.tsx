import { tl } from '../lib/i18n';
import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { BATTLES } from '../lib/features';
import type { DriveSync } from '../hooks/useDriveSync';
import { useApp } from '../store/AppStore';
import { Dialog } from '../components/Dialog';
import { useNarrow } from '../hooks/useNarrow';
import { VERSION } from '../version';
import { sessionLabel } from '../services/scrambles';
import { AvgsTab, SolvingTab, TimerTab } from './TimerTabs';
import { AlertsTab } from './AlertsTab';
import { LayoutTab } from './LayoutTab';
import { CubeTab } from './CubeTab';
import { LookTab } from './LookTab';
import { KeysTab } from './KeysTab';
import { DataTab } from './DataTab';
import { AppTab } from './AppTab';
import { GuideTab } from './GuideTab';
type Tab = { id: string; label: string; /** tem ajustes que podem valer só para a sessão */ scoped?: boolean; body: ReactNode | ((sync: DriveSync, close: () => void) => ReactNode) };
const GROUPS: { label: string; tabs: Tab[] }[] = [
  { label: 'Timer', tabs: [{ id: 'timer', label: tl`Tempo e inspeção`, scoped: true, body: <TimerTab /> }, { id: 'solving', label: tl`Durante a solve`, scoped: true, body: <SolvingTab /> }, { id: 'avgs', label: tl`Médias`, scoped: true, body: <AvgsTab /> }, { id: 'alerts', label: tl`Notificações`, scoped: true, body: <AlertsTab /> }] },
  { label: tl`Visual`, tabs: [{ id: 'look', label: tl`Aparência`, body: <LookTab /> }, { id: 'layout', label: tl`Layout e tamanhos`, scoped: true, body: <LayoutTab /> }, { id: 'cube', label: tl`Cubo`, body: <CubeTab /> }] },
  { label: 'App', tabs: [{ id: 'keys', label: tl`Atalhos e gestos`, body: <KeysTab /> }, { id: 'data', label: tl`Dados`, body: (sync, close) => <DataTab sync={sync} onClose={close} /> }, ...(BATTLES ? [{ id: 'battle', label: tl`Perfil e salas`, body: <BattleTab /> }] : []), { id: 'app', label: tl`Idioma e app`, body: <AppTab /> }, { id: 'guide', label: tl`Guia de uso`, body: <GuideTab /> }] },
], TABS = GROUPS.flatMap((g) => g.tabs), PEEK = ['look', 'layout', 'cube'];
/**
 * Nas seções do visual, a janela encosta na direita e a página inteira encolhe para o espaço que sobra: tudo o que está sendo ajustado fica à vista, nas proporções reais.
 * A escala vai para `--peek`; o resto é CSS (html[data-peek]).
 */
function usePeek(on: boolean) {
  useLayoutEffect(() => {
    if (!on) return; const el = document.documentElement;
    const fit = () => { const w = innerWidth < 1200 ? 480 : 560; el.style.setProperty('--peek-w', `${w}px`); el.style.setProperty('--peek', String((innerWidth - w - 44) / innerWidth)); };
    fit(); el.dataset.peek = ''; addEventListener('resize', fit);
    return () => { removeEventListener('resize', fit); delete el.dataset.peek; };
  }, [on]);
}
/** Ajustes em janela, por seções. Fica por cima da página, então nada do timer se perde ao abrir. */
export function SettingsDialog({ sync, first = 'timer', onClose }: { sync: DriveSync; /** seção aberta de início */ first?: string; onClose(): void }) {
  const { session } = useApp(), [id, setId] = useState(first), tab = TABS.find((t) => t.id === id)!, list = useRef<HTMLDivElement>(null), small = useNarrow(), peek = !small && PEEK.includes(id); usePeek(peek);
  const arrow = (e: React.KeyboardEvent) => { // setas trocam de seção, como em qualquer lista de abas
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return;
    e.preventDefault(); const i = (TABS.findIndex((t) => t.id === id) + d + TABS.length) % TABS.length; setId(TABS[i].id); list.current?.querySelectorAll('button')[i].focus();
  };
  return (<Dialog title={tl`Ajustes`} className={peek ? 'cfg peek' : 'cfg'} onClose={onClose} footer={<><span className="k">{tl`Salvo na hora, neste navegador · AgonTimer v${VERSION}`}</span><button className="btn primary" onClick={onClose}>{tl`Pronto`}</button></>}>
    <div className="cfg-in">
      {/* no celular, um seletor no lugar da lista: todas as seções à vista de uma vez */}
      <label className="cfg-pick"><span className="k">{tl`Seção`}</span><select value={id} onChange={(e) => setId(e.target.value)}>{GROUPS.map((g) => <optgroup key={g.label} label={g.label}>{g.tabs.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}</optgroup>)}</select></label>
      <div className="cfg-tabs" role="tablist" aria-label={tl`Seções`} ref={list} onKeyDown={arrow}>{GROUPS.map((g) => <Fragment key={g.label}><small role="presentation">{g.label}</small>{g.tabs.map((t) => <button key={t.id} id={`cfg-t-${t.id}`} role="tab" aria-selected={t.id === id} aria-controls="cfg-panel" tabIndex={t.id === id ? 0 : -1} onClick={() => setId(t.id)}>{t.label}</button>)}</Fragment>)}</div>
      <div className="cfg-body" id="cfg-panel" role="tabpanel" aria-labelledby={`cfg-t-${id}`} key={id}>
        {tab.scoped && <p className="cfg-note"><b>{tl`Global`}</b> {tl`vale para todas as sessões.`} <b>{tl`Sessão`}</b> {tl`vale só para ${session.name} (${sessionLabel(session)}).`}</p>}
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
