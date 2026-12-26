import { applyIvy } from '../cube/ivy';
import { applyN } from '../cube/nxn';
import { RELAY_LABEL, relayLegs, splitLeg } from '../lib/relay';
import { gigaAlg } from './ownScrambles';
import { eventDef } from './scrambles';
/** Evento do cubing.js (ou id da modalidade) → quebra-cabeça do cubing.js. */
export const PUZZLE: Record<string, string> = {
  '222': '2x2x2', '333': '3x3x3', '333bf': '3x3x3', '333fm': '3x3x3', '333oh': '3x3x3', '333mbf': '3x3x3', '444': '4x4x4', '444bf': '4x4x4',
  '555': '5x5x5', '555bf': '5x5x5', '666': '6x6x6', '777': '7x7x7', clock: 'clock', minx: 'megaminx', pyram: 'pyraminx', skewb: 'skewb', sq1: 'square1',
  fto: 'fto', kilominx: 'kilominx', master_tetraminx: 'master_tetraminx', redi_cube: 'redi_cube', baby_fto: 'baby_fto', gigaminx: 'gigaminx', ivy: 'ivy',
};
/** Quebra-cabeça de uma modalidade que não é relay. */
export function puzzleOf(event: string): string {
  const def = eventDef(event); if (def?.size) return `${def.size}x${def.size}x${def.size}`;
  return PUZZLE[def?.train ? '333' : typeof def?.gen === 'string' ? def.gen : event] ?? '3x3x3';
}
/** `bad`: o trecho recusado; vazio quando não há scramble nenhum. `legs`: relay sem uma linha por cubo, na ordem. `faces`: o Smart Cube só acompanha giros das faces. */
export type ReadScramble = { scr: string } | { bad: string; why?: 'legs' | 'faces' | 'sq1' };
const FACE = /^[URFDLB](2'?|')?$/, SLICE = /^[MES](2'?|')?$/;
/**
 * Square-1: o corte só gira se nenhuma quina estiver atravessada nele. Cada camada são 12 fatias de 30°, na ordem horária vista de fora, a partir do corte.
 * Devolve o primeiro "/" impossível, ou null.
 */
export function sq1Blocked(tokens: string[]): number | null {
  let top = [0, 0, 1, 2, 2, 3, 4, 4, 5, 6, 6, 7], low = [8, 9, 9, 10, 11, 11, 12, 13, 13, 14, 15, 15];
  const spin = (a: number[], n: number) => a.map((_, i) => a[(((i - n) % 12) + 12) % 12]), open = (a: number[]) => a[0] !== a[11] && a[6] !== a[5];
  for (const [i, t] of tokens.entries()) {
    const m = /^\((-?\d+),(-?\d+)\)$/.exec(t); if (m) { top = spin(top, +m[1]); low = spin(low, +m[2]); continue; }
    if (!open(top) || !open(low)) return i;
    [top, low] = [[...low.slice(0, 6), ...top.slice(6)], [...top.slice(0, 6), ...low.slice(6)]];
  }
  return null;
}
/** Primeiro movimento que não existe no quebra-cabeça, ou null. */
async function firstBad(puzzle: string, line: string): Promise<{ bad: string; why?: 'sq1' } | null> {
  const n = Number(/^(\d+)x\1x\1$/.exec(puzzle)?.[1] ?? 0), words = line.split(' ');
  if (n) { const layers = (t: string) => (/w/.test(t) ? Number(/^\d+/.exec(t)?.[0] ?? 2) : 1); const bad = words.find((t) => !(n === 3 && SLICE.test(t)) && (applyN(n, t) == null || layers(t) >= n)); return bad ? { bad } : null; }
  if (puzzle === 'ivy') { const bad = words.find((t) => applyIvy(t) == null); return bad ? { bad } : null; }
  const sq1 = puzzle === 'square1', tokens = sq1 ? line.replace(/\s+/g, '').match(/\([^)]*\)|\/|[^(/]+/g) ?? [] : words;
  if (sq1) { const bad = tokens.find((t) => t !== '/' && !/^\(-?\d{1,2},-?\d{1,2}\)$/.test(t)); if (bad) return { bad }; const at = sq1Blocked(tokens); return at == null ? null : { bad: tokens.slice(0, at + 1).join(' '), why: 'sq1' }; }
  const [{ puzzles }, { Alg }] = await Promise.all([import('cubing/puzzles'), import('cubing/alg')]), start = (await puzzles[puzzle].kpuzzle()).defaultPattern();
  const bad = tokens.find((t) => { try { const a = Alg.fromString(puzzle === 'gigaminx' ? gigaAlg(t) : t); if (!a.experimentalNumChildAlgNodes()) return true; start.applyAlg(a); return false; } catch { return true; } });
  return bad ? { bad } : null;
}
/**
 * Lê um scramble digitado ou colado: arruma espaços e aspas e confere cada movimento no quebra-cabeça da modalidade.
 * No relay, uma linha por cubo, com o nome ("2x2: R U…"), na mesma ordem dos cubos. `faces`: só giros das faces (método Smart Cube).
 */
export async function readScramble(event: string, raw: string, opt: { /** cubos do relay personalizado */ relay?: string; faces?: boolean } = {}): Promise<ReadScramble> {
  const lines = raw.replace(/[\u2018\u2019\u2032`´]/g, "'").split('\n').map((l) => l.trim().replace(/\s+/g, ' ')).filter(Boolean); if (!lines.length || raw.length > 20000) return { bad: '' };
  const gen = event === 'relay' && opt.relay ? relayLegs(opt.relay) : eventDef(event)?.gen;
  if (Array.isArray(gen)) {
    if (lines.length !== gen.length || lines.some((l, i) => splitLeg(l).name !== (RELAY_LABEL[gen[i]] ?? gen[i]) || !splitLeg(l).alg)) return { bad: '', why: 'legs' };
    for (const [i, l] of lines.entries()) { const bad = await firstBad(puzzleOf(gen[i]), splitLeg(l).alg); if (bad) return bad; }
    return { scr: lines.join('\n') };
  }
  const line = lines.join(' '), bad = await firstBad(puzzleOf(event), line); if (bad) return bad;
  const wide = opt.faces ? line.split(' ').find((t) => !FACE.test(t)) : undefined; if (wide) return { bad: wide, why: 'faces' };
  if (opt.faces) return { scr: line.replace(/2'/g, '2') };
  return { scr: lines.join(event === 'minx' || event === 'gigaminx' ? '\n' : ' ') };
}
