import { LOCALE, tl } from './i18n';
import type { Solve } from '../types';
import { metric, type Metric } from './result';
import { phaseText } from './phases';
import { summary, trimmed, type AvgDef } from './stats';
const TIME = metric('333');
/** Primeira linha de todo texto exportado, como no csTimer. A data é a de hoje, na ordem do idioma: dia/mês/ano, ou mês/dia/ano em inglês. */
export const madeBy = (now = Date.now(), locale = LOCALE) => tl`Gerado pelo AgonTimer em ${new Date(now).toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' })}`;
/** Texto para colar em qualquer lugar: resultado e scramble; no FMC, também a solução. */
export const solveText = (s: Solve, m: Metric = TIME) => [madeBy(), `single: ${m.solve(s)}`, s.scr && `\n1. ${m.solve(s)}   ${s.scr}`, s.ph && '\n' + tl`Fases: ${phaseText(s, ' + ')}`, s.sol && tl`\nSolução: ${s.sol}`].filter(Boolean).join('\n');
/** Tempo, scramble e a reconstrução do Smart Cube. */
export const reconShareText = (s: Solve, recon: string) => `${solveText(s)}\n\n${recon}`;
/** Média no estilo do csTimer: valor e cada solve com o scramble; os descartados ficam entre parênteses. */
export function averageText(win: Solve[], value: number, m: Metric = TIME, def: AvgDef = { n: win.length, label: `Ao${win.length}` }): string {
  const out = trimmed(win, m.value, def.mean);
  return [madeBy(), `${def.label}: ${m.avg(value)}`, '', ...win.map((s, i) => `${i + 1}. ${out.has(i) ? `(${m.solve(s)})` : m.solve(s)}${s.scr ? '   ' + s.scr : ''}`)].join('\n');
}
/** Sessão pronta para colar no Discord ou no WhatsApp: resumo, médias atuais com os solves (descartados entre parênteses) e todos os resultados. */
export function sessionText(name: string, event: string, list: Solve[], m: Metric): string {
  const st = summary(list, m.value, m.defs), row = (win: Solve[], def: AvgDef) => { const out = trimmed(win, m.value, def.mean); return win.map((s, i) => (out.has(i) ? `(${m.solve(s)})` : m.solve(s))).join(' '); };
  const avgs = m.defs.filter((d) => st.avg[d.n].now != null).map((d) => tl`${d.label}: ${m.avg(st.avg[d.n].now)}${d.n <= 12 ? ` = ${row(list.slice(-d.n), d)}` : ''} · melhor ${m.avg(st.avg[d.n].best)}`);
  return [madeBy(), '', `${name} (${event})`, tl`${st.ok}/${st.count} solves · melhor ${m.single(st.best)}${m.kind === 'mbf' ? '' : tl` · média ${m.avg(st.mean)}`}`, ...avgs, '', tl`Resultados: ${list.map(m.solve).join(', ')}`].join('\n');
}
/** De onde veio o tempo de um solve. */
export const SOURCE_LABEL = { timer: tl`Cronômetro`, manual: tl`Tempo digitado`, 'gan-timer': 'Smart Timer', 'smart-cube': 'Smart Cube', 'cable-timer': tl`Timer com cabo` };
/** Campo de CSV: entre aspas, e sem começar por um sinal que a planilha leria como fórmula. */
const csv = (x: string | number) => { const s = String(x); return `"${(typeof x === 'string' && /^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`; };
/** CSV no formato das planilhas em português: ponto e vírgula, vírgula decimal e UTF-8 com BOM. A assinatura vai no fim: na primeira linha, tiraria os nomes das colunas do lugar. */
export function sessionCsv(list: Solve[], m: Metric): string {
  const old = list.some((s) => s.tags?.length), ph = list.some((s) => s.ph); // a coluna só existe para quem tem tags de versões antigas
  const head = ['Nº', tl`Resultado`, tl`Tempo sem penalidade (s)`, tl`Penalidade`, tl`Scramble`, tl`Comentário`, ...(ph ? [tl`Fases (s)`] : []), ...(old ? [tl`Tags`] : []), tl`Data`, tl`Medido por`];
  const two = (n: number) => String(n).padStart(2, '0'), date = (ts: number) => { const d = new Date(ts); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`; };
  const rows = list.map((s, i) => [i + 1, m.solve(s), (s.t / 1000).toFixed(3).replace('.', ','), s.pen === 2 ? '+2' : s.pen === 'DNF' ? 'DNF' : '', s.scr, s.c, ...(ph ? [phaseText(s)] : []), ...(old ? [(s.tags ?? []).join(', ')] : []), date(s.ts), SOURCE_LABEL[s.src ?? 'timer']]);
  // "+2" da penalidade é nosso, não da pessoa: sai como está.
  return '\ufeff' + [head, ...rows].map((r) => r.map((x, i) => (i === 3 ? `"${x}"` : csv(x))).join(';')).join('\r\n') + `\r\n${csv(madeBy())}`;
}
