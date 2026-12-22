import type { Session, Solve } from '../types';
import { KEY, type Data } from './persistence';
const mod = (s: Solve) => s.m ?? s.ts;
/** Exclui os solves de todas as sessões. As sessões e os ajustes ficam. Cada solve entra em `gone`, para a exclusão valer nos aparelhos sincronizados. */
export function clearSolves(d: Data, now = Date.now()): Data {
  const gone = { ...d.gone }; for (const s of d.sessions) for (const x of s.solves) gone[x.id] = Math.max(now, mod(x));
  return { ...d, gone, sessions: d.sessions.map((s) => (s.solves.length ? { ...s, solves: [] } : s)) };
}
/** Desfaz `clearSolves` sem perder o que foi feito depois. A sessão que mudou de modalidade ou sumiu nesse meio-tempo volta como uma nova. */
export function restoreSolves(d: Data, old: Session[], newId: () => string, now = Date.now()): Data {
  const gone = { ...d.gone }, sessions = [...d.sessions];
  for (const o of old) {
    if (!o.solves.length) continue;
    const back = o.solves.map((x) => { const m = Math.max(now, (gone[x.id] ?? 0) + 1); delete gone[x.id]; return { ...x, m }; }); // editado depois da exclusão: volta também nos outros aparelhos
    const i = sessions.findIndex((s) => s.id === o.id && s.event === o.event);
    if (i < 0) { sessions.push({ ...o, id: 's' + newId(), solves: back }); continue; }
    const ids = new Set(back.map((x) => x.id)); sessions[i] = { ...sessions[i], solves: [...sessions[i].solves.filter((x) => !ids.has(x.id)), ...back].sort((a, b) => a.ts - b.ts) };
  }
  return { ...d, gone, sessions };
}
/** Tudo o que o app guarda no navegador começa com um destes prefixos. */
const OURS = /^(cubing|agontimer)\./;
type Keys = Pick<Storage, 'length' | 'key' | 'removeItem'>;
/** Apaga os dados do app, e só eles. O principal sai por último: é ele que avisa as outras abas, e aí o resto já não existe. */
export function wipeStorage(...stores: Keys[]) {
  for (const s of stores) { const ks = Array.from({ length: s.length }, (_, i) => s.key(i)!).filter((k) => OURS.test(k)); for (const k of ks.sort((a, b) => +(a === KEY) - +(b === KEY))) s.removeItem(k); }
}
