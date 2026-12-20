import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import * as R from './rooms.js';
export function start(port = Number(process.env.PORT) || 3001) {
  const http = createServer((req, res) => {
    if (req.url === '/health') { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, service: 'cubing-server' })); return; }
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' }); res.end('cubing-server ok');
  });
  const io = new Server(http, { cors: { origin: true } });
  io.on('connection', (sock) => {
    let room = null;
    const upd = (r) => io.to(r.code).emit('room:update', R.snapshot(r));
    const enter = (r, user, spectator, ack) => {
      R.join(r, sock.id, user, spectator); room = r; sock.join(r.code); upd(r);
      // recuperação de estado: envia o último facelets de cada participante que compartilha
      for (const m of r.members.values()) if (m.sharing && m.facelets) sock.emit('cube:state', { user: m.id, facelets: m.facelets });
      ack?.({ ok: true, room: R.snapshot(r), me: sock.id });
    };
    sock.on('rooms:list', (_, ack) => ack?.(R.publicList()));
    sock.on('room:create', (p, ack) => { const r = R.createRoom(sock.id, p || {}, p?.user); room = r; sock.join(r.code); upd(r); ack?.({ ok: true, room: R.snapshot(r), me: sock.id }); });
    sock.on('room:join', (p, ack) => {
      const r = R.get(p?.code); if (!r) return ack?.({ ok: false, error: 'Sala não encontrada' });
      if (room) leave(); enter(r, p?.user, !!p?.spectator, ack);
    });
    const leave = () => { for (const r of R.leave(sock.id)) { sock.leave(r.code); io.to(r.code).emit('cube:stop', { user: sock.id }); if (R.get(r.code)) upd(r); } room = null; };
    sock.on('room:leave', (_, ack) => { leave(); ack?.({ ok: true }); });
    sock.on('disconnect', leave);
    sock.on('scramble:set', (p, ack) => { // somente o host define o scramble; inicia nova rodada
      if (!room || room.host !== sock.id || typeof p?.scramble !== 'string') return ack?.({ ok: false });
      room.round++; room.scramble = p.scramble.slice(0, 600); upd(room); ack?.({ ok: true });
    });
    sock.on('result:submit', (p, ack) => {
      if (!room) return ack?.({ ok: false }); const res = R.submitResult(room, sock.id, p || {});
      if (!res) return ack?.({ ok: false, error: 'Resultado inválido ou já enviado nesta rodada' });
      io.to(room.code).emit('result:new', res); upd(room); ack?.({ ok: true });
    });
    sock.on('chat:send', (p) => { if (!room) return; const m = R.chat(room, sock.id, p?.text); if (m) io.to(room.code).emit('chat:new', m); });
    sock.on('cube:share', (p) => {
      const m = room?.members.get(sock.id); if (!m) return; m.sharing = !!p?.enabled; if (!m.sharing) m.facelets = null;
      if (!m.sharing) io.to(room.code).emit('cube:stop', { user: sock.id }); upd(room);
    });
    // Dados normalizados: facelets (54 chars Kociemba) e movimentos em notação padrão.
    sock.on('cube:state', (p) => { const m = room?.members.get(sock.id); if (!m?.sharing || !/^[URFDLB]{54}$/.test(p?.facelets)) return; m.facelets = p.facelets; sock.to(room.code).emit('cube:state', { user: sock.id, facelets: p.facelets, ts: p.ts }); });
    sock.on('cube:move', (p) => { const m = room?.members.get(sock.id); if (!m?.sharing || !/^[URFDLB](2|')?$/.test(p?.move)) return; sock.to(room.code).emit('cube:move', { user: sock.id, move: p.move, ts: p.ts }); });
    sock.on('latency:ping', (_, ack) => ack?.(Date.now()));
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
