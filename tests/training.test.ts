import { describe, it, expect } from 'vitest';
import { CubeTracker } from '../src/cube/tracker';
import { ScrambleTracker, UNDO_MAX } from '../src/cube/scrambleTracker';
import { routeTo } from '../src/services/scrambles';
import { TrainingMachine } from '../src/cube/training';
import { applyAlg, applyMove, isSolved, SOLVED } from '../src/cube/facelets';
import { generateScramble } from '../src/services/scrambles';
import { isDuplicate } from '../src/lib/dedupe';
import { reduceTimer, INITIAL } from '../src/services/gan/timerState';
const Q = ["U", "U'", 'R', "R'", 'F', "F'", 'D', "D'", 'L', "L'", 'B', "B'"];
const quarter = (alg: string) => alg.split(' ').flatMap((t) => (t.endsWith('2') ? [t[0], t[0]] : [t]));
const invAlg = (alg: string) => alg.split(' ').reverse().map((t) => (t.endsWith("'") ? t[0] : t.endsWith('2') ? t : t + "'")).join(' ');
describe('CubeTracker', () => {
  it('movimentos individuais', () => { for (const m of Q) { const t = new CubeTracker(); t.facelets(SOLVED, 10); expect(t.move(m, 11).state).toBe(applyMove(SOLVED, m)); } });
  it('500 movimentos aleatórios com serial circular = estado esperado', () => {
    const t = new CubeTracker(); t.facelets(SOLVED, 250); let s = SOLVED, serial = 250;
    for (let i = 0; i < 500; i++) { const m = Q[Math.floor(Math.random() * 12)]; serial = (serial + 1) & 255; s = applyMove(s, m)!; t.move(m, serial); }
    expect(t.state).toBe(s); expect(t.stats.moves).toBe(500); expect(t.stats.missed + t.stats.duplicates + t.stats.stale).toBe(0);
  });
  it('ignora duplicado e fora de ordem', () => {
    const t = new CubeTracker(); t.facelets(SOLVED, 5); t.move('R', 6); expect(t.move('R', 6).kind).toBe('duplicate'); t.move('U', 7); expect(t.move('R', 6).kind).toBe('stale');
    expect(t.state).toBe(applyAlg(SOLVED, 'R U'));
  });
  it('detecta movimento perdido e exige sincronização; FACELETS corrige', () => {
    const t = new CubeTracker(); t.facelets(SOLVED, 5); t.move('R', 6); const r = t.move('U', 9);
    expect(r.missed).toBe(2); expect(t.synced).toBe(false);
    const real = applyAlg(SOLVED, "R F D U")!; t.facelets(real, 9); expect(t.synced).toBe(true); expect(t.state).toBe(real);
  });
  it('divergência no mesmo serial é corrigida e contada', () => {
    const t = new CubeTracker(); t.facelets(SOLVED, 1); t.move('R', 2); const r = t.facelets(applyMove(SOLVED, 'L')!, 2);
    expect(r.diverged).toBe(true); expect(t.state).toBe(applyMove(SOLVED, 'L')); expect(t.stats.divergences).toBe(1);
  });
  it('FACELETS antigo é ignorado; reset exige novo FACELETS (reconexão)', () => {
    const t = new CubeTracker(); t.facelets(SOLVED, 10); t.move('R', 11); expect(t.facelets(SOLVED, 9).kind).toBe('stale');
    t.reset(); expect(t.synced).toBe(false); const f = applyAlg(SOLVED, "U R'")!; t.facelets(f, 40); expect(t.state).toBe(f); expect(t.synced).toBe(true); expect(t.move('F', 41).kind).toBe('move');
  });
});
describe('ScrambleTracker (scramble real do cubing.js)', () => {
  it('executa scramble completo com R2 como R R / R\' R\' e valida estado final', async () => {
    const scr = await generateScramble('333'); const t = new ScrambleTracker(scr); let s = SOLVED, flip = false;
    for (const tok of scr.split(' ')) {
      const ms = tok.endsWith('2') ? (flip = !flip, flip ? [tok[0], tok[0]] : [tok[0] + "'", tok[0] + "'"]) : [tok];
      for (const m of ms) { s = applyMove(s, m)!; t.onState(s, m); }
    }
    expect(t.done).toBe(true); expect(t.status).toBe('done'); expect(t.expected).toBe(applyAlg(SOLVED, scr));
  }, 30000);
  it('movimento errado gera instrução de desfazer e recupera', () => {
    const t = new ScrambleTracker("R U F2"); let s = applyMove(SOLVED, 'R')!; t.onState(s, 'R'); s = applyMove(s, 'D')!; t.onState(s, 'D'); s = applyMove(s, 'L')!; t.onState(s, 'L');
    expect(t.status).toBe('wrong'); expect(t.undo).toEqual(["L'", "D'"]);
    for (const m of t.undo) { s = applyMove(s, m)!; t.onState(s, m); } expect(t.status).toBe('ok'); expect(t.progress).toBe(1);
  });
  it('meio F2 é aceito; ressincronização fora do scramble vira "unknown"', () => {
    const t = new ScrambleTracker("F2"); t.onState(applyMove(SOLVED, 'F')!, 'F'); expect(t.status).toBe('half');
    const u = new ScrambleTracker("F2"); u.onState(applyAlg(SOLVED, 'L D')!); expect(u.status).toBe('unknown');
  });
});
describe('TrainingMachine: detecção de solve', () => {
  const run = (m: TrainingMachine, alg: string, s: string, t0 = 0, dt = 100) => { let st = s, i = 0, res = null as any; for (const mv of quarter(alg)) { st = applyMove(st, mv)!; res = m.onMove(mv, st, t0 + dt * i++) ?? res; } return { st, res }; };
  it('fluxo completo: scramble → ready → solving → solved (uma única vez)', async () => {
    const scr = await generateScramble('333'), m = new TrainingMachine(); m.load(scr, SOLVED);
    expect(m.phase).toBe('scrambling'); const a = run(m, scr, SOLVED); expect(a.res).toBeNull(); expect(m.phase).toBe('ready');
    const sol = invAlg(scr), b = run(m, sol, a.st, 5000); expect(m.phase).toBe('solved');
    expect(b.res.scramble).toBe(scr); expect(b.res.ms).toBe((quarter(sol).length - 1) * 100); expect(b.res.moves.length).toBe(quarter(sol).length);
    expect(m.onMove('U', applyMove(b.st, 'U')!, 99999)).toBeNull();
  }, 30000);
  it('sem falso positivo: cubo resolvido antes/durante o scramble não finaliza solve', () => {
    const m = new TrainingMachine(); m.load("R U R' U'", SOLVED);
    expect(m.phase).toBe('scrambling'); m.onFacelets(SOLVED); expect(m.phase).toBe('scrambling');
    let s = applyMove(SOLVED, 'R')!; expect(m.onMove('R', s, 0)).toBeNull(); s = applyMove(s, "R'")!; expect(m.onMove("R'", s, 1)).toBeNull();
    expect(isSolved(s)).toBe(true); expect(m.phase).toBe('scrambling');
  });
  it('scramble com desvio volta de ready para scrambling via ressincronização', () => {
    const m = new TrainingMachine(); m.load('R U', SOLVED); let s = applyMove(SOLVED, 'R')!; m.onMove('R', s, 0); s = applyMove(s, 'U')!; m.onMove('U', s, 1); expect(m.phase).toBe('ready');
    m.onFacelets(applyAlg(SOLVED, 'L')!); expect(m.phase).toBe('scrambling');
  });
  it('último movimento perdido: FACELETS resolvido conclui sem tempo, uma vez', () => {
    const m = new TrainingMachine(); m.load('R U F', SOLVED); const a = run(m, 'R U F', SOLVED), b = run(m, "F' U' R", a.st); expect(m.onFacelets(b.st)).toBeNull();
    const r = m.onFacelets(SOLVED)!; expect(r.ms).toBeNull(); expect(m.phase).toBe('solved'); expect(m.onFacelets(SOLVED)).toBeNull();
  });
  it('Smart Cube: giro antes de iniciar o timer é desvio, não solve', () => {
    const m = new TrainingMachine(); m.gated = true; m.load('R U F', SOLVED); const a = run(m, 'R U F', SOLVED); expect(m.phase).toBe('ready');
    const b = run(m, 'D', a.st); expect(m.phase).toBe('scrambling'); expect(m.tracker!.undo).toEqual(["D'"]); expect(m.start()).toBe(false);
    run(m, "D'", b.st); expect(m.phase).toBe('ready'); expect(m.start()).toBe(true); expect(m.length).toBe(0);
    run(m, "F' U' R'", a.st); expect(m.phase).toBe('solved'); expect(m.moves.map((x) => x.m)).toEqual(["F'", "U'", "R'"]);
  });
  it('Smart Cube: largada desfeita sem giros volta a esperar; com giros, não', () => {
    const m = new TrainingMachine(); m.gated = true; m.load('R U F', SOLVED); const a = run(m, 'R U F', SOLVED);
    m.start(); expect(m.unstart()).toBe(true); expect(m.phase).toBe('ready'); m.start(); run(m, "F'", a.st); expect(m.unstart()).toBe(false); expect(m.phase).toBe('solving');
  });
  it('desconexão: reset volta a idle', () => { const m = new TrainingMachine(); m.load('R U', SOLVED); m.reset(); expect(m.phase).toBe('idle'); });
  it('eventos que não são 3x3 não são rastreados', () => { const m = new TrainingMachine(); m.load("Rw U x", SOLVED); expect(m.phase).toBe('idle'); });
});
describe('GAN Smart Timer (sequência de eventos)', () => {
  const seq = [{ type: 'state', state: 'hands_on' }, { type: 'state', state: 'get_set' }, { type: 'state', state: 'running' }, { type: 'stopped', ms: 12345 }, { type: 'state', state: 'finished' }, { type: 'state', state: 'idle' }] as const;
  it('salva exatamente uma vez e preserva os ms do dispositivo', () => {
    let v = INITIAL; const saved: number[] = [];
    for (const e of seq) { const r = reduceTimer(v, e as any, 1000); v = r.view; if (r.save != null) saved.push(r.save); }
    expect(saved).toEqual([12345]); expect(v.ms).toBe(12345);
    const dup = reduceTimer({ phase: 'stopped', t0: 0, ms: 12345 }, { type: 'stopped', ms: 12345 }, 0); expect(dup.save).toBeUndefined();
  });
  it('desconexão limpa o estado; novo ciclo salva de novo', () => {
    let v = reduceTimer({ phase: 'running', t0: 1, ms: null }, { type: 'state', state: 'disconnect' }, 0).view; expect(v.phase).toBe('disconnected');
    expect(reduceTimer({ phase: 'idle', t0: 0, ms: 12345 }, { type: 'stopped', ms: 12345 }, 0).save).toBe(12345);
  });
});
describe('histórico sem duplicados', () => {
  const s = { id: 'a', t: 12345, pen: 0 as const, scr: 'R U', c: '', ts: 1000, src: 'gan-timer' as const };
  it('mesma origem/tempo/scramble ou janela de 10s', () => {
    expect(isDuplicate([s], { t: 12345, scr: 'R U', src: 'gan-timer' }, 999999)).toBe(true);
    expect(isDuplicate([s], { t: 12345, scr: 'F D', src: 'gan-timer' }, 5000)).toBe(true);
    expect(isDuplicate([s], { t: 12345, scr: 'F D', src: 'gan-timer' }, 99999)).toBe(false);
    expect(isDuplicate([s], { t: 12345, scr: 'R U', src: 'timer' }, 1500)).toBe(false);
  });
  it('tempo digitado igual ao anterior não é duplicado', () => expect(isDuplicate([{ ...s, src: 'manual' }], { t: 12345, scr: 'R U', src: 'manual' }, 1500)).toBe(false));
  it('sem scramble vale só a janela de 10s (ex.: DNFs por inspeção estourada)', () => {
    const dnf = { id: 'b', t: 0, pen: 'DNF' as const, scr: '', c: '', ts: 1000, src: 'timer' as const };
    expect(isDuplicate([dnf], { t: 0, scr: '', src: 'timer' }, 5000)).toBe(true);
    expect(isDuplicate([dnf], { t: 0, scr: '', src: 'timer' }, 18000)).toBe(false);
  });
});

describe('Scramble guiado no modelo do ONCUBE Timer', () => {
  const play = (m: TrainingMachine, alg: string, s: string) => { for (const mv of alg.split(' ')) { s = applyMove(s, mv)!; m.onMove(mv, s, 0); } return s; };
  it('o scramble parte do cubo resolvido; erros se juntam (D U D\' = U)', () => {
    const t = new ScrambleTracker('R F2 U'); let s = SOLVED;
    for (const mv of ['R', 'D', 'U', "D'"]) { s = applyMove(s, mv)!; t.onState(s, mv); }
    expect(t.undo).toEqual(["U'"]); expect(t.expected).toBe(applyAlg(SOLVED, 'R F2 U'));
  });
  it('cubo bagunçado com histórico conhecido: calcula o caminho daqui até o scramble e o segue', async () => {
    const m = new TrainingMachine(); m.load('R U F', SOLVED); let s = play(m, 'L B', SOLVED);
    const scr = "D2 R' F U2 L"; m.load(scr, s);
    const t = m.tracker!; expect(t.wantsRoute).toBe(true); expect(m.hist).toEqual(['L', 'B']);
    const route = await routeTo(m.hist!.join(' '), scr); expect(t.setRoute(s, route)).toBe(true); expect(t.tokens).toEqual(route);
    s = play(m, route.join(' '), s); expect(m.phase).toBe('ready'); expect(s).toBe(applyAlg(SOLVED, scr));
  }, 30000);
  it('com o caminho novo em uso, voltar ao scramble original o retoma', async () => {
    const scr = "R U F2 D L2", t = new ScrambleTracker(scr); let s = SOLVED;
    for (const mv of ['R', 'B', 'L', 'D']) { s = applyMove(s, mv)!; t.onState(s, mv); }
    expect(t.setRoute(s, await routeTo("R B L D", scr))).toBe(true);
    for (const mv of ["D'", "L'", "B'", "R'"]) { s = applyMove(s, mv)!; t.onState(s, mv); } // de volta ao resolvido, fora do caminho novo
    expect(t.route).toBeNull(); expect(t.status).toBe('ok'); expect(t.progress).toBe(0); expect(t.tokens.join(' ')).toBe(scr);
  }, 30000);
  it(`até ${UNDO_MAX} erros só desfazer, mais pedem caminho novo; sem histórico, pede para resolver o cubo`, () => {
    const t = new ScrambleTracker('R U F'); let s = SOLVED;
    for (const mv of ['L', 'D']) { s = applyMove(s, mv)!; t.onState(s, mv); }
    expect(t.wantsRoute).toBe(false); s = applyMove(s, 'B')!; t.onState(s, 'B'); expect(t.wantsRoute).toBe(true);
    const m = new TrainingMachine(); m.load('R U F', applyAlg(SOLVED, 'L D B')!);
    expect(m.tracker!.status).toBe('unknown'); m.onFacelets(SOLVED); expect(m.tracker!.status).toBe('ok'); expect(m.tracker!.progress).toBe(0);
  });
});
