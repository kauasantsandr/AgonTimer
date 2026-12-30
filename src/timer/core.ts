import type { Penalty } from '../types';
import type { GanPhase } from '../services/gan/timerState';
import type { FinalState } from '../cube/judge';
/**
 * Núcleo único da cronometragem. Puro: recebe eventos de qualquer fonte e devolve o próximo estado e, no máximo, um registro.
 *
 * idle (aguardando) → inspecting (opcional) → holding (preparação) → running → done → próxima tentativa
 * No método Smart Cube (`judge`), a parada leva a `review`: o tempo espera a conferência do estado final do cubo,
 * que define a penalidade. Evento que não se aplica ao estado atual devolve o MESMO objeto.
 */
export type Phase = 'idle' | 'inspecting' | 'holding' | 'running' | 'review' | 'done';
export type Clock = 'manual' | 'gan' | 'cube';
/** checking: conferindo o cubo. flagged: não deu para conferir; o usuário decide o resultado. */
export type Review = 'checking' | 'flagged';
export type Verdict = Exclude<FinalState, 'invalid'>;
/** Por que a pessoa precisa decidir: cubo desconectado, sincronização perdida, estado impossível, ou tempo aproximado (o cubo perdeu o horário de uma das pontas). */
export type Flag = 'disconnected' | 'sync' | 'invalid' | 'time';
export interface Core {
  phase: Phase; clock: Clock | null; review: Review | null; armed: boolean;
  inspAt: number | null; holdAt: number; t0: number; endAt: number;
  ms: number | null; pen: Penalty;
  /** Scramble, sessão e método capturados no início: mudanças durante o solve não o afetam. */
  scr: string; sid: string; judge: boolean;
  verdict: Verdict | null; flag: Flag | null;
  /** Tempo do Cubo medido pela chegada dos giros no navegador, porque o cubo não mandou o horário do 1º ou do último: precisa de confirmação. */
  approx: boolean;
  /** Multi-Phase: quantas fases a tentativa tem (capturado no início) e as marcas já feitas, em ms desde o início. */
  phases: number; splits: number[];
  /** blocked: tentou iniciar com o início impedido (ver Config.blocked). */
  note: 'gan-lost' | 'cube-lost' | 'blocked' | null;
}
export interface Config {
  insp: boolean; inspMs: number; hold: number;
  /** quem mede: teclado/toque, GAN Smart Timer ou o próprio cubo (1º giro após o scramble até resolver). As outras fontes são ignoradas. */
  source: 'keys' | 'gan' | 'cube';
  /** método Smart Cube: a penalidade vem do estado final do cubo */ judge: boolean;
  /** início impedido (no Smart Cube: cubo desconectado ou scramble não conferido) */ blocked: boolean;
  scr: string; sid: string; /** fases da tentativa (padrão: 1, sem marcas) */ phases?: number;
}
export interface Result { ms: number; pen: Penalty; clock: Clock; scr: string; sid: string; /** marcas das fases, acumuladas; só existe se houve alguma */ splits?: number[] }
export type CoreEvent =
  | { type: 'press' | 'release' | 'abort' | 'cancel' | 'discard' | 'clear'; at: number }
  | { type: 'gan'; at: number; phase: GanPhase; /** tempo do dispositivo, presente uma única vez por solve */ ms?: number }
  | { type: 'judged'; at: number; verdict: Verdict }
  | { type: 'flag'; at: number; flag: Flag }
  | { type: 'resolve'; at: number; pen: Penalty }
  /** Fonte Cubo: o solve começou (1º giro) ou terminou; `ms` pelo relógio do cubo, null se o horário se perdeu. */
  | { type: 'cube'; at: number; run: boolean; ms?: number | null };
export const INITIAL: Core = { phase: 'idle', clock: null, review: null, armed: false, inspAt: null, holdAt: 0, t0: 0, endAt: -Infinity, ms: null, pen: 0, scr: '', sid: '', judge: false, verdict: null, flag: null, note: null, approx: false, phases: 1, splits: [] };
/** Após parar, ignora novos toques por um instante: bater com a mão toda no teclado não inicia outra tentativa. */
export const STOP_GUARD = 500;
/** Com fases, um toque logo após o anterior é a mesma batida: não marca outra fase nem para o tempo. */
export const SPLIT_GUARD = 150;
/** WCA: acima do limite é +2; mais de 2 s acima é DNF. */
export const inspectionPenalty = (elapsed: number, limit: number): Penalty => (elapsed > limit + 2000 ? 'DNF' : elapsed > limit ? 2 : 0);
/** Estado final → penalidade. A uma rotação de face (90° ou 180°) não há +2, decisão do usuário (2026-12-30): costuma ser um giro do AUF que o cubo não registrou. */
export const VERDICT_PENALTY: Record<Verdict, Penalty> = { solved: 0, one: 0, far: 'DNF' };
/** Duas penalidades na mesma tentativa: vale a mais grave. */
const worst = (a: Penalty, b: Penalty): Penalty => (a === 'DNF' || b === 'DNF' ? 'DNF' : a === 2 || b === 2 ? 2 : 0);

type Step = { s: Core; record?: Result };
export function step(s: Core, e: CoreEvent, c: Config): Step {
  const same: Step = { s }, to = (p: Partial<Core>): Step => ({ s: { ...s, ...p } });
  const fresh = { review: null, armed: false, note: null, verdict: null, flag: null, approx: false } as const;
  const record = (x: Core): Step => ({ s: x, record: { ms: x.ms!, pen: x.pen, clock: x.clock!, scr: x.scr, sid: x.sid, ...(x.splits.length ? { splits: x.splits } : {}) } });
  const begin = (clock: Clock) => to({ ...fresh, phase: 'running', clock, t0: e.at, ms: null, pen: s.inspAt == null ? 0 : inspectionPenalty(e.at - s.inspAt, c.inspMs), inspAt: null, scr: c.scr, sid: c.sid, judge: c.judge, phases: clock === 'cube' ? 1 : c.phases ?? 1, splits: [] });
  const finish = (clock: Clock, raw: number): Step => {
    const run = s.phase === 'running' ? { pen: s.pen, scr: s.scr, sid: s.sid, judge: s.judge, splits: s.splits.filter((x) => x < raw) } : { pen: 0 as Penalty, scr: c.scr, sid: c.sid, judge: c.judge, splits: [] };
    const x: Core = { ...s, ...fresh, ...run, phase: 'done', clock, ms: Math.floor(raw), inspAt: null, endAt: e.at };
    return run.judge ? { s: { ...x, phase: 'review', review: 'checking' } } : record(x);
  };
  const stop = (p: Partial<Core> = {}) => to({ ...fresh, phase: 'idle', clock: null, inspAt: null, ms: null, splits: [], ...p });
  /** Desiste da preparação: volta à inspeção em andamento ou ao último resultado. */
  const rest = (p: Partial<Core> = {}) => to({ ...(s.inspAt != null ? { phase: 'inspecting', clock: null } : { phase: s.ms != null ? 'done' : 'idle' }), armed: false, ...p });
  const free = s.phase === 'idle' || s.phase === 'done';
  const refuse = () => (free ? to({ note: 'blocked' }) : same);
  const manualHold = s.phase === 'holding' && s.clock === 'manual';
  switch (e.type) {
    case 'press':
      if (s.phase === 'running') {
        // Com fases, cada toque marca uma, e o último para o tempo. Nos timers externos o toque só marca: quem para é o aparelho.
        const ms = Math.floor(e.at - s.t0);
        if (s.phases > 1 && ms - (s.splits.at(-1) ?? 0) < SPLIT_GUARD) return same;
        if (s.splits.length < s.phases - 1) return to({ splits: [...s.splits, ms] });
        return s.clock === 'manual' ? finish('manual', e.at - s.t0) : same;
      }
      if ((!free && s.phase !== 'inspecting') || e.at - s.endAt < STOP_GUARD) return same;
      if (c.source === 'cube') return same;
      if (c.source === 'gan') return c.insp && s.phase !== 'inspecting' ? to({ ...fresh, phase: 'inspecting', clock: null, inspAt: e.at }) : same;
      return c.blocked ? refuse() : to({ ...fresh, phase: 'holding', clock: 'manual', holdAt: e.at });
    case 'release':
      if (!manualHold) return same;
      if (s.inspAt == null && c.insp) return to({ phase: 'inspecting', clock: null, inspAt: e.at });
      if (e.at - s.holdAt < c.hold) return rest();
      return c.blocked ? rest({ note: 'blocked' }) : begin('manual');
    case 'abort': return manualHold ? rest() : same;
    case 'cancel': return s.phase === 'inspecting' || manualHold || (s.phase === 'running' && s.clock === 'cube') ? stop() : same;
    case 'cube':
      if (c.source !== 'cube') return same;
      if (e.run) return free && !c.blocked ? begin('cube') : same;
      if (s.phase !== 'running' || s.clock !== 'cube') return same;
      if (e.ms != null) return finish('cube', e.ms);
      { // sem horário do cubo nas pontas: o tempo vem do navegador (do 1º giro até o giro que resolveu) e a pessoa confirma
        const f = finish('cube', e.at - s.t0); if (!(e.at > s.t0)) return stop({ note: 'cube-lost' });
        return { s: f.record ? { ...f.s, phase: 'review', review: 'flagged', flag: 'time', approx: true } : { ...f.s, approx: true } };
      }
    case 'clear': return free ? stop() : same;
    case 'judged': if (s.review === 'checking' && s.approx) return to({ review: 'flagged', flag: 'time', verdict: e.verdict, pen: worst(s.pen, VERDICT_PENALTY[e.verdict]) });
      return s.review === 'checking' ? record({ ...s, phase: 'done', review: null, verdict: e.verdict, pen: worst(s.pen, VERDICT_PENALTY[e.verdict]) }) : same;
    case 'flag': return s.review === 'checking' ? to({ review: 'flagged', flag: e.flag }) : same;
    case 'resolve': return s.review === 'flagged' ? record({ ...s, phase: 'done', review: null, pen: e.pen }) : same;
    case 'discard': return s.review === 'flagged' ? stop() : same;
    case 'gan': {
      const mine = s.clock === 'gan', holding = s.phase === 'holding', running = s.phase === 'running';
      if (!mine && c.source !== 'gan') return same; // a fonte do tempo é o teclado: o GAN Timer só é exibido
      if (e.ms != null) {
        if (running && mine) return finish('gan', e.ms);
        // O pacote de início se perdeu: o tempo ainda vale, se a tentativa podia ter começado.
        return (free || holding) && !c.blocked ? finish('gan', e.ms) : same;
      }
      if (e.phase === 'running') return running && mine ? same : c.blocked ? refuse() : begin('gan');
      if (e.phase === 'hands_on' || e.phase === 'get_set') {
        const armed = e.phase === 'get_set';
        if (holding && mine) return s.armed === armed ? same : to({ armed });
        if (!free && !holding && s.phase !== 'inspecting') return same;
        return c.blocked ? refuse() : to({ ...fresh, phase: 'holding', clock: 'gan', armed });
      }
      if (!mine) return same;
      if (holding) return rest(); // mãos retiradas cedo, ou desconexão
      return running ? stop({ note: e.phase === 'disconnected' ? 'gan-lost' : null }) : same; // parou sem enviar o tempo: useSmartTimer avisa
    }
  }
}
