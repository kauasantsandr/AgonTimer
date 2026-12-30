import { tl } from '../lib/i18n';
import { Fragment, useState } from 'react';
import { RELAY_CHOICES, RELAY_CUBES, cleanRelay, RELAY_LABEL, RELAY_MAX, relayCounts } from '../lib/relay';
import { Dialog } from './Dialog';
/** Quais cubos entram no relay, e quantos de cada. */
export function RelayDialog({ start, onOk, onClose }: { start: string; onOk(relay: string): void; onClose(): void }) {
  const [n, setN] = useState(() => relayCounts(start)), total = n.reduce((a, b) => a + b, 0), put = (i: number, v: number) => setN(n.map((x, k) => (k === i ? v : x)));
  return (<Dialog title={tl`Cubos do relay`} onClose={onClose}><form onSubmit={(e) => { e.preventDefault(); if (!total) return; onOk(cleanRelay(n.join(','))!); onClose(); }}>
    <p className="sub">{tl`Cada combinação de cubos tem as próprias sessões, para os tempos não se misturarem.`}</p>
    {([[RELAY_CUBES, 0], [RELAY_CHOICES.slice(RELAY_CUBES.length), RELAY_CUBES.length]] as const).map(([ids, from]) => <Fragment key={from}>{from > 0 && <h3>Side events</h3>}<ul className="relay-list">{ids.map((id, k) => { const i = from + k; const name = RELAY_LABEL[id]; return (<li key={id}><label><input type="checkbox" checked={n[i] > 0} onChange={(e) => put(i, e.target.checked ? 1 : 0)} />{name}</label>
      <div className="stepper" role="group" aria-label={tl`Quantidade de ${name}`}><button type="button" className="btn" aria-label={tl`Menos um ${name}`} disabled={!n[i]} onClick={() => put(i, n[i] - 1)}>−</button><output>{n[i]}</output><button type="button" className="btn" aria-label={tl`Mais um ${name}`} disabled={n[i] >= RELAY_MAX} onClick={() => put(i, n[i] + 1)}>+</button></div></li>); })}</ul></Fragment>)}
    <div className="row between"><span className="k" role="status">{total === 1 ? tl`1 cubo` : tl`${total} cubos`}</span><div className="row"><button type="button" className="btn" onClick={onClose}>{tl`Cancelar`}</button><button className="btn primary" disabled={!total}>{tl`Usar estes cubos`}</button></div></div>
  </form></Dialog>);
}
