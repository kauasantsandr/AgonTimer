import { useCallback, useRef, useState } from 'react';
import { connectCube, CubeMacError, type CubeLink } from '../services/gan/cube';
import { BluetoothOffError, type NeedsFlag } from '../services/gan/bluetooth';
import type { CubeEvent } from '../services/gan/normalize';
import { SOLVED } from '../cube/facelets';
import { CubeTracker } from '../cube/tracker';
import { gyro } from '../cube/gyro';
import { cubeModel } from '../services/gan/models';
export interface MoveLog { move: string; at?: number; cubeTs: number | null }
export type LinkStatus = 'disconnected' | 'connecting' | 'connected';
export type SyncState = 'none' | 'syncing' | 'synced' | 'diverged' | 'missed';
/** Evento já validado pelo tracker (sem duplicados/fora de ordem) e com o estado resultante. */
export type CubeUpdate = CubeEvent & { facelets?: string };
/** Estado do Smart Cube físico, reconstruído com controle de sequência. A comunicação Bluetooth está em services/gan/cube.ts. */
export function useSmartCube(onEvent?: (e: CubeUpdate) => void) {
  const [status, setStatus] = useState<LinkStatus>('disconnected'); const [facelets, setFacelets] = useState(SOLVED);
  const [name, setName] = useState<string>(); const [battery, setBattery] = useState<number>(); const [error, setError] = useState<string>(); const [needsFlag, setNeedsFlag] = useState<NeedsFlag>(false);
  const [moves, setMoves] = useState<MoveLog[]>([]); const [sync, setSync] = useState<SyncState>('none'); const [lost, setLost] = useState(false);
  const [stats, setStats] = useState({ moves: 0, duplicates: 0, stale: 0, missed: 0, divergences: 0 });
  const link = useRef<CubeLink | null>(null); const tr = useRef(new CubeTracker()); const cb = useRef(onEvent); cb.current = onEvent;
  const wanted = useRef(false); const lastSync = useRef(0); const hasGyro = useRef(false); const [gyroOn, setGyroOn] = useState(false);
  const requestSync = useCallback(() => { const now = Date.now(); if (now - lastSync.current < 500) return; lastSync.current = now; link.current?.sync().catch((e) => setError(String(e?.message ?? e))); }, []);
  const handle = useCallback((e: CubeEvent) => {
    const t = tr.current;
    if (e.type === 'gyro') { if (!hasGyro.current) { hasGyro.current = true; setGyroOn(true); } gyro.push(e.q, e.at); return; } // fora do React: chega a todo instante
    if (e.type === 'facelets') {
      const r = t.facelets(e.facelets, e.serial); setStats({ ...t.stats }); if (r.kind === 'stale') return;
      setFacelets(r.state); setSync(r.diverged ? 'diverged' : 'synced'); cb.current?.({ ...e, facelets: r.state });
    } else if (e.type === 'move') {
      const r = t.move(e.move, e.serial); setStats({ ...t.stats }); if (r.kind !== 'move') return; // duplicado, fora de ordem ou inválido
      setFacelets(r.state); setMoves((m) => [...m.slice(-499), { move: e.move, at: e.at, cubeTs: e.cubeTs }]);
      if (r.missed) { setSync('missed'); requestSync(); }
      cb.current?.({ ...e, facelets: r.state });
    } else if (e.type === 'hardware') { const n = cubeModel(e.name, e.device); if (n) setName(n); } // um pacote sem nome não apaga o já conhecido
    else if (e.type === 'battery') setBattery(e.level);
    else if (e.type === 'disconnect') { gyro.clear(); hasGyro.current = false; setGyroOn(false); setStatus('disconnected'); setSync('none'); link.current = null; t.reset(); setLost(wanted.current); wanted.current = false; cb.current?.(e); }
  }, [requestSync]);
  const connect = useCallback(async () => {
    setError(undefined); setNeedsFlag(false); setLost(false); setStatus('connecting'); tr.current.reset(); setSync('syncing');
    try { link.current = await connectCube(handle); wanted.current = true; setStatus('connected'); }
    catch (e: any) { setStatus('disconnected'); setSync('none'); setError(e?.message ?? String(e)); setNeedsFlag(e instanceof CubeMacError && e.needsFlag ? 'mac' : e instanceof BluetoothOffError && e.needsFlag && 'bluetooth'); }
  }, [handle]);
  const disconnect = useCallback(() => { gyro.clear(); hasGyro.current = false; setGyroOn(false); wanted.current = false; link.current?.disconnect(); link.current = null; tr.current.reset(); setStatus('disconnected'); setSync('none'); setLost(false); cb.current?.({ type: 'disconnect' }); }, []);
  const resync = useCallback(() => { setSync('syncing'); requestSync(); }, [requestSync]);
  /** REQUEST_RESET: o cubo passa a considerar o estado atual como resolvido. */
  const markSolved = useCallback(async () => { try { await link.current?.reset(); setSync('syncing'); await link.current?.sync(); } catch (e: any) { setError(e?.message ?? String(e)); } }, []);
  return { /** o cubo envia giroscópio */ gyroOn, calibrateGyro: gyro.calibrate, status, facelets, name, battery, error, needsFlag, moves, sync, stats, lost, connect, disconnect, resync, markSolved, clearMoves: () => setMoves([]) };
}
