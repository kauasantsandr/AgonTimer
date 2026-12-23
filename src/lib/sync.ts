import { tl } from './i18n';
import type { Session, Solve } from '../types';
import { relayOf, sameEvent } from './relay';
import type { Data } from '../store/persistence';
/** Conteúdo do arquivo de sincronização. `gone`: solves excluídos (id → quando); `del`: sessões excluídas. */
export interface SyncDoc { sessions: Session[]; gone: Record<string, number>; del: string[] }
const YEAR = 366 * 86_400_000;
/** Última alteração do solve; sem edição, o momento em que foi feito. */
const mod = (s: Solve) => s.m ?? s.ts;
export const syncText = (d: Data) => JSON.stringify({ app: 'cubing', kind: 'sync', format: 1, sessions: d.sessions, gone: d.gone ?? {}, del: d.del ?? [] });
/** Resumo do que é sincronizado: se for igual dos dois lados, não há nada a gravar. Ajustes, ordem e sessão aberta ficam de fora. */
export const fingerprint = (d: Pick<Data, 'sessions' | 'del'> & { gone?: Record<string, number> }) =>
  JSON.stringify([d.sessions.map((s) => [s.id, s.name, s.event, s.solves.length, s.solves.reduce((n, x) => n + mod(x), 0), relayOf(s)]).sort((a, b) => (a[0] < b[0] ? -1 : 1)), Object.keys(d.gone ?? {}).length, (d.del ?? []).length]);

function mergeSession(l: Session, r: Session, alive: (s: Solve) => boolean): Session {
  const last = (l.m ?? 0) > (r.m ?? 0) ? l : r, by = new Map(r.solves.map((x) => [x.id, x])); // empate: vale o do Drive, para todos chegarem ao mesmo
  for (const x of l.solves) { const y = by.get(x.id); if (!y || mod(x) >= mod(y)) by.set(x.id, x); }
  const m = Math.max(l.m ?? 0, r.m ?? 0), { event, relay } = !l.solves.length && r.solves.length ? r : !r.solves.length && l.solves.length ? l : last;
  return { ...r, ...l, name: last.name, event, relay, ...(m ? { m } : {}), solves: [...by.values()].filter(alive).sort((a, b) => a.ts - b.ts) };
}
/**
 * Junta este aparelho com o arquivo do Drive. O resultado contém os dois lados: solves novos de cada um, a edição mais recente de cada solve e as exclusões.
 * Nada depende da ordem em que os aparelhos sincronizam; se dois gravarem ao mesmo tempo, a próxima vez acerta.
 * `known`: sessões que este aparelho já viu no Drive. Só essas podem ser apagadas por uma exclusão feita em outro: "s1", a sessão inicial,
 * tem o mesmo id em todo aparelho, e a de um aparelho novo não é a que alguém excluiu.
 * O método e os ajustes próprios da sessão são de cada aparelho (um usa Smart Timer, outro só tem a tela).
 */
export function syncMerge(d: Data, r: SyncDoc, known: Set<string>, newId: () => string, now = Date.now()): Data {
  const gone: Record<string, number> = {}; for (const g of [d.gone ?? {}, r.gone]) for (const [id, t] of Object.entries(g)) if (now - t < YEAR) gone[id] = Math.max(gone[id] ?? 0, t);
  const mine = new Set(d.del), del = new Set([...(d.del ?? []), ...r.del]), theirs = new Map(r.sessions.map((s) => [s.id, s])), alive = (s: Solve) => !(gone[s.id] >= mod(s));
  const ids = new Map<string, string>(), out: Session[] = [];
  for (const s of d.sessions) {
    let id = s.id; const other = theirs.get(id);
    if (del.has(id)) { if (mine.has(id) || known.has(id) || !s.solves.length) continue; id = 's' + newId(); }
    else if (other && !sameEvent(other, s) && other.solves.length && s.solves.length) id = `${id}_${s.event}${relayOf(s)}`; // mesma "s1", modalidades (ou cubos do relay) diferentes: são duas sessões
    const match = theirs.get(id); ids.set(s.id, id); theirs.delete(id);
    out.push(match ? mergeSession({ ...s, id }, match, alive) : { ...s, id, solves: s.solves.filter(alive) });
  }
  for (const s of theirs.values()) if (!del.has(s.id)) out.push({ ...s, solves: s.solves.filter(alive) });
  const seen = new Set<string>(), sessions = out.map((s) => { const solves = s.solves.filter((x) => !seen.has(x.id) && !!seen.add(x.id)); return solves.length === s.solves.length ? s : { ...s, solves }; });
  if (!sessions.length) sessions.push({ id: 's' + newId(), name: tl`Sessão 1`, event: '333', solves: [] });
  const cur = ids.get(d.cur) ?? d.cur;
  return { ...d, sessions, gone, del: [...del], cur: sessions.some((s) => s.id === cur) ? cur : sessions[0].id };
}
