import { useEffect, useRef, useState } from 'react';
import type { useApp } from '../store/AppStore';
import type { GanPhase } from '../services/gan/timerState';
import type { Penalty, Source } from '../types';
import { kindOf } from '../lib/result';
import { cleanPhases } from '../lib/phases';
import type { CubeUpdate, SyncState } from './useSmartCube';
import type { useScramble } from './useScramble';
import type { useLegs } from './useLegs';
import { useTraining } from './useTraining';
import { encodeMoves } from '../lib/moves';
import { finalState } from '../cube/judge';
import { gyro } from '../cube/gyro';
import { encodeTrack, trackOf } from '../cube/gyroTrack';
import { startState } from '../cube/cfop';
import { inspects, methodOf, sourceOf } from '../timer/mode';
import { INITIAL, step, type Core, type CoreEvent, type Flag, type Result } from '../timer/core';
const SRC: Record<Result['clock'], Source> = { manual: 'timer', gan: 'gan-timer', cube: 'smart-cube' };
/** Prazo para o cubo responder ao pedido de estado após a parada. */
const VERDICT_MS = 1500;
export type Scr = ReturnType<typeof useLegs<ReturnType<typeof useScramble> & { /** scramble definido pela sala: não pode ser trocado */ locked: boolean }>>;
/** Por que não dá para iniciar agora. `relay`: ainda há cubo do relay para embaralhar. */
export type Block = 'cube' | 'timer' | 'scramble' | 'relay' | null;
interface P {
  app: ReturnType<typeof useApp>; scr: Scr; trainable: boolean;
  cube: { connected: boolean; facelets: string; sync: SyncState; /** pede o estado atual ao cubo */ request(): void };
  /** GAN Timer conectado e com leitura ativa */ ganReady: boolean; /** timer com cabo com o sinal chegando */ cableReady: boolean;
}
/**
 * Controlador da tentativa: liga teclado/toque, GAN Timer e Smart Cube ao núcleo e grava.
 * Vive no Shell, então a tentativa sobrevive à troca de página.
 * No Smart Cube, a parada pede o estado ao cubo; a resposta (ou a falta dela) define a penalidade. Ver docs/timer.md.
 */
export function useAttempt(p: P) {
  const ref = useRef<Core>(INITIAL); const [core, setCore] = useState<Core>(INITIAL); const P_ = useRef(p); P_.current = p;
  const [lastId, setLastId] = useState<string | null>(null); const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const s = p.app.session, method = methodOf(s, p.app.set, p.trainable), cubeMode = method === 'cube';
  // Fora do Smart Cube, só mede quem o método escolhe: Cronômetro ignora o Smart Timer, e Smart Timer ignora o teclado.
  const source = cubeMode ? sourceOf(s, p.app.set) : method === 'gan' || method === 'p2' ? method : 'keys';
  /** Aparelho externo que mede. Para o núcleo, o timer com cabo e o Smart Timer são a mesma fonte: só muda quem manda os eventos. */
  const device: 'gan' | 'p2' | null = source === 'gan' || source === 'p2' ? source : null;
  const frozen = core.phase === 'running' || core.review != null;
  const scramble = frozen ? core.scr : p.scr.scramble;
  const training = useTraining({ scramble, turn: p.scr.turn, trainable: p.trainable, cubeConnected: p.cube.connected, facelets: p.cube.facelets, gated: cubeMode && source !== 'cube' });
  const T = useRef(training); T.current = training;
  const M = useRef({ cubeMode, source, device }); M.current = { cubeMode, source, device };
  const deviceReady = () => (M.current.device === 'p2' ? P_.current.cableReady : P_.current.ganReady);
  /** Calculado no instante do evento, com o estado mais recente do cubo. */
  const block = (): Block => {
    if (!M.current.cubeMode) return M.current.device && !deviceReady() ? 'timer' : P_.current.scr.waiting ? 'relay' : null;
    const q = P_.current, m = T.current.machine.current, c = ref.current;
    if (!q.cube.connected) return 'cube';
    if (M.current.device && !deviceReady()) return 'timer';
    // Com o GAN Timer pronto, o solve já pode ter começado (giro antes de o pacote de início chegar).
    const armedGan = c.phase === 'holding' && c.clock === 'gan' && c.armed && m.phase === 'solving';
    // Fonte Cubo: o 1º giro do solve já colocou o acompanhamento em `solving` antes de o tempo começar.
    return m.phase === 'ready' || armedGan || (M.current.source === 'cube' && m.phase === 'solving') ? null : 'scramble';
  };
  const apply = (e: CoreEvent) => {
    const { app, scr } = P_.current, st = app.eff, before = ref.current;
    // FMC e Multi-Blind: o resultado é digitado, nada é cronometrado.
    const r = step(before, e, { insp: inspects(st, app.session.event, M.current.source), inspMs: (st.inspS ?? 15) * 1000, hold: st.hold, source: M.current.source === 'p2' ? 'gan' : M.current.source, judge: M.current.cubeMode, blocked: block() != null || kindOf(app.session.event) !== 'time', scr: scr.scramble, sid: app.session.id, phases: cleanPhases(st.phases) });
    if (r.s === before) return undefined;
    ref.current = r.s; setCore(r.s); follow(before, r.s); return r.record;
  };
  /** Mantém o acompanhamento do cubo em sintonia com o timer. */
  const follow = (a: Core, b: Core) => {
    if (!M.current.cubeMode && !a.judge) return;
    const t = T.current, armed = (c: Core) => c.phase === 'holding' && c.clock === 'gan' && c.armed;
    if ((b.phase === 'running' && a.phase !== 'running') || (armed(b) && !armed(a))) t.start();
    else if (armed(a) && b.phase !== 'running' && !armed(b)) t.unstart();
    else if (a.phase === 'running' && b.phase === 'idle') t.rebase(); // tentativa perdida (GAN Timer desconectou)
    if (b.review === 'checking' && a.review !== 'checking') check();
  };
  const save = (r: Result) => {
    const m = T.current.machine.current, timed = ref.current.judge && m.length ? m.moves : null, moves = timed ? encodeMoves(timed) : undefined;
    const gy = timed ? encodeTrack(trackOf(gyro.samples(), m.ties, timed.at(-1)!.t)) : undefined; // só com giroscópio
    const f0 = timed && final.current ? startState(final.current, timed) : undefined; final.current = null;
    const added = P_.current.app.addSolve(r.ms, r.pen, r.scr, { src: r.clock === 'gan' && M.current.device === 'p2' ? 'cable-timer' : SRC[r.clock], sid: r.sid, mv: moves, f0, gy, ph: r.splits, repeat: !!P_.current.scr.fixed && P_.current.scr.fixed === r.scr });
    if (added) setLastId(added);
    void P_.current.scr.advance();
  };
  const send = (e: CoreEvent) => { const record = apply(e); if (record) save(record); };
  // Conferência do estado final.
  const check = () => {
    clearTimeout(timer.current);
    if (!P_.current.cube.connected) return void queueMicrotask(() => flag('disconnected'));
    P_.current.cube.request();
    timer.current = setTimeout(() => { // sem resposta: só confia no estado se a sincronização estiver em dia
      const q = P_.current.cube; if (!q.connected) return flag('disconnected');
      if (q.sync === 'syncing' || q.sync === 'missed') return flag('sync');
      decide(q.facelets);
    }, VERDICT_MS);
  };
  /** Estado final conferido: dele sai o estado inicial gravado para a reconstrução. */
  const final = useRef<string | null>(null);
  const decide = (f: string) => { clearTimeout(timer.current); final.current = f; const v = finalState(f); if (v === 'invalid') flag('invalid'); else send({ type: 'judged', at: performance.now(), verdict: v }); };
  const flag = (x: Flag) => { clearTimeout(timer.current); send({ type: 'flag', at: performance.now(), flag: x }); };
  useEffect(() => () => clearTimeout(timer.current), []);
  const at = () => performance.now();
  return {
    core, ref, training, scramble, frozen, lastId, method, source, device, running: core.phase === 'running',
    /** O que impede o início agora (null: pode iniciar). */ block: block(),
    onCube: (e: CubeUpdate) => {
      const mc = T.current.machine.current, was = mc.phase;
      T.current.onCube(e);
      if (M.current.source === 'cube' && M.current.cubeMode) {
        if (was !== 'solving' && mc.phase === 'solving') send({ type: 'cube', at: at(), run: true });
        else if (was === 'solving' && mc.phase === 'solved') send({ type: 'cube', at: at(), run: false, ms: mc.result?.ms ?? null });
      }
      if (ref.current.review !== 'checking') return;
      if (e.type === 'disconnect') flag('disconnected'); else if (e.type === 'facelets' && e.facelets) decide(e.facelets);
    },
    /** Evento de um timer externo; o que não é o escolhido é ignorado. `at`: quando a solve começou, se o aparelho informar. */
    onDevice: (from: 'gan' | 'p2', e: { phase: GanPhase; ms?: number; at?: number }) => { if (from === M.current.device) send({ type: 'gan', at: at(), ...e }); },
    press: (t: number) => send({ type: 'press', at: t }), release: (t: number) => send({ type: 'release', at: t }), abort: () => send({ type: 'abort', at: at() }),
    cancel: () => send({ type: 'cancel', at: at() }),
    /** Tentativa sinalizada: o usuário escolhe a penalidade, ou descarta. */
    resolve: (pen: Penalty) => send({ type: 'resolve', at: at(), pen }),
    discard: () => { send({ type: 'discard', at: at() }); T.current.rebase(); void P_.current.scr.advance(); },
    /** Resultado digitado: tempo; no FMC e no Multi-Blind, com os movimentos ou os cubos resolvidos. */
    typed: (ms: number, r?: { pen?: Penalty; fm?: number; sol?: string; mb?: [number, number] }) => { const { app, scr } = P_.current, x = app.addSolve(ms, r?.pen ?? 0, scr.scramble, { src: 'manual', fm: r?.fm, sol: r?.sol, mb: r?.mb }); if (x) { send({ type: 'clear', at: at() }); setLastId(x); void scr.advance(); } },
  };
}
export type Attempt = ReturnType<typeof useAttempt>;
