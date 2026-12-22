import { describe, it, expect } from 'vitest';
import { INITIAL, STOP_GUARD, inspectionPenalty, step, type Config, type Core, type CoreEvent, type Result } from '../src/timer/core';
const C: Config = { insp: false, inspMs: 15000, hold: 300, source: 'keys', judge: false, blocked: false, scr: 'R U', sid: 's1' };
const G: Partial<Config> = { source: 'gan' }, CUBE: Partial<Config> = { judge: true }, CUBE_G: Partial<Config> = { judge: true, source: 'gan' };
const run = (es: CoreEvent[], c: Partial<Config> = {}, s: Core = INITIAL) => { const rec: Result[] = []; for (const e of es) { const r = step(s, e, { ...C, ...c }); s = r.s; if (r.record) rec.push(r.record); } return { s, rec }; };
const press = (at: number): CoreEvent => ({ type: 'press', at }), release = (at: number): CoreEvent => ({ type: 'release', at });
const ev = (type: any, at = 1): CoreEvent => ({ type, at });
const gan = (phase: any, at = 0, ms?: number): CoreEvent => ({ type: 'gan', phase, at, ...(ms != null ? { ms } : {}) });
const judged = (verdict: any): CoreEvent => ({ type: 'judged', at: 1, verdict }), flag = (f: any): CoreEvent => ({ type: 'flag', at: 1, flag: f }), resolve = (pen: any): CoreEvent => ({ type: 'resolve', at: 1, pen });
const solve = [press(0), release(400), press(5400)]; // 5 s pelo teclado

describe('cronômetro (teclado)', () => {
  it('segurar, soltar e parar grava uma vez, em ms inteiros', () => { const { s, rec } = run([press(1000), release(1400), press(13745.9), release(13800)]); expect(rec).toEqual([{ ms: 12345, pen: 0, clock: 'manual', scr: 'R U', sid: 's1' }]); expect(s.phase).toBe('done'); });
  it('soltar cedo não inicia; tecla repetida não reinicia', () => { expect(run([press(1000), release(1100)]).s.phase).toBe('idle'); const a = run([press(1000)]).s; expect(step(a, press(1200), C).s).toBe(a); });
  it('bater várias teclas ao parar não inicia outra tentativa', () => {
    const { s, rec } = run([press(1000), release(1400), press(5000), release(5010), press(5020), release(5400)]); expect(rec.length).toBe(1); expect(s.phase).toBe('done');
    expect(run([press(5000 + STOP_GUARD)], {}, s).s.phase).toBe('holding');
  });
  it('gesto interrompido mantém o último tempo', () => expect(run([...solve, press(9000), ev('abort', 9900)]).s).toMatchObject({ phase: 'done', ms: 5000 }));
  it('scramble e sessão são os do início', () => { const a = run([press(0), release(400)]).s; expect(run([press(5000)], { scr: 'F', sid: 's2' }, a).rec[0]).toMatchObject({ scr: 'R U', sid: 's1' }); });
  it('com a fonte no GAN Timer, o teclado não inicia', () => expect(run([press(0), release(900)], G).s.phase).toBe('idle'));
});
describe('inspeção (opcional)', () => {
  it('limites da WCA, com duração configurável', () => { expect([15000, 15001, 17000, 17001].map((x) => inspectionPenalty(x, 15000))).toEqual([0, 2, 2, 'DNF']); expect(inspectionPenalty(9000, 8000)).toBe(2); });
  it('penalidade conta até o início; Esc cancela', () => {
    for (const [t, pen] of [[10000, 0], [16000, 2], [20000, 'DNF']] as const) expect(run([press(0), release(50), press(t - 400), release(t + 50), press(t + 5050)], { insp: true }).rec).toEqual([expect.objectContaining({ ms: 5000, pen })]);
    expect(run([press(0), release(50), ev('cancel')], { insp: true })).toMatchObject({ s: { phase: 'idle', inspAt: null }, rec: [] });
  });
  it('com o Smart Timer: espaço abre a inspeção, o aparelho inicia e o atraso vale +2; mãos retiradas cedo voltam à inspeção', () => {
    const c = { ...C, insp: true, source: 'gan' as const }, g = (at: number, phase: 'hands_on' | 'hands_off' | 'get_set' | 'running' | 'stopped', ms?: number): CoreEvent => ({ type: 'gan', at, phase, ms });
    const go = (es: CoreEvent[]) => { let s: Core = INITIAL; const rec: Result[] = [], phases: string[] = []; for (const e of es) { const r = step(s, e, c); s = r.s; phases.push(s.phase); if (r.record) rec.push(r.record); } return { rec, phases }; };
    const r = go([{ type: 'press', at: 0 }, g(5000, 'hands_on'), g(5100, 'hands_off'), g(15000, 'hands_on'), g(15600, 'get_set'), g(16000, 'running'), g(25000, 'stopped', 9000)]);
    expect(r.phases).toEqual(['inspecting', 'holding', 'inspecting', 'holding', 'holding', 'running', 'done']); expect(r.rec).toMatchObject([{ ms: 9000, pen: 2, clock: 'gan' }]);
  });
  it('desligada, espaço nunca abre inspeção', () => expect(run([press(0), release(400)]).s.phase).toBe('running'));
});
describe('GAN Smart Timer', () => {
  it('ciclo completo grava só o tempo do dispositivo', () => expect(run([gan('hands_on'), gan('get_set'), gan('running', 100), gan('stopped', 9000, 8765), gan('stopped'), gan('idle')], G)).toMatchObject({ s: { phase: 'done', ms: 8765 }, rec: [{ ms: 8765, clock: 'gan' }] }));
  it('teclado não para a tentativa do GAN Timer', () => { const a = run([gan('running', 100)], G).s; expect(step(a, press(500), { ...C, ...G }).s).toBe(a); });
  it('mãos retiradas cedo; início perdido ainda vale', () => { expect(run([gan('hands_on'), gan('hands_off')], G).s.phase).toBe('idle'); expect(run([gan('hands_on'), gan('stopped', 9, 7000)], G).rec.length).toBe(1); });
  it('tempo final perdido ou desconexão: nada é gravado', () => { expect(run([gan('running'), gan('idle')], G)).toMatchObject({ s: { phase: 'idle' }, rec: [] }); expect(run([gan('running'), gan('disconnected')], G)).toMatchObject({ s: { phase: 'idle', note: 'gan-lost' }, rec: [] }); });
  it('com a fonte no teclado, o GAN Timer é ignorado', () => {
    expect(run([gan('hands_on'), gan('running', 1), gan('stopped', 9, 7000)])).toMatchObject({ s: INITIAL, rec: [] });
    const a = run([press(0), release(400)]).s; expect(run([gan('running', 500), gan('stopped', 900, 300), press(3400)], {}, a).rec).toEqual([expect.objectContaining({ ms: 3000, clock: 'manual' })]);
  });
  it('trocar a fonte durante a tentativa não a perde', () => { const a = run([gan('running', 100)], G).s; expect(run([gan('stopped', 9, 7000)], {}, a).rec.length).toBe(1); expect(run([gan('disconnected')], {}, a).s.note).toBe('gan-lost'); });
});
describe('Smart Cube: início só com o scramble conferido', () => {
  const B = { ...CUBE, blocked: true };
  it('teclado: apertar, ou soltar depois de segurar, não inicia e avisa', () => {
    expect(run([press(0), release(400)], B)).toMatchObject({ s: { phase: 'idle', note: 'blocked' }, rec: [] });
    const h = run([press(0)], CUBE).s; expect(run([release(400)], B, h).s).toMatchObject({ phase: 'idle', note: 'blocked' });
  });
  it('GAN Timer: mãos, início e tempo são recusados', () => expect(run([gan('hands_on'), gan('get_set'), gan('running', 1), gan('stopped', 9, 7000)], { ...CUBE_G, blocked: true })).toMatchObject({ s: { phase: 'idle', note: 'blocked' }, rec: [] }));
  it('liberado, um início normal limpa o aviso', () => { const a = run([press(0)], { ...CUBE, blocked: true }).s; expect(run([press(600), release(1000)], CUBE, a).s).toMatchObject({ phase: 'running', note: null, judge: true }); });
  it('a tentativa em andamento não depende mais do bloqueio', () => { const a = run([press(0), release(400)], CUBE).s; expect(run([press(5400)], { ...CUBE, blocked: true }, a).s.review).toBe('checking'); });
});
describe('Smart Cube: penalidade pelo estado final', () => {
  const gstop = [gan('hands_on'), gan('get_set'), gan('running', 0), gan('stopped', 5000, 5000)];
  for (const [opts, stop] of [[CUBE, solve], [CUBE_G, gstop]] as const) {
    const label = opts.source === 'gan' ? 'Smart Timer' : 'Cronômetro';
    it(`${label}: nada é gravado antes da conferência`, () => expect(run(stop, opts)).toMatchObject({ s: { phase: 'review', review: 'checking', ms: 5000 }, rec: [] }));
    it(`${label}: resolvido, uma rotação e mais longe`, () => {
      for (const [v, pen] of [['solved', 0], ['one', 2], ['far', 'DNF']] as const) { const r = run([...stop, judged(v)], opts); expect(r.rec).toEqual([expect.objectContaining({ ms: 5000, pen, clock: opts.source === 'gan' ? 'gan' : 'manual' })]); expect(r.s).toMatchObject({ phase: 'done', verdict: v }); }
    });
    it(`${label}: sem conferência possível, a tentativa espera a decisão`, () => {
      const f = run([...stop, flag('sync')], opts); expect(f).toMatchObject({ s: { phase: 'review', review: 'flagged', flag: 'sync' }, rec: [] });
      expect(step(f.s, judged('solved'), { ...C, ...opts }).s).toBe(f.s); expect(step(f.s, press(99999), { ...C, ...opts }).s).toBe(f.s);
      expect(run([resolve('DNF'), resolve(0)], opts, f.s).rec).toEqual([expect.objectContaining({ ms: 5000, pen: 'DNF' })]);
      expect(run([ev('discard')], opts, f.s)).toMatchObject({ s: { phase: 'idle' }, rec: [] });
    });
  }
  it('veredito fora de hora é ignorado; só um registro por conferência', () => { expect(step(INITIAL, judged('solved'), C).s).toBe(INITIAL); expect(run([...solve, judged('one'), judged('solved'), flag('sync')], CUBE).rec).toEqual([expect.objectContaining({ pen: 2 })]); });
  it('fora do Smart Cube grava na hora, sem conferência', () => expect(run(solve).rec.length).toBe(1));
  it('o método vale do início ao fim da tentativa', () => { const a = run([press(0), release(400)], CUBE).s; expect(run([press(5400)], {}, a).s.review).toBe('checking'); });
});
it('eventos aleatórios: no máximo um registro por início, sempre válido', () => {
  let seed = 7; const rnd = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  let s = INITIAL, t = 0, starts = 0, recs = 0;
  for (let i = 0; i < 30000; i++) {
    t += rnd(900);
    const es: CoreEvent[] = [press(t), release(t), ev('abort', t), ev('cancel', t), ev('discard', t), gan((['hands_on', 'get_set', 'running', 'stopped', 'idle', 'disconnected'] as const)[rnd(6)], t, rnd(4) ? undefined : 4000), judged((['solved', 'one', 'far'] as const)[rnd(3)]), flag('sync'), resolve(2)];
    const r = step(s, es[rnd(es.length)], { ...C, judge: !!rnd(2), source: rnd(2) ? 'gan' : 'keys', blocked: !rnd(4) }); if (r.s.phase === 'running' && s.phase !== 'running') starts++;
    if (r.record) { recs++; if (r.record.ms < 0) throw new Error('tempo negativo'); }
    s = r.s; if ((s.review !== null) !== (s.phase === 'review')) throw new Error('estado inconsistente: ' + JSON.stringify(s));
  }
  expect(starts).toBeGreaterThan(100); expect(recs).toBeGreaterThan(20);
});

describe('Smart Cube com o próprio cubo como fonte do tempo', () => {
  const SRC: Partial<Config> = { judge: true, source: 'cube' }, cube = (run: boolean, at: number, ms?: number | null): CoreEvent => ({ type: 'cube', at, run, ms });
  it('1º giro inicia, cubo resolvido para com o tempo do cubo e a conferência grava', () => {
    const { s, rec } = run([cube(true, 100), press(500), cube(false, 9000, 8765.4), judged('solved')], SRC);
    expect(rec).toEqual([{ ms: 8765, pen: 0, clock: 'cube', scr: 'R U', sid: 's1' }]); expect(s.phase).toBe('done');
  });
  it('teclado e GAN Timer não medem; bloqueado não inicia; Esc cancela; sem horário não grava', () => {
    expect(run([press(0), release(400)], SRC).s.phase).toBe('idle');
    expect(run([gan('running', 0)], SRC).s.phase).toBe('idle');
    expect(run([cube(true, 0)], { ...SRC, blocked: true }).s.phase).toBe('idle');
    expect(run([cube(true, 0), ev('cancel')], SRC).s.phase).toBe('idle');
    // sem horário do cubo nas pontas: tempo pela chegada dos giros, conferido e sempre confirmado pela pessoa
    const lost = run([cube(true, 1000), cube(false, 6000, null)], SRC); expect(lost.rec).toEqual([]); expect(lost.s).toMatchObject({ review: 'checking', approx: true, ms: 5000 });
    const ask = run([judged('one')], SRC, lost.s); expect(ask.rec).toEqual([]); expect(ask.s).toMatchObject({ review: 'flagged', flag: 'time', pen: 2 });
    expect(run([resolve(0)], SRC, ask.s).rec).toEqual([expect.objectContaining({ ms: 5000, pen: 0, clock: 'cube' })]);
    expect(run([flag('sync')], SRC, lost.s).s).toMatchObject({ review: 'flagged', flag: 'sync' });
    expect(run([cube(true, 1000), cube(false, 1000, null)], SRC).s.note).toBe('cube-lost'); // sem duração possível, nada é gravado
    expect(run([cube(true, 0)], { judge: true }).s.phase).toBe('idle'); // fonte Cronômetro: o cubo não mede
  });
});
import { sourceOf } from '../src/timer/mode';
import { cubeClockAllowed, usesSmartCube } from '../src/services/scrambles';
describe('Blind com Smart Cube', () => {
  it('aceita o cubo, mas a memorização conta: o cubo não mede o tempo', () => {
    expect(usesSmartCube('333bf')).toBe(true); expect(cubeClockAllowed('333bf')).toBe(false);
    expect(sourceOf({ clock: 'cube', event: '333bf' })).toBe('keys'); expect(sourceOf({ clock: 'gan', event: '333bf' })).toBe('gan');
    expect(sourceOf({ clock: 'cube', event: '333' })).toBe('cube');
    expect(sourceOf({ event: '333' })).toBe('cube'); expect(sourceOf({ event: '333bf' })).toBe('keys'); // sem escolha, o cubo mede onde pode
  });
});
