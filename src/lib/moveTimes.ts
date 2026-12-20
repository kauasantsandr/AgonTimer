/** Horário de um movimento. `cube`: relógio do cubo; `local`: relógio do navegador. Ambos nulos quando o movimento foi recuperado (Gen3/Gen4). */
export interface Stamp { cube: number | null; local: number | null }
/** Passo usado só para ordenar movimentos sem horário nas pontas; o mesmo da biblioteca (cubeTimestampLinearFit). */
const STEP = 50;
/**
 * Tempo total e instante de cada movimento, em ms desde o primeiro. Os dois relógios nunca se misturam.
 * `ms` só existe se o primeiro e o último movimento têm horário no mesmo relógio e o total é positivo; senão é null:
 * o tempo real é desconhecido e não deve ser gravado. Horários ausentes no meio são interpolados e não afetam o total.
 */
export function moveTimes(stamps: Stamp[]): { ms: number | null; at: number[] } {
  const n = stamps.length; if (!n) return { ms: null, at: [] };
  const ends = (k: keyof Stamp) => Number.isFinite(stamps[0][k]) && Number.isFinite(stamps[n - 1][k]);
  const clock = ends('cube') ? 'cube' : ends('local') ? 'local' : null;
  const v = stamps.map((s) => { const x = s[clock ?? 'cube']; return Number.isFinite(x) ? x : null; }), at: number[] = [];
  for (let i = 0; i < n; i++) {
    if (v[i] !== null) { at.push(v[i]!); continue; }
    let j = i; while (j < n && v[j] === null) j++;
    const next = j < n ? v[j]! : null, prev = i ? at[i - 1] : null;
    at.push(prev !== null && next !== null ? prev + (next - prev) / (j - i + 1) : prev !== null ? prev + STEP : next !== null ? next - STEP * (j - i) : 0);
  }
  for (let i = 1; i < n; i++) at[i] = Math.max(at[i], at[i - 1]); // um salto do relógio para trás não gera instante negativo
  const total = clock ? v[n - 1]! - v[0]! : 0;
  return { ms: total > 0 ? total : null, at: at.map((x) => x - at[0]) };
}
