/** Estado e regras das salas. Não conhece Bluetooth: recebe apenas facelets/movimentos normalizados. */
const rooms = new Map();
const code = () => { let c; do c = Math.random().toString(36).slice(2, 6).toUpperCase(); while (rooms.has(c)); return c; };
const clean = (s, n) => String(s ?? '').slice(0, n);
export const MODES = ['single', 'bo3', 'bo5', 'ao5', 'ao12', 'free'];
export function createRoom(sid, { name, event, mode, isPublic }, user) {
  const c = code();
  const r = { code: c, name: clean(name, 40) || 'Sala ' + c, event: clean(event, 12) || '333', mode: MODES.includes(mode) ? mode : 'free',
    isPublic: !!isPublic, host: sid, round: 0, scramble: null, members: new Map(), results: [], chat: [] };
  rooms.set(c, r); join(r, sid, user, false); return r;
}
export const get = (c) => rooms.get(String(c || '').toUpperCase());
export function join(r, sid, user, spectator) {
  r.members.set(sid, { id: sid, name: clean(user?.name, 24) || 'Cubista', spectator: !!spectator, sharing: false, facelets: null, joinedAt: Date.now() });
}
export function leave(sid) {
  const out = [];
  for (const r of rooms.values()) if (r.members.delete(sid)) {
    if (!r.members.size) rooms.delete(r.code);
    else if (r.host === sid) r.host = r.members.keys().next().value;
    out.push(r);
  }
  return out;
}
export const publicList = () => [...rooms.values()].filter((r) => r.isPublic).map((r) => ({ code: r.code, name: r.name, event: r.event, mode: r.mode, players: r.members.size }));
export function snapshot(r) {
  return { code: r.code, name: r.name, event: r.event, mode: r.mode, isPublic: r.isPublic, host: r.host, round: r.round, scramble: r.scramble,
    members: [...r.members.values()].map(({ facelets, ...m }) => m), results: r.results, chat: r.chat.slice(-50) };
}
export function submitResult(r, sid, { ms, pen, round }) {
  const m = r.members.get(sid);
  if (!m || m.spectator || !Number.isFinite(ms) || ms < 0) return null;
  if (!r.scramble || round !== r.round) return null; // só vale para a rodada em andamento
  if (r.results.some((x) => x.round === r.round && x.user === sid)) return null; // um resultado por rodada
  const res = { round: r.round, user: sid, name: m.name, ms: Math.round(ms), pen: pen === 2 || pen === 'DNF' ? pen : 0 };
  r.results.push(res); return res;
}
export function chat(r, sid, text) {
  const m = r.members.get(sid); const t = clean(text, 300).trim();
  if (!m || !t) return null;
  const msg = { user: sid, name: m.name, text: t, ts: Date.now() }; r.chat.push(msg); if (r.chat.length > 200) r.chat.shift(); return msg;
}
