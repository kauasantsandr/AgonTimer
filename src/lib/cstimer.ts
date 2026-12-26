import type { Session, Solve } from '../types';
import { MAX_PHASES } from './phases';
/**
 * Exportação no formato do csTimer (src/js/export.js, stats/stats.js e timer/giiker.js do projeto cs0x7f/cstimer), que outros timers também leem:
 * `sessionN` = lista de [[penalidade, total, …marcas das fases, da última para a primeira], scramble, comentário, data em s, [giros, quebra-cabeça]?]
 * e `properties` com `sessionN` (quantas sessões; sem ele o csTimer lê só 15) e `sessionData` (nomes, modalidades e resumo, como texto).
 */
const TYPES: Record<string, string> = {
  '333': '333', '222': '222so', '444': '444wca', '555': '555wca', '666': '666wca', '777': '777wca', '333bf': '333ni', '333fm': '333fm', '333oh': '333oh', clock: 'clkwca', minx: 'mgmp', pyram: 'pyrso', skewb: 'skbso', sq1: 'sqrs',
  '444bf': '444bld', '555bf': '555bld', '333mbf': 'r3ni', fto: 'ftoso', '222oh': '222so', '444oh': '444wca', kilominx: 'klmso', mtetram: 'mpyrso', gigaminx: 'giga', ivy: 'ivyso', redi: 'rediso',
  tr_pll: 'pll', tr_oll: 'oll', tr_zbll: 'zbll', tr_ll: 'll', relay234: 'r234w', miniguild: 'rmngf', '888': '888', '999': '999', '101010': '101010', '111111': '111111',
};
/** Modalidade sem equivalente lá: o tipo "--" do csTimer, que não gera scramble, em vez de passar por 3x3. */
export const csType = (event: string) => TYPES[event] ?? 'blank';
type Row = [number[], string, string, number, [string, string]?];
function row(s: Solve, event: string): Row {
  // FMC: lá o resultado é digitado como tempo, 25 movimentos = 25.00
  const t = Math.round(event === '333fm' && s.fm != null ? s.fm * 1000 : s.t), marks = (s.ph ?? []).map(Math.round), ok = marks.length > 0 && marks[marks.length - 1] < t;
  const note = [s.mb && `${s.mb[0]}/${s.mb[1]}`, s.c, event === '333fm' && s.sol].filter(Boolean).join(' | ');
  const out: Row = [[s.pen === 'DNF' ? -1 : s.pen === 2 ? 2000 : 0, t, ...(ok ? marks.reverse() : [])], s.scr, note, Math.round(s.ts / 1000)];
  if (s.mv && s.pen === 0) out.push([s.mv, '333']); // a reconstrução de lá parte do cubo resolvido no fim: +2 e DNF sairiam errados
  return out;
}
/** O resumo (`stat`: solves, DNF e média) trunca cada tempo em centésimos, como lá. */
export function csTimerText(sessions: Session[]): string {
  const out: Record<string, unknown> = {}, meta: Record<string, unknown> = {};
  sessions.forEach((s, i) => {
    const n = i + 1, rows = s.solves.map((x) => row(x, s.event)), done = rows.filter((r) => r[0][0] >= 0), phases = Math.min(MAX_PHASES, Math.max(1, ...rows.map((r) => r[0].length - 1)));
    out[`session${n}`] = rows;
    meta[n] = { name: s.name, opt: { scrType: csType(s.event), ...(phases > 1 ? { phases } : {}) }, rank: n, stat: [rows.length, rows.length - done.length, done.length ? done.reduce((a, r) => a + Math.floor((r[0][0] + r[0][1]) / 10) * 10, 0) / done.length : -1], ...(rows.length ? { date: [rows[0][3], rows[rows.length - 1][3]] } : {}) };
  });
  return JSON.stringify({ ...out, properties: { sessionData: JSON.stringify(meta), sessionN: sessions.length, session: 1 } });
}
/** Mesmo nome de arquivo do csTimer: cstimer_20261226_193000.txt */
export const csTimerFile = (d = new Date()) => { const p = (n: number) => String(n).padStart(2, '0'); return `cstimer_${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.txt`; };
