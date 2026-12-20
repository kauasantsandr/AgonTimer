import { useCallback, useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { connectServer, emitAck, type PublicRoom, type RoomResult, type RoomState } from '../services/multiplayer';
import { applyMove, SOLVED } from '../cube/facelets';
import type { CubeEvent } from '../services/gan/normalize';
export function useRoom(url: string, userName: string) {
  const sock = useRef<Socket | null>(null); const [status, setStatus] = useState<'off' | 'connecting' | 'on'>('off'); const [error, setError] = useState<string>();
  const [room, setRoom] = useState<RoomState | null>(null); const [me, setMe] = useState(''); const [list, setList] = useState<PublicRoom[]>([]);
  const [cubes, setCubes] = useState<Record<string, string>>({}); const [latency, setLatency] = useState<number>(); const sharing = useRef(false);
  const connect = useCallback(() => {
    sock.current?.close(); setStatus('connecting'); setError(undefined); const s = connectServer(url); sock.current = s;
    s.on('connect', () => { setStatus('on'); setMe(s.id!); });
    s.on('connect_error', () => { setStatus('off'); setError('Não foi possível conectar ao servidor ' + url + '. Rode "npm run server".'); });
    s.on('disconnect', () => { setStatus('off'); setRoom(null); setCubes({}); });
    s.on('room:update', (r: RoomState) => setRoom(r));
    s.on('result:new', (_: RoomResult) => {});
    s.on('chat:new', (m) => setRoom((r) => (r ? { ...r, chat: [...r.chat, m] } : r)));
    s.on('cube:state', (p: { user: string; facelets: string }) => setCubes((c) => ({ ...c, [p.user]: p.facelets })));
    s.on('cube:move', (p: { user: string; move: string }) => setCubes((c) => ({ ...c, [p.user]: applyMove(c[p.user] ?? SOLVED, p.move) ?? c[p.user] })));
    s.on('cube:stop', (p: { user: string }) => setCubes((c) => { const { [p.user]: _, ...rest } = c; return rest; }));
  }, [url]);
  useEffect(() => { if (status !== 'on') return; const s = sock.current!; const t0 = () => { const a = performance.now(); s.emit('latency:ping', null, () => setLatency(Math.round(performance.now() - a))); }; t0(); const i = setInterval(t0, 3000); return () => clearInterval(i); }, [status]);
  useEffect(() => () => { sock.current?.close(); }, []);
  const enter = async (ev: string, p: object) => { const r = await emitAck(sock.current!, ev, { ...p, user: { name: userName } }); if (r.ok) { setRoom(r.room); setMe(r.me); setCubes({}); } else setError(r.error); return r; };
  return {
    status, error, room, me, list, cubes, latency, isHost: !!room && room.host === me, connect,
    disconnect: () => { sock.current?.close(); sock.current = null; setStatus('off'); setRoom(null); },
    refresh: async () => setList(await emitAck(sock.current!, 'rooms:list')),
    create: (p: { name: string; event: string; mode: string; isPublic: boolean }) => enter('room:create', p),
    join: (code: string, spectator: boolean) => enter('room:join', { code, spectator }),
    leave: async () => { await emitAck(sock.current!, 'room:leave'); setRoom(null); setCubes({}); sharing.current = false; },
    setScramble: (scramble: string) => emitAck(sock.current!, 'scramble:set', { scramble }),
    submit: async (ms: number, pen: 0 | 2 | 'DNF') => { const r = await emitAck(sock.current!, 'result:submit', { ms, pen }); if (!r.ok) setError(r.error); return r; },
    chat: (text: string) => sock.current?.emit('chat:send', { text }),
    share: (enabled: boolean, facelets?: string) => { sharing.current = enabled; sock.current?.emit('cube:share', { enabled }); if (enabled && facelets) sock.current?.emit('cube:state', { facelets }); },
    /** Encaminha evento normalizado do Smart Cube local (sem protocolo Bluetooth). */
    forward: (e: CubeEvent) => { if (!sharing.current || !sock.current) return; if (e.type === 'facelets') sock.current.emit('cube:state', { facelets: e.facelets, ts: Date.now() }); else if (e.type === 'move') sock.current.emit('cube:move', { move: e.move, ts: Date.now() }); },
    get sharingNow() { return sharing.current; },
  };
}
