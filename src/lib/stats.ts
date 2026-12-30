import type { Solve } from '../types';
import { INF, val } from './format';
/** Average of N (WCA): remove 5% best and worst (min 1), DNF conta como pior; mais de um DNF após o corte => DNF. */
/** Valor de um solve para as estatísticas: menor é melhor, DNF = Infinity. O padrão é o tempo; FMC e Multi-Blind têm o seu (lib/result.ts). */
export type Value = (s: Solve) => number;
/** Uma média da tabela. `mean`: média simples (Mo3 do FMC), sem descartar nada. */
export interface AvgDef { n: number; label: string; mean?: boolean }
const cut = (n: number, mean?: boolean) => (mean ? 0 : Math.ceil(n * 0.05));
export function ao(solves: Solve[], n: number, value: Value = val, mean = false): number | null {
  if (solves.length < n) return null;
  const x = solves.slice(-n).map(value).sort((a, b) => a - b), k = cut(n, mean), m = x.slice(k, n - k);
  return m.includes(INF) ? INF : m.reduce((a, b) => a + b, 0) / m.length;
}
/** Séries já calculadas de cada lista. Vale porque as listas de solves nunca são alteradas no lugar: uma mudança cria outra lista. */
const known = new WeakMap<Solve[], Map<Value, Map<string, readonly (number | null)[]>>>();
/** ao(N) terminando em cada solve (null antes de haver N). O painel, as colunas e os widgets pedem as mesmas séries: cada uma é calculada uma vez. */
export function aoSeries(solves: Solve[], n: number, value: Value = val, mean = false): readonly (number | null)[] {
  let by = known.get(solves); if (!by) known.set(solves, (by = new Map())); let of = by.get(value); if (!of) by.set(value, (of = new Map()));
  const key = `${n}${mean ? 'm' : ''}`; let s = of.get(key); if (!s) of.set(key, (s = series(solves, n, value, mean))); return s;
}
/** Janela ordenada deslizante: usa-se com históricos de milhares de solves. */
function series(solves: Solve[], n: number, value: Value, mean: boolean): (number | null)[] {
  const v = solves.map(value), w: number[] = [], k = cut(n, mean);
  const at = (x: number) => { let lo = 0, hi = w.length; while (lo < hi) { const m = (lo + hi) >> 1; if (w[m] < x) lo = m + 1; else hi = m; } return lo; };
  if (v.length < n) return v.map(() => null);
  if (n > 100) return longSeries(v, n, k);
  return v.map((x, i) => {
    w.splice(at(x), 0, x); if (i >= n) w.splice(at(v[i - n]), 1);
    if (i < n - 1) return null;
    let sum = 0; for (let j = k; j < n - k; j++) sum += w[j];
    return sum / (n - 2 * k);
  });
}
/** Janelas longas (Ao1000, Ao5000): soma total menos as pontas cortadas, em vez de somar tudo a cada solve. */
function longSeries(v: number[], n: number, k: number): (number | null)[] {
  const w: number[] = []; let sum = 0, dnf = 0;
  const at = (x: number) => { let lo = 0, hi = w.length; while (lo < hi) { const m = (lo + hi) >> 1; if (w[m] < x) lo = m + 1; else hi = m; } return lo; };
  return v.map((x, i) => {
    w.splice(at(x), 0, x); if (x === INF) dnf++; else sum += x;
    if (i >= n) { const old = v[i - n]; w.splice(at(old), 1); if (old === INF) dnf--; else sum -= old; }
    if (i < n - 1) return null; if (dnf > k) return INF;
    let s = sum; for (let j = 0; j < k; j++) { s -= w[j]; const top = w[n - 1 - j]; if (top !== INF) s -= top; }
    return s / (n - 2 * k);
  });
}
/** O que a próxima solve pode fazer com a média: melhor e pior valor possíveis, e o tempo que ela precisa ter para ficar abaixo de `target`. */
export function nextAverage(solves: Solve[], def: AvgDef, target: number | null, value: Value = val): { best: number; worst: number; /** null: impossível; Infinity: qualquer tempo serve */ need: number | null } | null {
  const { n, mean } = def; if (solves.length < n - 1 || n < 3) return null;
  const v = solves.slice(1 - n).map(value).sort((a, b) => a - b), k = cut(n, mean), mid = v.slice(k, n - 1 - k).reduce((a, b) => a + b, 0), len = n - 2 * k;
  const low = k ? v[k - 1] : 0, high = k ? v[n - 1 - k] : INF, of = (x: number) => (mid + x) / len;
  const need = target == null || target === INF ? INF : target * len - mid;
  return { best: of(low), worst: of(high), need: need <= low ? null : need > high ? INF : need };
}
const lowest = (xs: readonly (number | null)[]) => xs.reduce<number | null>((b, x) => (x == null || (b != null && b <= x) ? b : x), null);
export const AVERAGES = [5, 12, 50, 100] as const;
export const AVG_DEFS: AvgDef[] = AVERAGES.map((n) => ({ n, label: `Ao${n}` }));
export interface Summary { count: number; /** sem contar DNF */ ok: number; single: number | null; best: number | null; worst: number | null; /** média dos solves válidos */ mean: number | null; avg: Record<number, { now: number | null; best: number | null }> }
export function summary(solves: Solve[], value: Value = val, defs: AvgDef[] = AVG_DEFS): Summary {
  const ok = solves.map(value).filter((v) => v !== INF);
  return {
    count: solves.length, ok: ok.length, single: solves.length ? value(solves[solves.length - 1]) : null,
    best: lowest(ok), worst: ok.reduce<number | null>((b, x) => (b == null || x > b ? x : b), null), mean: ok.length ? ok.reduce((a, b) => a + b, 0) / ok.length : null,
    avg: Object.fromEntries(defs.map(({ n, mean }) => { const s = aoSeries(solves, n, value, mean); return [n, { now: s.at(-1) ?? null, best: lowest(s) }]; })),
  };
}
export type Which = 'now' | 'best' | number;
/** Os N solves de uma média: a atual (os últimos N), a melhor da sessão (a primeira, em caso de empate) ou a que termina no solve de posição `which`. Antes de haver N solves, null. */
export function aoWindow(solves: Solve[], n: number, which: Which, value: Value = val, mean = false): { from: number; value: number } | null {
  const s = aoSeries(solves, n, value, mean); let end = typeof which === 'number' ? which : s.length - 1;
  if (which === 'best') { end = -1; s.forEach((v, i) => { if (v != null && (end < 0 || v < s[end]!)) end = i; }); }
  return end < 0 || s[end] == null ? null : { from: end - n + 1, value: s[end]! };
}
/** Posições, dentro da janela, que a média WCA descarta: os k melhores e os k piores. Empate (não muda o valor): entre os melhores sai o mais antigo; entre os piores, o mais recente. */
export function trimmed(win: Solve[], value: Value = val, mean = false): Set<number> {
  const n = win.length, k = cut(n, mean), order = win.map((s, i) => [value(s), i] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return new Set([...order.slice(0, k), ...order.slice(n - k)].map(([, i]) => i));
}
export interface AvgFacts { best: number | null; /** DNF conta como o pior */ worst: number | null; /** média simples de todos os válidos, inclusive os descartados */ mean: number | null; /** desvio padrão dos que entram na média; null com DNF entre eles */ sd: number | null; out: Set<number>; values: number[] }
/** Números da janela de uma média. */
export function avgFacts(win: Solve[], value: Value = val, simple = false): AvgFacts {
  const values = win.map(value), out = trimmed(win, value, simple), ok = values.filter((x) => x !== INF), kept = values.filter((_, i) => !out.has(i)), avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const mid = kept.length && !kept.includes(INF) ? avg(kept) : null;
  return { best: lowest(ok), worst: values.reduce<number | null>((b, x) => (b == null || x > b ? x : b), null), mean: ok.length ? avg(ok) : null, sd: mid == null ? null : Math.sqrt(kept.reduce((a, x) => a + (x - mid) ** 2, 0) / kept.length), out, values };
}
export interface AvgRun { /** posição do primeiro solve na janela */ at: number; len: number; kind: 'best' | 'in' | 'dnf'; out: boolean }
/** Barra da média: um pedaço por solve, na ordem em que foram feitos. Acima de 200 solves, vizinhos do mesmo tipo viram um pedaço só, senão não caberiam na tela. */
export function avgRuns({ values, best, out }: AvgFacts): AvgRun[] {
  const runs: AvgRun[] = [];
  values.forEach((v, at) => { const kind = v === INF ? 'dnf' : v === best ? 'best' : 'in', o = out.has(at), last = runs.at(-1); if (values.length > 200 && last?.kind === kind && last.out === o) last.len++; else runs.push({ at, len: 1, kind, out: o }); });
  return runs;
}
