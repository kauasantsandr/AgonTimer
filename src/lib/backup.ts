import { tl } from './i18n';
import { cleanLook } from './look';
import { cleanSkin, cleanThemes } from './themes';
import type { Penalty, Session, SessionSettings, Settings, Solve, Source } from '../types';
import type { Data } from '../store/persistence';
import { EVENTS } from '../services/scrambles';
import { SCOPED, SCR_SIZE, liftScrSize } from './scope';
import { relayOf, sameEvent } from './relay';
import { AVG_MAX, AVG_MIN, cleanHist } from './averages';
import { isTrack } from '../cube/gyroTrack';
import { MAX_PHASES } from './phases';
import type { SyncDoc } from './sync';
import { clearSolves } from '../store/wipe';
/** Uma sessão lida de um arquivo. `event` null: a modalidade não foi reconhecida (`hint` diz o que o arquivo traz) e a pessoa escolhe. */
export interface Incoming { id: string; name: string; event: string | null; hint?: string; solves: Solve[]; extra?: Pick<Session, 'method' | 'clock' | 'set' | 'relay'> }
export interface ImportFile { from: 'AgonTimer' | 'csTimer' | 'CubeDesk' | 'UkraTimer'; sessions: Incoming[]; /** só no backup do AgonTimer */ set?: Partial<Settings>; /** solves ilegíveis, deixados de fora */ skipped: number }

export const backupText = (d: Data, now = Date.now()) => JSON.stringify({ app: 'cubing', format: 1, date: new Date(now).toISOString(), sessions: d.sessions, set: d.set });

// ---- leitura: o arquivo vem de fora, então cada campo é conferido antes de entrar nos dados ----
type Obj = Record<string, unknown>;
const obj = (x: unknown): Obj | null => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Obj) : null);
const text = (x: unknown, max: number) => (typeof x === 'string' ? x.slice(0, max) : '');
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
const int = (x: unknown): x is number => num(x) && Number.isInteger(x);
const known = (e: unknown): e is string => EVENTS.some((x) => x.id === e);
const oneOf = <T,>(...v: T[]) => (x: unknown) => v.includes(x as T);
/** Data plausível em ms; sem ela, 0 (o solve entra, no início da sessão). */
const when = (x: unknown) => (num(x) && x < 4e12 ? Math.round(x) : 0);
/** Impressão curta e estável de um texto: a mesma linha do arquivo gera sempre o mesmo id, então importar de novo não duplica. */
export function hash(s: string): string { let a = 0x811c9dc5, b = 0x1000193; for (let i = 0; i < s.length; i++) { a = Math.imul(a ^ s.charCodeAt(i), 0x01000193); b = Math.imul(b + s.charCodeAt(i), 0x5bd1e995) ^ (b >>> 13); } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }

/** Tags de versões antigas: não aparecem mais, mas não se perdem ao restaurar. */
const TAG_MAX = 24;
/** Marcas de fases: crescentes, dentro do limite. Podem passar do tempo, se ele foi corrigido depois. */
const phases = (x: unknown): x is number[] => Array.isArray(x) && x.length > 0 && x.length < MAX_PHASES && x.every((v, i) => num(v) && v > (i ? x[i - 1] : 0));
function cleanSolve(x: unknown): Solve | null {
  const o = obj(x); if (!o || !num(o.t) || typeof o.id !== 'string' || !o.id) return null;
  const mb = Array.isArray(o.mb) && o.mb.length === 2 && o.mb.every(int) ? (o.mb as [number, number]) : null, tags = Array.isArray(o.tags) ? o.tags.filter((t): t is string => typeof t === 'string' && !!t).slice(0, 8).map((t) => t.slice(0, TAG_MAX)) : [];
  return { id: o.id.slice(0, 40), t: o.t, pen: oneOf<unknown>(2, 'DNF')(o.pen) ? (o.pen as Penalty) : 0, scr: text(o.scr, 20000), c: text(o.c, 300), ts: when(o.ts),
    ...(oneOf<unknown>('timer', 'manual', 'gan-timer', 'smart-cube', 'cable-timer')(o.src) ? { src: o.src as Source } : {}), ...(typeof o.mv === 'string' ? { mv: o.mv.slice(0, 40000) } : {}),
    ...(typeof o.f0 === 'string' && /^[URFDLB]{54}$/.test(o.f0) ? { f0: o.f0 } : {}), ...(isTrack(o.gy) ? { gy: o.gy } : {}), ...(int(o.fm) ? { fm: o.fm } : {}), ...(typeof o.sol === 'string' ? { sol: o.sol.slice(0, 2000) } : {}), ...(mb ? { mb } : {}), ...(phases(o.ph) ? { ph: o.ph } : {}), ...(tags.length ? { tags } : {}), ...(num(o.m) ? { m: o.m } : {}) };
}
const bool = (x: unknown) => typeof x === 'boolean', flags = (x: unknown) => !!obj(x) && Object.values(obj(x)!).every(bool), strings = (x: unknown) => !!obj(x) && Object.values(obj(x)!).every((v) => typeof v === 'string');
const between = (lo: number, hi: number) => (x: unknown) => num(x) && x >= lo && x <= hi;
const METHOD = oneOf<unknown>('keys', 'type', 'gan', 'p2', 'cube'), CLOCK = oneOf<unknown>('keys', 'gan', 'p2', 'cube');
/** Ajustes aceitos de um backup. O endereço do servidor fica de fora: um arquivo de outra pessoa não deve mudar para onde o app conecta. */
const VALID: Partial<Record<keyof Settings, (x: unknown) => boolean>> = {
  theme: oneOf<unknown>('dark', 'light'), hold: between(0, 1500), name: (x) => typeof x === 'string' && x.length <= 40, entry: METHOD, clock: CLOCK, inspOn: bool, inspS: between(3, 60), inspAlert: oneOf<unknown>('off', 'voice', 'beep'),
  upd: oneOf<unknown>('cs', 'ds', 's', 'off'), hide: flags, sounds: bool, pb: bool, pbOf: (x) => Array.isArray(x) && x.length <= 40 && x.every((n) => n === 1 || (int(n) && between(AVG_MIN, AVG_MAX)(n))), pbFx: oneOf<unknown>('off', 'confetti', 'rain', 'fireworks'), pbSound: oneOf<unknown>('off', 'classic', 'fanfare', 'arcade'), pbMark: oneOf<unknown>('color', 'rainbow', 'off'), pbColor: (x) => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x), scrSize: between(SCR_SIZE.min, SCR_SIZE.max), phases: (x) => int(x) && between(1, MAX_PHASES)(x), focus: bool, left: bool, right: bool, contrast: bool, draw3d: bool, accent: (x) => typeof x === 'string', keys: strings, swipes: strings, count: (x) => oneOf<unknown>('day', 'week', 'month', 'custom')(obj(x)?.by) && [obj(x)!.from, obj(x)!.to].every((v) => v === undefined || v === '' || (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v))), histSpan: (x) => oneOf<unknown>('all', 'day', 'week', 'month', 'custom')(obj(x)?.by) && [obj(x)!.from, obj(x)!.to].every((v) => v === undefined || v === '' || (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v))), startKey: oneOf<unknown>('space', 'any'), stopKey: oneOf<unknown>('space', 'any'),
  look: (x) => !!obj(x), alt: (x) => !!obj(x), themes: Array.isArray, themeId: (x) => typeof x === 'string' && x.length <= 20, cubeStage: bool, cubeFocus: bool, cubeHold: bool, guessRot: bool, gyroSmooth: bool, gifGyro: bool, penBy: oneOf<unknown>('swipe', 'both', 'buttons'), widgets: Array.isArray, avgs: (x) => Array.isArray(x) && x.every(int), histAvgs: (x) => Array.isArray(x) && x.length === 2 && cleanHist(x)[0] === x[0] && cleanHist(x)[1] === x[1], foot: (x) => Array.isArray(x) && x.every((v) => typeof v === 'string'), cross: (x) => typeof x === 'string' && /^([URFDLB]|any)$/.test(x), drill: (x) => !!obj(x) && Object.values(obj(x)!).every((y) => Array.isArray(y) && y.length === 4 && y.every(num)), goals: (x) => !!obj(x) && Object.values(obj(x)!).every((g) => int(obj(g)?.n) && num(obj(g)?.target)),
  cube: (x) => !!obj(x) && (obj(x)!.model === undefined || oneOf<unknown>('black', 'white', 'stickerless', 'clear')(obj(x)!.model)) && (obj(x)!.scheme === undefined || oneOf<unknown>('western', 'japanese')(obj(x)!.scheme)) && (obj(x)!.custom === undefined || strings(obj(x)!.custom)),
};
const skinOk = (k: 'accent' | 'pbMark' | 'pbColor', v: unknown) => v !== undefined && !!VALID[k]?.(v);
const cleanSettings = (x: unknown, only?: readonly string[]) => Object.fromEntries(Object.entries(liftScrSize(obj(x) ?? {})).filter(([k, v]) => (!only || only.includes(k)) && VALID[k as keyof Settings]?.(v)).map(([k, v]) => [k, k === 'look' ? { ...cleanLook(v), image: undefined } : k === 'alt' ? cleanSkin(v, skinOk) : k === 'themes' ? cleanThemes(v, skinOk) : v])) as Partial<Settings>; // a imagem de fundo não vai no arquivo

function readCubing(d: Obj): ImportFile {
  let skipped = 0;
  const sessions = (d.sessions as unknown[]).flatMap((x): Incoming[] => {
    const s = obj(x); if (!s || !Array.isArray(s.solves)) return [];
    const solves = s.solves.flatMap((y) => { const c = cleanSolve(y); if (!c) skipped++; return c ? [c] : []; }), own = cleanSettings(s.set, SCOPED) as SessionSettings;
    return [{ id: text(s.id, 40) || 's' + hash(JSON.stringify(s)), name: text(s.name, 60) || tl`Sessão`, event: known(s.event) ? s.event : null, hint: text(s.event, 20), solves,
      extra: { ...(s.event === 'relay' ? { relay: relayOf({ event: 'relay', relay: s.relay as string }) } : {}), ...(METHOD(s.method) ? { method: s.method as Session['method'] } : {}), ...(CLOCK(s.clock) ? { clock: s.clock as Session['clock'] } : {}), ...(Object.keys(own).length ? { set: own } : {}) } }];
  });
  return { from: 'AgonTimer', sessions, set: { ...(obj(d.set)?.theme ? { alt: undefined } : {}), /* arquivo sem o outro modo: o daqui não combina com ele */ ...cleanSettings(d.set) }, skipped };
}

/** Tipos de scramble do csTimer (src/lang/en-us.js, `scrdata`) → modalidade. O Multi-Blind fica de fora: lá só há o tempo, sem os cubos resolvidos. */
const CSTIMER: Record<string, string> = {
  '333': '333', '333o': '333', '333noob': '333', '222so': '222', '222o': '222', '2223': '222', '444wca': '444', '444m': '444', '444': '444', '444yj': '444', '555wca': '555', '555': '555',
  '666wca': '666', '666si': '666', '666p': '666', '666s': '666', '777wca': '777', '777si': '777', '777p': '777', '777s': '777', '333ni': '333bf', '333fm': '333fm', '333oh': '333oh', '444bld': '444bf', '555bld': '555bf',
  clkwca: 'clock', mgmp: 'minx', pyrso: 'pyram', skbso: 'skewb', sqrs: 'sq1', ftoso: 'fto', pll: 'tr_pll', oll: 'tr_oll', zbll: 'tr_zbll', ll: 'tr_ll',
  klmso: 'kilominx', klmp: 'kilominx', giga: 'gigaminx', mpyrso: 'mtetram', mpyr: 'mtetram', ivyso: 'ivy', ivyo: 'ivy', ivy: 'ivy', rediso: 'redi', redim: 'redi', redi: 'redi', r234w: 'relay234', r234: 'relay234', rmngf: 'miniguild', '888': '888', '999': '999', '101010': '101010', '111111': '111111',
};
const parsed = (x: unknown): unknown => { if (typeof x !== 'string') return x; try { return JSON.parse(x); } catch { return null; } };
/** Ids estáveis para solves sem id no arquivo; linhas idênticas recebem ids diferentes. */
function ids(prefix: string) { const seen = new Map<string, number>(); return (key: string) => { const n = seen.get(key) ?? 0; seen.set(key, n + 1); return prefix + hash(n ? `${key}#${n}` : key); }; }
/** Modalidades do UkraTimer (js/scramble.js) com outro nome aqui. CMLL, LSLL, CLL, EG e L4E não têm equivalente: a pessoa escolhe. */
const UKRA: Record<string, string> = { pll: 'tr_pll', ll: 'tr_oll', zbll: 'tr_zbll' };
const ukraEvent = (type: string) => UKRA[type] ?? (known(type) ? type : null);
/** csTimer: `sessionN` = lista de [[penalidade, tempo em ms, …], scramble, comentário, data em s]; nomes e modalidades em `properties.sessionData`. */
function readCsTimer(d: Obj): ImportFile {
  const props = obj(parsed(d.properties)), meta = obj(parsed(props?.sessionData)) ?? {}, id = ids('c'); let skipped = 0;
  // o UkraTimer exporta neste formato e omite o tipo que o csTimer não conhece (FTO, CMLL…): sem ler os dados extras dele, a sessão entraria como 3x3
  const ukra = obj(parsed(props?.ukraTimerMeta)), types = new Map((Array.isArray(ukra?.sessions) ? ukra.sessions as unknown[] : []).map((x) => [obj(x)?.sessionId, text(obj(x)?.scrambleType, 20)]));
  const list = Object.keys(d).flatMap((key) => {
    const n = /^session(\d+)$/.exec(key)?.[1], rows = n ? parsed(d[key]) : null; if (!n || !Array.isArray(rows) || !rows.length) return [];
    const m = obj(meta[n]), opt = obj(m?.opt), type = String(opt?.scrType ?? m?.scr ?? '333'), name = String(m?.name ?? n).slice(0, 60), own = m?.ukraTimerSessionId, ukraType = own ? types.get(own) : undefined;
    const solves = rows.flatMap((r): Solve[] => {
      const time = Array.isArray(r) && Array.isArray(r[0]) ? r[0].map(Number) : [];
      if (!num(time[1])) { skipped++; return []; }
      return [{ id: id(JSON.stringify([time[1], r[1], r[3]])), t: Math.round(time[1]), pen: time[0] === -1 ? 'DNF' : time[0] === 2000 ? 2 : 0, scr: text(r[1], 4000).trim(), c: text(r[2], 300), ts: when(Number(r[3]) * 1000) }];
    });
    return [{ rank: num(m?.rank) ? m!.rank as number : 1e6 + +n, s: { id: own ? 'uk' + hash(String(own)) : `cs${n}_${hash(name)}`, name: /^\d+$/.test(name) ? `${ukra ? 'UkraTimer' : 'csTimer'} ${name}` : name, event: ukraType ? ukraEvent(ukraType) : CSTIMER[type] ?? null, hint: ukraType || type, solves } as Incoming }];
  });
  return { from: ukra ? 'UkraTimer' : 'csTimer', sessions: list.sort((a, b) => a.rank - b.rank).map((x) => x.s), skipped };
}

const CUBEDESK: Record<string, string> = { '333': '333', '222': '222', '444': '444', '555': '555', '666': '666', '777': '777', clock: 'clock', minx: 'minx', pyraminx: 'pyram', pyram: 'pyram', skewb: 'skewb', sq1: 'sq1', '333oh': '333oh', '333bl': '333bf', '333bf': '333bf', '444bf': '444bf', '555bf': '555bf', fto: 'fto' };
/** CubeDesk: {sessions, solves}; tempo em segundos. Uma sessão pode misturar modalidades, então vira uma sessão por modalidade. Treinos (`trainer_name`) ficam de fora. */
function readCubeDesk(d: Obj): ImportFile {
  const names = new Map((d.sessions as unknown[]).map((x) => [String(obj(x)?.id), text(obj(x)?.name, 60) || 'CubeDesk'])), out = new Map<string, Incoming>(), id = ids('d'); let skipped = 0;
  for (const x of d.solves as unknown[]) {
    const o = obj(x), raw = Number(o?.raw_time ?? o?.time), sid = String(o?.session_id);
    if (!o || o.trainer_name) continue;
    if (!num(raw) || !names.has(sid)) { skipped++; continue; }
    const type = String(o.event_type ?? o.cube_type ?? '333'), key = `${sid}|${type}`, at = o.ended_at ?? o.started_at, ts = when(typeof at === 'string' && !/^\d+$/.test(at) ? Date.parse(at) : Number(at));
    if (!out.has(key)) out.set(key, { id: 'cd' + hash(key), name: names.get(sid)!, event: CUBEDESK[type] ?? null, hint: type, solves: [] });
    out.get(key)!.solves.push({ id: id(typeof o.id === 'string' ? o.id : JSON.stringify([raw, o.scramble, at])), t: Math.round(raw * 1000), pen: o.dnf ? 'DNF' : o.plus_two ? 2 : 0, scr: text(o.scramble, 4000).trim(), c: text(o.notes, 300), ts });
  }
  return { from: 'CubeDesk', sessions: [...out.values()].map((s) => ({ ...s, solves: s.solves.sort((a, b) => a.ts - b.ts) })), skipped };
}
/** Reconhece o arquivo pelo conteúdo. Lança um erro com a mensagem para a pessoa. */
/** Arquivo de sincronização. Um arquivo que esta versão não entende por inteiro é recusado: gravar por cima apagaria o que ela ignorou. */
export function readSync(raw: string): SyncDoc {
  const d = obj(parsed(raw)); if (!d || d.kind !== 'sync' || !Array.isArray(d.sessions)) throw new Error(tl`O arquivo de sincronização do Drive está ilegível. Nada foi alterado.`);
  const f = readCubing(d), times = Object.entries(obj(d.gone) ?? {}).filter((x): x is [string, number] => num(x[1]));
  if (d.format !== 1 || f.sessions.some((s) => !s.event)) throw new Error(tl`O arquivo do Drive é de uma versão mais nova do AgonTimer. Atualize a página neste aparelho.`);
  const ms = new Map((d.sessions as unknown[]).map((x) => [obj(x)?.id, obj(x)?.m]));
  return { sessions: f.sessions.map((s) => { const m = ms.get(s.id); return { ...s.extra, id: s.id, name: s.name, event: s.event!, solves: s.solves, ...(num(m) ? { m } : {}) }; }), gone: Object.fromEntries(times), del: Array.isArray(d.del) ? d.del.filter((x): x is string => typeof x === 'string') : [] };
}
export function readImport(raw: string): ImportFile {
  const d = obj(parsed(raw.replace(/^\ufeff/, '')));
  if (!d) throw new Error(tl`O arquivo não é um backup válido: o conteúdo não pôde ser lido.`);
  const f = Array.isArray(d.sessions) && Array.isArray(d.solves) ? readCubeDesk(d) : Array.isArray(d.sessions) ? readCubing(d) : Object.keys(d).some((k) => /^session\d+$/.test(k)) ? readCsTimer(d) : null;
  if (!f) throw new Error(tl`Formato não reconhecido. Use um backup do AgonTimer, do csTimer, do UkraTimer ou do CubeDesk.`);
  if (!f.sessions.length) throw new Error(tl`O arquivo não tem nenhuma sessão com solves.`);
  return f;
}
/**
 * Junta as sessões importadas às atuais. Nada do que já existe é apagado ou alterado, e um solve que já está aqui (mesmo id, em qualquer sessão) não entra de novo.
 * Uma sessão só é completada se for a mesma: mesmo id e modalidade, e vazia ou com algum solve em comum. "s1", a sessão inicial, tem o mesmo id em todo navegador.
 */
export function mergeImport(d: Data, incoming: (Incoming & { event: string })[], newId: () => string, now = Date.now()): { data: Data; sessions: number; solves: number } {
  const have = new Set(d.sessions.flatMap((s) => s.solves.map((x) => x.id))), sessions = d.sessions.slice(); let added = 0, created = 0;
  for (const inc of incoming) {
    const fresh = inc.solves.filter((x) => !have.has(x.id) && !!have.add(x.id)).map((x) => (d.gone?.[x.id] ? { ...x, m: now } : x)); // já excluído aqui: importar é trazer de volta
    if (!fresh.length) continue;
    added += fresh.length;
    const i = sessions.findIndex((s) => s.id === inc.id), s = sessions[i], theirs = new Set(inc.solves.map((x) => x.id));
    if (s && sameEvent(s, { event: inc.event, relay: inc.extra?.relay }) && (!s.solves.length || s.solves.some((x) => theirs.has(x.id)))) { sessions[i] = { ...s, ...(s.solves.length ? {} : { name: inc.name, ...inc.extra }), solves: [...s.solves, ...fresh].sort((a, b) => a.ts - b.ts) }; continue; }
    created++; sessions.push({ ...inc.extra, id: s || d.del?.includes(inc.id) ? 's' + newId() : inc.id, name: inc.name, event: inc.event, solves: fresh });
  }
  return { data: added ? { ...d, sessions } : d, sessions: created, solves: added };
}
/**
 * Troca todas as sessões pelas do arquivo. As de antes entram em `del` e os solves em `gone`, para a troca valer também nos aparelhos sincronizados;
 * por isso as novas recebem outro id, e um solve que estava aqui e veio no arquivo conta como editado depois da exclusão.
 */
export function replaceImport(d: Data, incoming: (Incoming & { event: string })[], newId: () => string, now = Date.now()): { data: Data; sessions: number; solves: number } {
  const wiped = clearSolves(d, now), gone = { ...wiped.gone }, seen = new Set<string>(), sessions: Session[] = [];
  for (const inc of incoming) {
    const solves = inc.solves.filter((x) => !seen.has(x.id) && !!seen.add(x.id)).map((x) => { const at = gone[x.id]; if (at == null) return x; delete gone[x.id]; return { ...x, m: Math.max(now, at + 1) }; });
    if (solves.length) sessions.push({ ...inc.extra, id: 's' + newId(), name: inc.name, event: inc.event, solves });
  }
  if (!sessions.length) return { data: d, sessions: 0, solves: 0 };
  return { data: { ...d, gone, del: [...(d.del ?? []), ...d.sessions.map((s) => s.id)], sessions, cur: sessions[0].id }, sessions: sessions.length, solves: seen.size };
}
