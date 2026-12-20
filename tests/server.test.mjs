import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { io as ioc } from 'socket.io-client';
import { start } from '../server/index.js';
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
    const rn = once(a, 'result:new'); expect((await emit(b, 'result:submit', { ms: 12340, pen: 0 })).ok).toBe(true);
    expect((await rn).ms).toBe(12340);
    expect((await emit(b, 'result:submit', { ms: 1, pen: 0 })).ok).toBe(false); // 1 por rodada
    const cm = once(a, 'chat:new'); b.emit('chat:send', { text: 'oi' }); expect((await cm).text).toBe('oi');
    await emit(b, 'room:leave'); b.emit('room:join', { code, user: { name: 'B' } });
    await new Promise((r) => setTimeout(r, 50));
    const F = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';
    a.emit('cube:share', { enabled: true }); a.emit('cube:state', { facelets: F });
    await new Promise((r) => setTimeout(r, 50));
    const late = await conn(); const st = once(late, 'cube:state');
    await emit(late, 'room:join', { code, user: { name: 'C' }, spectator: true });
    expect((await st).facelets).toBe(F); // recuperação de estado
    const mv = once(late, 'cube:move'); a.emit('cube:move', { move: "R'", ts: 1 }); expect((await mv).move).toBe("R'");
    a.emit('cube:move', { move: 'hack' });
    expect((await emit(late, 'latency:ping')) > 0).toBe(true);
    [a, b, late].forEach((s) => s.close());
  });
});
