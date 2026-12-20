import { applyMove, SOLVED } from './facelets';
export type TrackKind = 'move' | 'facelets' | 'duplicate' | 'stale' | 'invalid';
export interface TrackResult { kind: TrackKind; state: string; missed: number; diverged: boolean }
/** Reconstrói o estado do cubo a partir de MOVEs numerados (serial 0-255 circular) e FACELETS, descartando duplicados e fora de ordem. */
export class CubeTracker {
  state = SOLVED; last: number | null = null; synced = false;
  stats = { moves: 0, duplicates: 0, stale: 0, missed: 0, divergences: 0 };
  /** Nova conexão: o estado só é confiável após o primeiro FACELETS. */
  reset() { this.last = null; this.synced = false; }
  move(move: string, serial: number): TrackResult {
    const n = applyMove(this.state, move);
    if (!n) return { kind: 'invalid', state: this.state, missed: 0, diverged: false };
    let missed = 0;
    if (this.last !== null) {
      const d = (serial - this.last) & 255;
      if (d === 0) { this.stats.duplicates++; return { kind: 'duplicate', state: this.state, missed: 0, diverged: false }; }
      if (d >= 128) { this.stats.stale++; return { kind: 'stale', state: this.state, missed: 0, diverged: false }; }
      if (d > 1) { missed = d - 1; this.stats.missed += missed; this.synced = false; } // perdeu movimentos: precisa ressincronizar
    }
    this.state = n; this.last = serial; this.stats.moves++;
    return { kind: 'move', state: n, missed, diverged: false };
  }
  facelets(f: string, serial: number): TrackResult {
    let diverged = false;
    if (this.last !== null) {
      const d = (serial - this.last) & 255;
      if (d >= 128) { this.stats.stale++; return { kind: 'stale', state: this.state, missed: 0, diverged: false }; } // FACELETS mais antigo que o estado atual
      if (d === 0 && f !== this.state) { diverged = true; this.stats.divergences++; }
    }
    this.state = f; this.last = serial; this.synced = true;
    return { kind: 'facelets', state: f, missed: 0, diverged };
  }
}
