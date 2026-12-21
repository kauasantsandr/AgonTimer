import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { io as ioc } from 'socket.io-client';
import { start, parseOrigins } from '../server/index.js';
let srv; const url = () => 'http://localhost:' + srv.port;
beforeAll(async () => { srv = await start(0); }); afterAll(() => { srv.io.close(); });
const conn = () => new Promise((r) => { const s = ioc(url()); s.on('connect', () => r(s)); });
const emit = (s, e, p) => new Promise((r) => s.emit(e, p, r));
const once = (s, e) => new Promise((r) => s.once(e, r));
describe('multiplayer real', () => {
  it('expõe health check HTTP', async () => {
    const response = await fetch(url() + '/health');
    expect(response.ok).toBe(true);
    expect(await response.json()).toEqual({ ok: true, service: 'cubing-server' });
  });
  it('sala, scramble, resultado, chat e cubo compartilhado entre dois clientes', async () => {
    const a = await conn(), b = await conn();
    const c = await emit(a, 'room:create', { name: 'T', event: '333', mode: 'ao5', isPublic: true, user: { name: 'A' } });
    expect(c.ok).toBe(true); const code = c.room.code;
    expect((await emit(b, 'rooms:list')).some((r) => r.code === code)).toBe(true);
    expect((await emit(b, 'room:join', { code, user: { name: 'B' } })).room.members.length).toBe(2);
    const sc = once(b, 'room:update'); await emit(a, 'scramble:set', { scramble: "R U R'" });
    expect((await sc).scramble).toBe("R U R'");
    expect((await emit(b, 'scramble:set', { scramble: 'x' })).ok).toBe(false); // só o host
    const rn = once(a, 'result:new'); expect((await emit(b, 'result:submit', { round: 1, ms: 12340, pen: 0 })).ok).toBe(true);
    expect((await rn).ms).toBe(12340);
    expect((await emit(b, 'result:submit', { round: 1, ms: 1, pen: 0 })).ok).toBe(false); // 1 por rodada
    const cm = once(a, 'chat:new'); b.emit('chat:send', { text: 'oi' }); expect((await cm).text).toBe('oi');
    await emit(b, 'room:leave'); b.emit('room:join', { code, user: { name: 'B' } });
    await new Promise((r) => setTimeout(r, 50));
    const F = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';
    a.emit('cube:share', { enabled: true }); a.emit('cube:state', { facelets: F });
    await new Promise((r) => setTimeout(r, 50));
    const late = await conn(); const st = once(late, 'cube:state');
    await emit(late, 'room:join', { code, user: { name: 'C' }, spectator: true });
    expect((await st).facelets).toBe(F); // recuperação de estado
    const mv = once(late, 'cube:move'); a.emit('cube:move', { move: "R'", facelets: F, ts: { x: 1 } }); const got = await mv; expect(got.move).toBe("R'"); expect(got.ts).toBeUndefined();
    a.emit('cube:move', { move: 'hack' });
    expect((await emit(late, 'latency:ping')) > 0).toBe(true);
    [a, b, late].forEach((s) => s.close());
  });
  it('mensagens malformadas não derrubam o servidor', async () => {
    const a = await conn();
    for (const ev of ['rooms:list', 'room:create', 'room:join', 'room:leave', 'scramble:set', 'result:submit', 'chat:send', 'cube:share', 'cube:state', 'cube:move', 'latency:ping'])
      for (const args of [[], [null, 'x'], ['x', 1], [[], {}], [{ code: { toString: 1 }, name: { toString: 1 }, user: 7, move: ['R'], text: { toString: 1 } }, null]]) a.emit(ev, ...args);
    expect((await fetch(url() + '/health')).ok).toBe(true);
    expect(await emit(a, 'latency:ping')).toBeGreaterThan(0); a.close();
  });
  it('resultado só vale para a rodada em andamento', async () => {
    const a = await conn(); await emit(a, 'room:create', { event: '222', user: { name: 'A' } });
    expect((await emit(a, 'result:submit', { round: 0, ms: 1000, pen: 0 })).ok).toBe(false); // sem scramble
    await emit(a, 'scramble:set', { scramble: 'R U' }); await emit(a, 'scramble:set', { scramble: 'F R' });
    expect((await emit(a, 'result:submit', { round: 1, ms: 1000, pen: 0 })).ok).toBe(false);
    expect((await emit(a, 'result:submit', { ms: 1000, pen: 0 })).ok).toBe(false);
    expect((await emit(a, 'result:submit', { round: 2, ms: 1000, pen: 0 })).ok).toBe(true); a.close();
  });
  it('quem entra depois recebe o estado do cubo já com os movimentos', async () => {
    const a = await conn(), b = await conn(); const { room } = await emit(a, 'room:create', { user: { name: 'A' } });
    const F = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB', G = 'BBBUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLUUUBBBBBB';
    a.emit('cube:share', { enabled: true }); a.emit('cube:state', { facelets: F }); a.emit('cube:move', { move: 'R', facelets: G }); await emit(a, 'latency:ping');
    const st = once(b, 'cube:state'); await emit(b, 'room:join', { code: room.code }); expect((await st).facelets).toBe(G); a.close(); b.close();
  });
  it('criar outra sala sai da anterior', async () => {
    const a = await conn(), b = await conn(); const first = await emit(a, 'room:create', { isPublic: true }), second = await emit(a, 'room:create', { isPublic: true });
    const codes = (await emit(b, 'rooms:list')).map((r) => r.code); expect(codes).toContain(second.room.code); expect(codes).not.toContain(first.room.code); a.close(); b.close();
  });
});
describe('origens autorizadas (ALLOWED_ORIGINS)', () => {
  const tryConnect = (port, origin) => new Promise((r) => {
    const s = ioc('http://localhost:' + port, { transports: ['websocket'], reconnection: false, extraHeaders: { origin } });
    s.on('connect', () => { s.close(); r(true); }); s.on('connect_error', () => { s.close(); r(false); });
  });
  it('lê a lista separada por vírgulas', () => expect(parseOrigins(' https://a.app/, https://b.app ,')).toEqual(['https://a.app', 'https://b.app']));
  it('aceita só os sites da lista, também por WebSocket', async () => {
    const s = await start(0, ['https://resenha-timer.vercel.app']);
    try {
      expect(await tryConnect(s.port, 'https://resenha-timer.vercel.app')).toBe(true);
      expect(await tryConnect(s.port, 'https://outro-site.example')).toBe(false);
    } finally { s.io.close(); }
  });
});
