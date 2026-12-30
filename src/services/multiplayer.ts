import type { Socket } from 'socket.io-client';
export interface Member { id: string; name: string; spectator: boolean; sharing: boolean }
export interface RoomResult { round: number; user: string; name: string; ms: number; pen: 0 | 2 | 'DNF' }
export interface RoomState { code: string; name: string; event: string; mode: string; isPublic: boolean; host: string; round: number; scramble: string | null; members: Member[]; results: RoomResult[]; chat: { user: string; name: string; text: string; ts: number }[] }
export interface PublicRoom { code: string; name: string; event: string; mode: string; players: number }
/** Cliente Socket.IO. Só trafega dados normalizados (facelets/movimentos), nunca protocolo Bluetooth. */
export const connectServer = async (url: string): Promise<Socket> => (await import('socket.io-client')).io(url, { transports: ['websocket'], reconnectionAttempts: 5 });
export const emitAck = <T = any>(s: Socket, ev: string, p?: unknown) => new Promise<T>((res) => s.emit(ev, p, res));
