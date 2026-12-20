import { useEffect, useRef, useState } from 'react';
import type { useApp } from '../store/AppStore';
import type { GanPhase } from '../services/gan/timerState';
import type { Source } from '../types';
import type { useScramble } from './useScramble';
import { useTraining } from './useTraining';
import { encodeMoves } from '../lib/moves';
import { INITIAL, step, type Core, type CoreEvent, type Result } from '../timer/core';
const SRC: Record<Result['clock'], Source> = { manual: 'timer', gan: 'gan-timer', cube: 'smart-cube' };
/** Após a parada, espera os últimos giros do cubo; se não chegarem, pede o estado a ele e só então conclui. */
const ASK_MS = 350, VERDICT_MS = 1300, MIN_MOVES = 3;
export type Scr = ReturnType<typeof useScramble> & { /** scramble definido pela sala: não pode ser trocado */ locked: boolean };
interface P { app: ReturnType<typeof useApp>; scr: Scr; trainable: boolean; cube: { connected: boolean; facelets: string; sync(): void }; /** GAN Timer conectado e com leitura ativa */ ganReady: boolean }
/**
 * Controlador da tentativa: liga as fontes (teclado/toque, GAN Timer, Smart Cube) ao núcleo, grava e confere.
 * Vive no Shell, então a tentativa sobrevive à troca de página. O tempo é gravado na parada; a conferência com o cubo vem depois e nunca o descarta.
 */
export function useAttempt(p: P) {
  const ref = useRef<Core>(INITIAL); const [core, setCore] = useState<Core>(INITIAL); const P_ = useRef(p); P_.current = p;
  const [lastId, setLastId] = useState<string | null>(null); const id = useRef<string | null>(null); const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  // Durante a tentativa e a conferência, o scramble seguido pelo cubo é o do início, mesmo que a sala ou a sessão mude.
  const frozen = core.phase === 'running' || core.review === 'checking' || core.review === 'save';
  const scramble = frozen ? core.scr : p.scr.scramble;
  const now = () => performance.now();
  const training = useTraining({ scramble, trainable: p.trainable, cubeConnected: p.cube.connected, facelets: p.cube.facelets,
    onStart: () => send({ type: 'cubeStart', at: now() }),
    onLost: () => { settle('ok'); send({ type: 'cubeLost', at: now() }); },
    onSolved: (r) => { if (ref.current.review === 'checking') settle('ok'); else send({ type: 'cubeSolved', at: now(), ms: r.ms, auto: !!P_.current.app.set.cubeAuto }); } });
  const T = useRef(training); T.current = training;

  const apply = (e: CoreEvent) => {
    const { app, scr, ganReady } = P_.current, s = app.set;
    const r = step(ref.current, e, { insp: s.insp, inspMs: (s.inspS ?? 15) * 1000, hold: s.hold, ganOwns: ganReady, scr: scr.scramble, sid: app.session.id });
    if (r.s !== ref.current) { ref.current = r.s; setCore(r.s); }
    return r.record;
  };
  const remember = (x: string) => { id.current = x; setLastId(x); };
  const save = (r: Result) => {
    const m = T.current.machine.current, tracked = (m.phase === 'solving' || m.phase === 'solved') && m.length >= MIN_MOVES;
    const added = P_.current.app.addSolve(r.ms, r.pen, r.scr, { src: SRC[r.clock], sid: r.sid, mv: tracked ? encodeMoves(m.moves) : undefined });
    if (!added) return;
    remember(added);
    if (r.clock !== 'cube' && tracked && m.phase === 'solving') {
      apply({ type: 'check', at: now(), verdict: 'pending' });
      timers.current = [setTimeout(() => P_.current.cube.sync(), ASK_MS), setTimeout(() => settle('unsolved'), VERDICT_MS)];
    } else void P_.current.scr.advance();
  };
  /** Encerra a conferência: anexa os movimentos que chegaram depois da parada e segue para o próximo scramble. */
  const settle = (verdict: 'ok' | 'unsolved') => {
    if (ref.current.review !== 'checking') return;
    timers.current.forEach(clearTimeout); timers.current = [];
    const m = T.current.machine.current; if (id.current && m.length) P_.current.app.patchSolve(id.current, { mv: encodeMoves(m.moves) });
    apply({ type: 'check', at: now(), verdict }); void P_.current.scr.advance();
  };
  const send = (e: CoreEvent) => {
    if (e.type === 'gan' && (e.phase === 'running' || e.ms != null)) settle('ok'); // nova tentativa antes do fim da conferência anterior
    const record = apply(e); if (record) save(record);
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  return {
    core, ref, training, scramble, frozen, lastId, running: core.phase === 'running',
    onCube: training.onCube, onGan: (e: { phase: GanPhase; ms?: number }) => send({ type: 'gan', at: now(), ...e }),
    press: (at: number) => send({ type: 'press', at }), release: (at: number) => send({ type: 'release', at }), abort: () => send({ type: 'abort', at: now() }),
    /** Sai da inspeção/preparação ou desiste de um solve medido pelo cubo. */
    cancel: () => { const { clock, phase } = ref.current; send({ type: 'cancel', at: now() }); if (clock === 'cube' && phase === 'running') T.current.rebase(); },
    accept: () => send({ type: 'accept', at: now() }),
    discard: () => { send({ type: 'discard', at: now() }); T.current.rebase(); void P_.current.scr.advance(); },
    typed: (ms: number) => { const { app, scr } = P_.current, x = app.addSolve(ms, 0, scr.scramble, { src: 'manual' }); if (x) { send({ type: 'clear', at: now() }); remember(x); void scr.advance(); } },
    /** Zera o mostrador (ex.: o último solve foi excluído). */
    clear: () => send({ type: 'clear', at: now() }),
  };
}
export type Attempt = ReturnType<typeof useAttempt>;
