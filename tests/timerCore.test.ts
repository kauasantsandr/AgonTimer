import { describe, it, expect } from 'vitest';
import { INITIAL, STOP_GUARD, inspectionPenalty, step, type Config, type Core, type CoreEvent, type Result } from '../src/timer/core';
const C: Config = { insp: false, inspMs: 15000, hold: 300, ganOwns: false, scr: 'R U', sid: 's1' }, G = { ganOwns: true };
const run = (es: CoreEvent[], c: Partial<Config> = {}, s: Core = INITIAL) => { const rec: Result[] = []; for (const e of es) { const r = step(s, e, { ...C, ...c }); s = r.s; if (r.record) rec.push(r.record); } return { s, rec }; };
const press = (at: number): CoreEvent => ({ type: 'press', at }), release = (at: number): CoreEvent => ({ type: 'release', at });
const ev = (type: any, at = 1): CoreEvent => ({ type, at });
const gan = (phase: any, at = 0, ms?: number): CoreEvent => ({ type: 'gan', phase, at, ...(ms != null ? { ms } : {}) });
describe('timer manual', () => {
  it('segurar, soltar e parar grava uma vez, em ms inteiros', () => { const { s, rec } = run([press(1000), release(1400), press(13745.9), release(13800)]); expect(rec).toEqual([{ ms: 12345, pen: 0, clock: 'manual', scr: 'R U', sid: 's1' }]); expect(s.phase).toBe('done'); });
  it('soltar cedo não inicia', () => expect(run([press(1000), release(1100)]).s.phase).toBe('idle'));
  it('tecla repetida não reinicia a preparação', () => { const a = run([press(1000)]).s; expect(step(a, press(1200), C).s).toBe(a); });
  it('bater várias teclas ao parar não inicia outra tentativa', () => {
    const { s, rec } = run([press(1000), release(1400), press(5000), release(5010), press(5020), release(5400)]); expect(rec.length).toBe(1); expect(s.phase).toBe('done');
    expect(run([press(5000 + STOP_GUARD)], {}, s).s.phase).toBe('holding');
  });
  it('gesto interrompido não inicia e mantém o último tempo', () => expect(run([press(1000), release(1400), press(5000), press(9000), ev('abort', 9900)]).s).toMatchObject({ phase: 'done', ms: 3600 }));
  it('scramble e sessão são os do início', () => { const a = run([press(0), release(400)]).s; expect(run([press(5000)], { scr: 'F', sid: 's2' }, a).rec[0]).toMatchObject({ scr: 'R U', sid: 's1' }); });
});
describe('inspeção', () => {
  it('limites da WCA, com duração configurável', () => { expect([15000, 15001, 17000, 17001].map((x) => inspectionPenalty(x, 15000))).toEqual([0, 2, 2, 'DNF']); expect(inspectionPenalty(9000, 8000)).toBe(2); });
  it('penalidade conta até o início e o tempo é preservado', () => { for (const [t, pen] of [[10000, 0], [16000, 2], [20000, 'DNF']] as const) expect(run([press(0), release(50), press(t - 400), release(t + 50), press(t + 5050)], { insp: true }).rec).toEqual([expect.objectContaining({ ms: 5000, pen })]); });
  it('soltar cedo volta à inspeção sem zerá-la; cancelar não grava', () => { const a = run([press(0), release(50), press(5000), release(5100)], { insp: true }).s; expect(a).toMatchObject({ phase: 'inspecting', inspAt: 50 }); expect(run([ev('cancel')], {}, a)).toMatchObject({ s: { phase: 'idle', inspAt: null }, rec: [] }); });
  it('vale para o GAN Timer e para o cubo', () => {
    expect(run([press(0), gan('hands_on', 15000), gan('get_set', 15500), gan('running', 16000), gan('stopped', 26000, 9999)], { ...G, insp: true }).rec).toEqual([expect.objectContaining({ ms: 9999, pen: 2, clock: 'gan' })]);
    expect(run([press(0), release(10), ev('cubeStart', 18000), { type: 'cubeSolved', at: 30000, ms: 11111, auto: true }], { insp: true }).rec).toEqual([expect.objectContaining({ ms: 11111, pen: 'DNF', clock: 'cube' })]);
  });
});
describe('GAN Smart Timer', () => {
  it('ciclo completo grava só o tempo do dispositivo', () => expect(run([gan('hands_on'), gan('get_set'), gan('running', 100), gan('stopped', 9000, 8765), gan('stopped'), gan('idle')], G)).toMatchObject({ s: { phase: 'done', ms: 8765 }, rec: [{ ms: 8765, clock: 'gan' }] }));
  it('teclado não inicia nem para; cubo não inicia', () => { const a = run([gan('running', 100)], G).s; expect(step(a, press(500), { ...C, ...G }).s).toBe(a); expect(run([press(0), release(900), ev('cubeStart')], G).s.phase).toBe('idle'); });
  it('mãos retiradas cedo', () => expect(run([gan('hands_on'), gan('hands_off')], G).s.phase).toBe('idle'));
  it('início perdido: o tempo ainda vale', () => expect(run([gan('hands_on'), gan('stopped', 9, 7000)], G).rec.length).toBe(1));
  it('tempo final perdido ou desconexão: nada é gravado', () => { expect(run([gan('running'), gan('idle')], G)).toMatchObject({ s: { phase: 'idle' }, rec: [] }); expect(run([gan('running'), gan('disconnected')], G)).toMatchObject({ s: { phase: 'idle', note: 'gan-lost' }, rec: [] }); });
  it('conectar com o manual rodando: o teclado ainda para', () => { const a = run([press(0), release(400)]).s; expect(run([gan('idle', 500), press(3400)], G, a).rec).toEqual([expect.objectContaining({ ms: 3000, clock: 'manual' })]); });
  it('assume a tentativa manual em andamento sem gravar duas vezes', () => { const a = run([press(0), release(400)]).s; expect(run([gan('running', 500), press(600), gan('stopped', 3000, 2500)], G, a).rec).toEqual([expect.objectContaining({ ms: 2500, clock: 'gan' })]); });
});
describe('Smart Cube', () => {
  const start = ev('cubeStart', 100), solved = (ms: number | null, auto: boolean): CoreEvent => ({ type: 'cubeSolved', at: 9000, ms, auto });
  it('automático grava com o relógio do cubo', () => expect(run([start, solved(8888.7, true)]).rec).toEqual([expect.objectContaining({ ms: 8888, clock: 'cube' })]));
  it('sem automático espera a decisão', () => {
    const a = run([start, solved(8000, false)]); expect(a).toMatchObject({ s: { phase: 'review', review: 'save' }, rec: [] }); expect(step(a.s, press(99999), C).s).toBe(a.s);
    expect(run([ev('accept'), ev('accept')], {}, a.s).rec.length).toBe(1); expect(run([ev('discard')], {}, a.s)).toMatchObject({ s: { phase: 'idle' }, rec: [] });
  });
  it('tempo desconhecido nunca é gravado', () => expect(run([start, solved(null, true), ev('accept')])).toMatchObject({ s: { phase: 'review', ms: null }, rec: [] }));
  it('não interfere numa tentativa manual, e o teclado não para a do cubo', () => { const a = run([press(0), release(400)]).s; expect(step(a, start, C).s).toBe(a); expect(step(a, solved(1, true), C).s).toBe(a); const b = run([start]).s; expect(step(b, press(900), C).s).toBe(b); });
  it('desconexão encerra sem gravar; solve sem início é ignorado', () => { expect(run([start, ev('cubeLost')])).toMatchObject({ s: { phase: 'idle', note: 'cube-lost' }, rec: [] }); expect(run([solved(5000, true)]).rec).toEqual([]); });
});
describe('conferência com o cubo após a parada', () => {
  const done = run([press(0), release(400), press(5000)]).s, check = (verdict: any): CoreEvent => ({ type: 'check', at: 1, verdict });
  it('ok conclui; não resolvido pede revisão, que a próxima tentativa encerra', () => {
    const w = run([check('pending')], {}, done).s; expect(w.review).toBe('checking'); expect(run([check('ok')], {}, w).s).toMatchObject({ phase: 'done', review: null });
    const u = run([check('unsolved')], {}, w).s; expect(u.review).toBe('unsolved'); expect(run([press(9000)], {}, u).s.phase).toBe('holding'); expect(run([ev('accept')], {}, u)).toMatchObject({ s: { phase: 'done' }, rec: [] });
  });
  it('veredito fora de hora é ignorado', () => { expect(step(done, check('unsolved'), C).s).toBe(done); expect(step(INITIAL, check('pending'), C).s).toBe(INITIAL); });
});
it('eventos aleatórios: no máximo um registro por início, sempre válido', () => {
  let seed = 7; const rnd = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  let s = INITIAL, t = 0, starts = 0, recs = 0;
  for (let i = 0; i < 20000; i++) {
    t += rnd(900);
    const es: CoreEvent[] = [press(t), release(t), ev('abort', t), ev('cancel', t), ev('cubeStart', t), { type: 'cubeSolved', at: t, ms: rnd(2) ? 5000 : null, auto: !!rnd(2) }, ev('cubeLost', t), ev('accept', t), ev('discard', t), { type: 'check', at: t, verdict: (['pending', 'ok', 'unsolved'] as const)[rnd(3)] }];
    const r = step(s, es[rnd(es.length)], { ...C, insp: !!rnd(2) }); if (r.s.phase === 'running' && s.phase !== 'running') starts++;
    if (r.record) { recs++; if (r.record.ms < 0) throw new Error('tempo negativo'); }
    s = r.s; if ((s.review !== null) !== (s.phase === 'review')) throw new Error('estado inconsistente: ' + JSON.stringify(s));
  }
  expect(starts).toBeGreaterThan(100); expect(recs).toBeGreaterThan(20); expect(recs).toBeLessThanOrEqual(starts);
});
