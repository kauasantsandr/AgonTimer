import { describe, expect, it } from 'vitest';
import { CATEGORIES, EVENTS, categoryOf } from '../src/services/scrambles';
import { scramblePieces, stateAfter } from '../src/cube/scramblePieces';
import { SOLVED, applyAlg } from '../src/cube/facelets';
import { startsWith, stopsWith } from '../src/timer/keymap';
import { busiestDay, countSolves, dayLevels, spanOf } from '../src/lib/insights';
import { mergeImport, readSync, replaceImport, type Incoming } from '../src/lib/backup';
import { syncMerge, syncText } from '../src/lib/sync';
import type { Data } from '../src/store/persistence';
import type { Session, Solve } from '../src/types';
const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();
const sv = (id: string, ts = 1, x: Partial<Solve> = {}): Solve => ({ id, t: 9000, pen: 0, scr: 'R', c: '', ts, ...x }), se = (id: string, event: string, solves: Solve[]): Session => ({ id, name: id, event, solves });
describe('modalidade por categoria', () => {
  it('toda modalidade está em exatamente uma categoria', () => { expect(CATEGORIES.flatMap((f) => f.events).sort()).toEqual(EVENTS.filter((e) => !e.old).map((e) => e.id).sort()); });
  it('cada uma no seu lugar, inclusive as que saíram da lista', () => { expect(['444bf', 'pyram', '222oh', 'ivy', 'tr_pll', 'guildford', '131313'].map((e) => categoryOf(e).id)).toEqual(['wca', 'wca', 'extra', 'extra', 'train', 'relay', 'big']); expect(CATEGORIES.some((c) => c.events.includes('222oh'))).toBe(false); });
});
describe('cubo até o movimento do scramble', () => {
  const upTo = (e: string, s: string) => scramblePieces(e, s).flatMap((p) => (p.upTo ? [p.upTo] : []));
  it('o texto não muda', () => { for (const [e, s] of [['333', "R U2 F'"], ['minx', "R++ D-- U\nR-- D++ U'"], ['relay234', '2x2: R U\n3x3: F'], ['sq1', '(1, 0) / (-3, 3) /']]) expect(scramblePieces(e, s).map((p) => p.text).join('')).toBe(s); });
  it('vai até o movimento, inclusive', () => { expect(upTo('333', "R U2 F'")).toEqual(['R', 'R U2', "R U2 F'"]); expect(upTo('sq1', '(1, 0) / (-3, 3)')).toEqual(['(1, 0)', '(1, 0) /', '(1, 0) / (-3, 3)']); });
  it('no relay, cada linha é um cubo', () => expect(upTo('relay234', '2x2: R U\n3x3: F')).toEqual(['2x2: R', '2x2: R U', '3x3: F']));
  it('Smart Cube: vale no scramble e em outro caminho até o mesmo estado', () => {
    const s = "R U2 F'"; expect(stateAfter(s.split(' '), 0, s)).toBe(applyAlg(SOLVED, 'R')); expect(stateAfter(s.split(' '), 2, s)).toBe(applyAlg(SOLVED, s));
    expect(stateAfter(['L', "L'", 'R', 'U2', "F'"], 0, s)).toBe(applyAlg(SOLVED, 'L'));
  });
});
describe('teclas de iniciar e parar', () => {
  const k = (key: string, code = 'Key' + key.toUpperCase()) => ({ key, code });
  it('padrão: só espaço inicia, qualquer uma para, e Esc nunca', () => { expect(startsWith(k(' ', 'Space'))).toBe(true); expect(startsWith(k('d'))).toBe(false); expect(stopsWith(k('d'))).toBe(true); expect(stopsWith(k('Escape', 'Escape'))).toBe(false); });
  it('qualquer tecla: menos Esc, F5, volume e as de navegação', () => { expect(startsWith(k('d'), 'any')).toBe(true); for (const x of ['Escape', 'F5', 'Tab', 'Control', 'AudioVolumeUp']) expect(startsWith(k(x, x), 'any'), x).toBe(false); });
  it('só espaço para parar', () => { expect(stopsWith(k('d'), 'space')).toBe(false); expect(stopsWith(k(' ', 'Space'), 'space')).toBe(true); });
});
describe('dias', () => {
  it('dia com mais solves; no empate, o mais recente', () => { expect(busiestDay(new Map([['2026-12-01', 5], ['2026-12-03', 9], ['2026-12-02', 9]]))).toEqual({ key: '2026-12-03', count: 9 }); expect(busiestDay(new Map())).toBeNull(); });
  it('tons pelos dias da pessoa: quem faz muito também vê diferença', () => {
    expect(dayLevels([0, 100, 120, 140, 160, 180])).toEqual([100, 120, 140, 160, 180]); expect(dayLevels([30, 30, 30])).toEqual([30]); expect(dayLevels([0, 0])).toEqual([]);
  });
  it('dia, semana e mês, atrás e virando o ano', () => {
    const now = at(2026, 12, 23, 1); expect(spanOf('day', now, 1)).toEqual({ from: '2026-12-22', to: '2026-12-22' }); expect(spanOf('week', now)).toEqual({ from: '2026-12-21', to: '2026-12-27' }); expect(spanOf('week', now, 1).from).toBe('2026-12-14');
    expect(spanOf('month', at(2026, 3, 31), 1)).toEqual({ from: '2026-02-01', to: '2026-02-28' }); expect(spanOf('month', at(2026, 1, 15), 1)).toEqual({ from: '2025-12-01', to: '2025-12-31' });
  });
  it('conta por modalidade, com as pontas dentro e abertas', () => {
    const s = [se('a', '333', [sv('1', at(2026, 12, 1, 0)), sv('2', at(2026, 12, 2, 23)), sv('3', at(2026, 12, 3))]), se('b', '222', [sv('4', at(2026, 12, 2))])];
    expect(countSolves(s, '2026-12-01', '2026-12-02')).toEqual({ total: 3, days: 2, events: [['333', 2], ['222', 1]] }); expect(countSolves(s, '', '').total).toBe(4); expect(countSolves(s, '2026-12-03', '').total).toBe(1);
  });
});
describe('importar substituindo tudo', () => {
  const D: Data = { sessions: [se('s1', '333', [sv('a'), sv('b', 2, { m: 9000 })]), se('s2', '222', [sv('c')])], cur: 's2', set: { theme: 'dark', insp: false, hold: 300, name: 'A', serverUrl: '' } };
  const file = [{ ...se('s1', '333', [sv('b', 2), sv('z', 3)]) }] as (Incoming & { event: string })[]; let n = 0; const id = () => 'n' + n++;
  it('fica só o arquivo, sem os solves repetidos dentro dele', () => { const r = replaceImport(D, [...file, ...file], id, 5000); expect(r).toMatchObject({ sessions: 1, solves: 2 }); expect(r.data.sessions.map((s) => s.solves.map((x) => x.id))).toEqual([['b', 'z']]); expect(r.data.cur).toBe(r.data.sessions[0].id); });
  it('vale no aparelho sincronizado, nos dois sentidos', () => {
    const r = replaceImport(D, file, id, 5000).data, see = (d: Data) => d.sessions.map((s) => s.solves.map((x) => x.id));
    expect(see(syncMerge(D, readSync(syncText(r)), new Set(['s1', 's2']), id, 6000))).toEqual([['b', 'z']]); expect(see(syncMerge(r, readSync(syncText(D)), new Set(['s1', 's2']), id, 6000))).toEqual([['b', 'z']]);
  });
  it('arquivo sem solves não apaga nada', () => expect(replaceImport(D, [{ ...se('x', '333', []) }], id).data).toBe(D));
  it('adicionar: uma sessão sem nada novo não vira sessão vazia', () => { const r = mergeImport(D, [{ ...se('q', '222', [sv('c')]) }, { ...se('w', '444', [sv('novo')]) }], id); expect(r.sessions).toBe(1); expect(r.data.sessions.every((s) => s.solves.length)).toBe(true); });
});
