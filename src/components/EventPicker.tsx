import { tl } from '../lib/i18n';
import { useState } from 'react';
import { CATEGORIES, EVENTS, categoryOf, eventLabel } from '../services/scrambles';
import { relayName, relayOf } from '../lib/relay';
import { useApp } from '../store/AppStore';
import { RelayDialog } from './RelayDialog';
/** Dois seletores: a categoria (WCA, não oficiais, relays…) e a modalidade. O relay pergunta os cubos sempre que é escolhido. */
export function EventPicker() {
  const { session: s, sessions, goToEvent } = useApp(), cat = categoryOf(s.event), old = EVENTS.filter((e) => e.old && e.group === cat.id && (e.id === s.event || sessions.some((x) => x.event === e.id && x.solves.length))).map((e) => e.id), [ask, setAsk] = useState(false);
  const go = (e: React.ChangeEvent<HTMLSelectElement>, event: string) => { e.currentTarget.blur(); if (event === 'relay') setAsk(true); else goToEvent(event); }; // sem foco, a barra de espaço volta a ser do timer
  const last = s.event === 'relay' ? s : sessions.filter((x) => x.event === 'relay').sort((a, b) => (b.solves.at(-1)?.ts ?? 0) - (a.solves.at(-1)?.ts ?? 0))[0];
  return (<>
    <div className="ev-pick">
      <select aria-label={tl`Categoria`} value={cat.id} onChange={(e) => go(e, CATEGORIES.find((c) => c.id === e.target.value)!.events[0])}>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
      <select aria-label={tl`Modalidade`} value={s.event} onChange={(e) => go(e, e.target.value)}>{[...cat.events, ...old].map((e) => <option key={e} value={e}>{eventLabel(e)}</option>)}</select>
    </div>
    {s.event === 'relay' && <button className="btn relay-now" title={tl`Trocar os cubos do relay`} onClick={() => setAsk(true)}>{tl`Cubos: ${relayName(relayOf(s))}`}</button>}
    {ask && <RelayDialog start={relayOf({ event: 'relay', relay: last?.relay })} onOk={(relay) => goToEvent('relay', relay)} onClose={() => setAsk(false)} />}
  </>);
}
