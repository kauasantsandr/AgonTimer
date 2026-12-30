import type { Session, Settings, Solve } from '../types';
import { liftScrSize } from '../lib/scope';
export const KEY = 'cubing.v2';
/** Cópia do conteúdo original quando ele não pôde ser lido, para nunca apagar um histórico. */
export const BACKUP_KEY = 'cubing.v2.ilegivel';
/** Por quanto tempo um solve recém-criado é recolocado se outra aba gravar por cima dele. */
const OWN_MS = 5000;
export interface Data { sessions: Session[]; cur: string; set: Settings; /** ids de sessões excluídas: impede que outra aba as recoloque */ del?: string[];
  /** solves excluídos (id → quando), para a exclusão chegar aos outros aparelhos */ gone?: Record<string, number> }
type Storage_ = Pick<Storage, 'getItem' | 'setItem'>;
export const uid = () => Math.random().toString(36).slice(2, 10);
const withCur = (d: Data, cur: string): Data => ({ ...d, cur: d.sessions.some((s) => s.id === cur) ? cur : d.sessions[0].id });

/** O que `JSON.parse(JSON.stringify(v))` devolveria, reaproveitando os objetos que já estão assim. `ok`: os já conferidos. */
function plain<T>(v: T, ok: WeakSet<object>): T {
  if (typeof v === 'number') return (Number.isFinite(v) ? v : null) as T; if (typeof v !== 'object' || !v || ok.has(v)) return v;
  let out = v as any; const list = Array.isArray(v);
  for (const k of Object.keys(v)) { const x = (v as any)[k], y = x === undefined && list ? null : plain(x, ok); if (y === x && x !== undefined) continue; if (out === v) out = list ? [...v] : { ...v }; if (y === undefined) delete out[k]; else out[k] = y; }
  ok.add(out); return out;
}
/** Acrescenta a `stored` as sessões locais ausentes (exceto as excluídas, em `del`) e os solves ausentes aceitos por `keep`. */
export function mergeMissing(stored: Data, local: Data, keep: (s: Solve) => boolean): Data {
  let changed = false;
  const sessions = stored.sessions.map((s) => {
    const l = local.sessions.find((x) => x.id === s.id); if (!l || l === s) return s;
    const ids = new Set(s.solves.map((x) => x.id)), missing = l.solves.filter((x) => keep(x) && !ids.has(x.id));
    if (!missing.length) return s;
    changed = true; return { ...s, solves: [...s.solves, ...missing].sort((a, b) => a.ts - b.ts) };
  });
  for (const l of local.sessions) if (!stored.sessions.some((s) => s.id === l.id) && !stored.del?.includes(l.id)) { changed = true; sessions.push(l); }
  return changed ? { ...stored, sessions } : stored;
}

/**
 * Dados do app em localStorage, compartilhados entre abas. Cada alteração é aplicada sobre o que está gravado AGORA,
 * não sobre a cópia em memória da aba, então uma aba não desfaz o que a outra gravou. A sessão selecionada é de cada aba.
 */
export function openStore(storage: Storage_, def: Data, now: () => number = Date.now) {
  const own = new Map<string, number>(); let closed = false, unsaved = false; // unsaved: a última gravação falhou (ex.: cota)
  // O último texto lido ou gravado e o que ele contém: se o gravado ainda é o mesmo, não é preciso interpretar tudo de novo, e as sessões que não mudaram continuam sendo os mesmos objetos.
  let seen: { raw: string; value: object } | null = null; const ok = new WeakSet<object>();
  const keep = (s: Solve) => unsaved || now() - (own.get(s.id) ?? -Infinity) < OWN_MS;
  const read = (): Data | null => {
    const raw = storage.getItem(KEY); if (!raw) return null;
    try {
      if (seen?.raw !== raw) seen = { raw, value: JSON.parse(raw) };
      const d = { ...def, ...seen!.value } as Data;
      if (!Array.isArray(d.sessions) || !d.sessions.length || !d.sessions.every((s) => s && Array.isArray(s.solves))) throw new Error('formato');
      const set = d.set && liftScrSize(d.set); return withCur(set === d.set ? d : { ...d, set }, d.cur);
    } catch { try { if (!storage.getItem(BACKUP_KEY)) storage.setItem(BACKUP_KEY, raw); } catch { /* cota */ } return null; }
  };
  const write = (d: Data) => { if (closed) return; try { const value = plain(d, ok), raw = JSON.stringify(value); storage.setItem(KEY, raw); seen = { raw, value }; unsaved = false; } catch { unsaved = true; } };
  const migrateV1 = (): Data | null => { // dados do protótipo
    try {
      const v1 = storage.getItem('cubing.v1'); if (!v1) return null; const o = JSON.parse(v1);
      return { sessions: o.sessions.map((s: any) => ({ id: 's' + s.id, name: s.name, event: '333', solves: s.solves.map((x: any) => ({ id: uid(), c: '', ...x })) })), cur: 's' + o.cur, set: { ...def.set, ...o.set } };
    } catch { return null; }
  };
  let data = read()!;
  if (!data) { const v1 = migrateV1(); data = v1 ?? def; if (v1) write(v1); }
  /** Estado gravado + o que é desta aba e ainda não está lá. */
  const latest = () => { const stored = read(); if (!stored) return { stored, next: data }; return { stored, next: mergeMissing(stored, data, keep) }; };
  return {
    get: () => data, /** a última gravação coube no navegador */ saved: () => !unsaved,
    commit(f: (d: Data) => Data): Data { data = f(withCur(latest().next, data.cur)); write(data); return data; },
    /** Outra aba gravou: adota o estado dela e recoloca um solve recém-criado aqui que ela não tenha visto. */
    sync(): Data { const { stored, next } = latest(); data = withCur(next, data.cur); if (stored && next !== stored) write(data); return data; },
    /** Os dados foram apagados (reset): esta aba não grava mais nada até recarregar. */ close: () => { closed = true; },
    own: (id: string) => { own.set(id, now()); }, disown: (id: string) => { own.delete(id); },
  };
}
