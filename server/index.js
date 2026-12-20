import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import * as R from './rooms.js';
const isFacelets = (f) => typeof f === 'string' && /^[URFDLB]{54}$/.test(f);
const num = (v) => (Number.isFinite(v) ? v : undefined);
export function start(port = Number(process.env.PORT) || 3001) {
  const http = createServer((req, res) => {
    if (req.url === '/health') { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, service: 'cubing-server' })); return; }
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }); res.end('cubing-server ok');
  });
  const io = new Server(http, { cors: { origin: true } });
  io.on('connection', (sock) => {
    let room = null;
    // Tudo que chega do cliente é não confiável: garante payload objeto e ack função, e um erro no tratamento não derruba o processo.
    const on = (ev, fn) => sock.on(ev, (...args) => {
      const ack = typeof args.at(-1) === 'function' ? args.pop() : undefined;
      const p = args[0] && typeof args[0] === 'object' ? args[0] : {};
      try { fn(p, ack); } catch (error) { console.error(`Mensagem inválida em "${ev}":`, error?.message ?? error); }
    });
    const upd = (r) => io.to(r.code).emit('room:update', R.snapshot(r));
    const enter = (r, user, spectator, ack) => {
      R.join(r, sock.id, user, spectator); room = r; sock.join(r.code); upd(r);
      // recuperação de estado: envia o último facelets de cada participante que compartilha
      for (const m of r.members.values()) if (m.sharing && m.facelets) sock.emit('cube:state', { user: m.id, facelets: m.facelets });
      ack?.({ ok: true, room: R.snapshot(r), me: sock.id });
    };
    on('rooms:list', (p, ack) => ack?.(R.publicList()));
    on('room:create', (p, ack) => { if (room) leave(); const r = R.createRoom(sock.id, p, p.user); room = r; sock.join(r.code); upd(r); ack?.({ ok: true, room: R.snapshot(r), me: sock.id }); });
    on('room:join', (p, ack) => {
      const r = R.get(p?.code); if (!r) return ack?.({ ok: false, error: 'Sala não encontrada' });
      if (room) leave(); enter(r, p?.user, !!p?.spectator, ack);
    });
    const leave = () => { for (const r of R.leave(sock.id)) { sock.leave(r.code); io.to(r.code).emit('cube:stop', { user: sock.id }); if (R.get(r.code)) upd(r); } room = null; };
    on('room:leave', (p, ack) => { leave(); ack?.({ ok: true }); });
    sock.on('disconnect', leave);
    on('scramble:set', (p, ack) => { // somente o host define o scramble; inicia nova rodada
      if (!room || room.host !== sock.id || typeof p?.scramble !== 'string') return ack?.({ ok: false });
      room.round++; room.scramble = p.scramble.slice(0, 600); upd(room); ack?.({ ok: true });
    });
    on('result:submit', (p, ack) => {
      if (!room) return ack?.({ ok: false }); const res = R.submitResult(room, sock.id, p);
      if (!res) return ack?.({ ok: false, error: 'Resultado inválido ou já enviado nesta rodada' });
      io.to(room.code).emit('result:new', res); upd(room); ack?.({ ok: true });
    });
    on('chat:send', (p) => { if (!room) return; const m = R.chat(room, sock.id, p?.text); if (m) io.to(room.code).emit('chat:new', m); });
    on('cube:share', (p) => {
      const m = room?.members.get(sock.id); if (!m) return; m.sharing = !!p?.enabled; if (!m.sharing) m.facelets = null;
      if (!m.sharing) io.to(room.code).emit('cube:stop', { user: sock.id }); upd(room);
    });
    // Dados normalizados: facelets (54 chars Kociemba) e movimentos em notação padrão.
    on('cube:state', (p) => { const m = room?.members.get(sock.id); if (!m?.sharing || !isFacelets(p.facelets)) return; m.facelets = p.facelets; sock.to(room.code).emit('cube:state', { user: sock.id, facelets: p.facelets, ts: num(p.ts) }); });
    // O movimento leva o estado resultante: quem entra depois recebe o estado atual e ninguém acumula erro.
    on('cube:move', (p) => { const m = room?.members.get(sock.id); if (!m?.sharing || typeof p.move !== 'string' || !/^[URFDLB](2|')?$/.test(p.move) || !isFacelets(p.facelets)) return; m.facelets = p.facelets; sock.to(room.code).emit('cube:move', { user: sock.id, move: p.move, facelets: p.facelets, ts: num(p.ts) }); });
    on('latency:ping', (p, ack) => ack?.(Date.now()));
  });
  return new Promise((resolve, reject) => {
    const onError = (error) => reject(error);
    http.once('error', onError);
    http.listen(port, () => {
      http.off('error', onError);
      resolve({ io, http, port: http.address().port });
    });
  });
}
const isDirectExecution = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectExecution) {
  start().then((s) => console.log('cubing-server em http://localhost:' + s.port))
    .catch((error) => { console.error('Falha ao iniciar o servidor CUBING:', error); process.exitCode = 1; });
}
