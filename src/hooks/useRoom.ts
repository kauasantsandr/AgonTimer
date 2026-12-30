import { tl } from '../lib/i18n';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { connectServer, emitAck, type PublicRoom, type RoomResult, type RoomState } from '../services/multiplayer';
import type { CubeUpdate } from './useSmartCube';
export function useRoom(url: string, userName: string) {
  const sock = useRef<Socket | null>(null); const [status, setStatus] = useState<'off' | 'connecting' | 'on'>('off'); const [error, setError] = useState<string>();
  const [room, setRoom] = useState<RoomState | null>(null); const [me, setMe] = useState(''); const [list, setList] = useState<PublicRoom[]>([]);
  const [cubes, setCubes] = useState<Record<string, string>>({}); const [latency, setLatency] = useState<number>(); const sharing = useRef(false); const code = useRef<string | null>(null);
  code.current = room?.code ?? null;
  const turn = useRef(0); // conexão pedida por último: o cliente é baixado na hora, e nesse meio-tempo a pessoa pode desistir
  const connect = useCallback(async () => {
    const mine = ++turn.current; sock.current?.close(); setStatus('connecting'); setError(undefined);
    let s: Socket; try { s = await connectServer(url); } catch { if (mine === turn.current) { setStatus('off'); setError(tl`Não foi possível conectar ao servidor ` + url + tl`. Rode "npm run server".`); } return; }
    if (mine !== turn.current) { s.close(); return; } sock.current = s;
    s.on('connect', () => { setStatus('on'); setMe(s.id!); });
    s.on('connect_error', () => { setStatus('off'); setError(tl`Não foi possível conectar ao servidor ` + url + tl`. Rode "npm run server".`); });
    s.on('disconnect', (reason) => {
      if (code.current && reason !== 'io client disconnect') setError(tl`Conexão perdida. Se a sala ainda existir, entre de novo com o código ${code.current}.`);
      setStatus('off'); setRoom(null); setCubes({}); sharing.current = false;
    });
    s.on('room:update', (r: RoomState) => setRoom(r));
    s.on('result:new', (_: RoomResult) => {});
    s.on('chat:new', (m) => setRoom((r) => (r ? { ...r, chat: [...r.chat, m] } : r)));
    s.on('cube:state', (p: { user: string; facelets: string }) => setCubes((c) => ({ ...c, [p.user]: p.facelets })));
    s.on('cube:move', (p: { user: string; move: string; facelets: string }) => setCubes((c) => ({ ...c, [p.user]: p.facelets })));
    s.on('cube:stop', (p: { user: string }) => setCubes((c) => { const { [p.user]: _, ...rest } = c; return rest; }));
  }, [url]);
  useEffect(() => { if (status !== 'on') return; const s = sock.current!; const t0 = () => { const a = performance.now(); s.emit('latency:ping', null, () => setLatency(Math.round(performance.now() - a))); }; t0(); const i = setInterval(t0, 3000); return () => clearInterval(i); }, [status]);
  useEffect(() => () => { turn.current++; sock.current?.close(); }, []);
  // Limpa os cubos antes do pedido: o servidor envia o estado dos compartilhados antes do ack.
  const enter = async (ev: string, p: object) => { setCubes({}); sharing.current = false; const r = await emitAck(sock.current!, ev, { ...p, user: { name: userName } }); if (r.ok) { setRoom(r.room); setMe(r.me); setError(undefined); } else setError(r.error); return r; };
  return {
    status, error, room, me, list, cubes, latency, isHost: !!room && room.host === me, connect,
    disconnect: () => { turn.current++; sock.current?.close(); sock.current = null; setStatus('off'); setRoom(null); },
    refresh: async () => setList(await emitAck(sock.current!, 'rooms:list')),
    create: (p: { name: string; event: string; mode: string; isPublic: boolean }) => enter('room:create', p),
    join: (code: string, spectator: boolean) => enter('room:join', { code, spectator }),
    leave: async () => { await emitAck(sock.current!, 'room:leave'); setRoom(null); setCubes({}); sharing.current = false; },
    setScramble: (scramble: string) => emitAck(sock.current!, 'scramble:set', { scramble }),
    submit: async (round: number, ms: number, pen: 0 | 2 | 'DNF') => { const r = await emitAck(sock.current!, 'result:submit', { round, ms, pen }); setError(r.ok ? undefined : r.error); return r; },
    chat: (text: string) => sock.current?.emit('chat:send', { text }),
    share: (enabled: boolean, facelets?: string) => { sharing.current = enabled; sock.current?.emit('cube:share', { enabled }); if (enabled && facelets) sock.current?.emit('cube:state', { facelets }); },
    /** Encaminha evento normalizado do Smart Cube local (sem protocolo Bluetooth). */
    forward: (e: CubeUpdate) => { if (!sharing.current || !sock.current) return; if (e.type === 'disconnect') { sharing.current = false; sock.current.emit('cube:share', { enabled: false }); } else if (e.type === 'facelets') sock.current.emit('cube:state', { facelets: e.facelets, ts: Date.now() }); else if (e.type === 'move') sock.current.emit('cube:move', { move: e.move, facelets: e.facelets, ts: Date.now() }); },
  };
}
