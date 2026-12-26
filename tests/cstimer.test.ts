import { describe, it, expect } from 'vitest';
import type { Session, Solve } from '../src/types';
import { csTimerFile, csTimerText, csType } from '../src/lib/cstimer';
import { readImport } from '../src/lib/backup';
import { EVENTS } from '../src/services/scrambles';
const S = (id: string, t: number, x: Partial<Solve> = {}): Solve => ({ id, t, pen: 0, scr: "R U R'", c: '', ts: 1700000000000, ...x });
const ses = (event: string, solves: Solve[], name = 'Treino'): Session => ({ id: 's' + event, name, event, solves });
const out = (...x: Session[]) => { const d = JSON.parse(csTimerText(x)); return { d, meta: JSON.parse(d.properties.sessionData) }; };
describe('exportar no formato do csTimer', () => {
  it('linhas: penalidade, tempo em ms, scramble, comentário e data em segundos', () => {
    const { d } = out(ses('333', [S('a', 12345.4, { c: 'bom' }), S('b', 9870, { pen: 2 }), S('c', 8000, { pen: 'DNF' })]));
    expect(d.session1).toEqual([[[0, 12345], "R U R'", 'bom', 1700000000], [[2000, 9870], "R U R'", '', 1700000000], [[-1, 8000], "R U R'", '', 1700000000]]);
  });
  it('fases: marcas acumuladas da última para a primeira, e a quantidade na sessão', () => {
    const { d, meta } = out(ses('333', [S('a', 15000, { ph: [5000, 9000] }), S('b', 8000, { ph: [5000, 9000] })])); expect(d.session1.map((r: unknown[]) => r[0])).toEqual([[0, 15000, 9000, 5000], [0, 8000]]); expect(meta[1].opt).toEqual({ scrType: '333', phases: 3 });
  });
  it('giros do Smart Cube só quando o cubo terminou resolvido', () => { const mv = "R@0 U'@120", { d } = out(ses('333', [S('a', 1000, { mv }), S('b', 1000, { mv, pen: 2 }), S('c', 1000, { mv, pen: 'DNF' })])); expect(d.session1.map((r: unknown[]) => r[4])).toEqual([[mv, '333'], undefined, undefined]); });
  it('sessões: nome, ordem, modalidade, quantidade e resumo, com o +2 na média', () => {
    const { d, meta } = out(ses('333', [S('a', 10009), S('b', 10000, { pen: 2 }), S('c', 1, { pen: 'DNF' })]), ses('222', [], 'Vazia'), ses('babyfto', [S('d', 5000, { pen: 'DNF' })]));
    expect(d.properties.sessionN).toBe(3); expect(typeof d.properties.sessionData).toBe('string'); expect(d.session2).toEqual([]);
    expect(meta[1]).toEqual({ name: 'Treino', opt: { scrType: '333' }, rank: 1, stat: [3, 1, 11000], date: [1700000000, 1700000000] }); expect(meta[2]).toMatchObject({ name: 'Vazia', opt: { scrType: '222so' }, stat: [0, 0, -1] }); expect(meta[3]).toMatchObject({ opt: { scrType: 'blank' }, stat: [1, 1, -1] });
  });
  it('FMC e Multi-Blind: movimentos como segundos; cubos resolvidos no comentário', () => { const { d } = out(ses('333fm', [S('a', 0, { fm: 25, sol: 'R U', c: 'x' })]), ses('333mbf', [S('b', 60000, { mb: [3, 4] })])); expect(d.session1[0].slice(0, 3)).toEqual([[0, 25000], "R U R'", 'x | R U']); expect(d.session2[0].slice(0, 3)).toEqual([[0, 60000], "R U R'", '3/4']); });
  it('ida e volta: o que sai é lido de novo com a mesma modalidade', () => {
    const none = ['333mbf', '222oh', '444oh', ...EVENTS.map((e) => e.id).filter((e) => csType(e) === 'blank')]; expect(none.slice(3).sort()).toEqual(['121212', '131313', 'babyfto', 'guildford', 'relay']);
    const all = EVENTS.map((e) => e.id).filter((e) => !none.includes(e)), f = readImport(csTimerText(all.map((e) => ses(e, [S(e, 9000, { pen: 2, c: 'oi' })], e)))); expect(f).toMatchObject({ from: 'csTimer', skipped: 0 }); expect(f.sessions.map((s) => s.event)).toEqual(all); expect(f.sessions[0].solves[0]).toMatchObject({ t: 9000, pen: 2, c: 'oi', scr: "R U R'", ts: 1700000000000 });
    const txt = csTimerText([ses('333', [S('a', 9000)])]), once = readImport(txt).sessions[0]; expect(readImport(csTimerText([{ ...ses('333', once.solves) }])).sessions[0].solves).toEqual(once.solves); // quem veio do csTimer volta com os mesmos ids
  });
  it('nome do arquivo igual ao de lá', () => expect(csTimerFile(new Date(2026, 11, 6, 9, 5, 3))).toBe('cstimer_20261206_090503.txt'));
});
