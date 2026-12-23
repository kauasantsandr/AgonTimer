import { describe, expect, it } from 'vitest';
import { FOOT_DEFAULT, cleanFoot, footChoices, footRows } from '../src/lib/foot';
import { metric } from '../src/lib/result';
import { readImport, backupText } from '../src/lib/backup';
import type { Solve } from '../src/types';
const S = (t: number, x: Partial<Solve> = {}): Solve => ({ id: 'x' + t, t, pen: 0, scr: '', c: '', ts: 1, ...x });
const five = { solves: [1000, 2000, 3000, 4000, 9000].map((t) => S(t)) }, other = { solves: [S(5000)] };
describe('resumo do Timer no celular', () => {
  it('sem escolha, mostra o contador e Ao5, Ao12 e Ao100', () => { expect(cleanFoot(undefined)).toEqual(FOOT_DEFAULT); expect(footRows(undefined, five, [five], metric('333')).map((r) => [r.label, r.text])).toEqual([['Solves', '5'], ['Ao5', '3.00'], ['Ao12', '–'], ['Ao100', '–']]); });
  it('no máximo 5 linhas, sem repetir nem aceitar lixo; vazia continua vazia', () => { expect(cleanFoot(['a100', 'solves', 'a5', 'a5', 'a2', 'a05', 'nada', 7, 'mean', 'best', 'a12'])).toEqual(['solves', 'best', 'mean', 'a5', 'a100']); expect(cleanFoot([])).toEqual([]); });
  it('Solves conta a sessão, com DNF; Total, todas', () => { const d = { solves: [...five.solves, S(1, { pen: 'DNF' })] }; expect(footRows(['solves', 'all', 'best', 'mean'], d, [d, other], metric('333')).map((r) => r.text)).toEqual(['6', '7', '1.00', '3.80']); });
  it('FMC usa as médias próprias e o Multi-Blind não tem média', () => { expect(footRows(undefined, { solves: [] }, [], metric('333fm')).map((r) => r.label)).toEqual(['Solves', 'Mo3', 'Ao5', 'Ao12']); expect(footRows(['solves', 'mean', 'a5'], { solves: [] }, [], metric('333mbf')).map((r) => r.id)).toEqual(['solves']); });
  it('as opções incluem a média de tamanho próprio da sessão', () => { expect(footChoices([5, 75], []).map((x) => x.id)).toContain('a75'); });
  it('o backup guarda a escolha', () => { const d = { sessions: [{ id: 's', name: 'S', event: '333', solves: [S(1)] }], cur: 's', set: { theme: 'dark', foot: ['all', 'a5'] } }; expect(readImport(backupText(d as never)).set?.foot).toEqual(['all', 'a5']); });
});
