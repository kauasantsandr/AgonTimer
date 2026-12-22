/** Fewest Moves: lê a solução escrita, conta os movimentos e confere se ela resolve o scramble. */
const MOVE = /^(?:([URFDLB])(w?)|([urfdlb])|([xyz]))(2|'|2')?$/;
export type Parsed = { ok: true; moves: string[]; count: number } | { ok: false; bad: string };
/**
 * Giros de face (R), de bloco (Rw ou r) e rotações (x, y, z), como a WCA permite.
 * Rotações não contam. Giros de fatia (M, E, S) não são permitidos no FMC. Comentários depois de // são ignorados.
 */
export function parseSolution(text: string): Parsed {
  const tokens = text.split('\n').map((l) => l.replace(/\/\/.*$/, '')).join(' ').replace(/[()]/g, ' ').split(/\s+/).filter(Boolean);
  const moves: string[] = []; let count = 0;
  for (const t of tokens) {
    const m = MOVE.exec(t.replace(/’/g, "'")); if (!m) return { ok: false, bad: t };
    const suffix = m[5] === "2'" ? '2' : m[5] ?? '';
    if (m[4]) moves.push(m[4] + suffix); else { moves.push((m[1] ? m[1] + m[2] : m[3].toUpperCase() + 'w') + suffix); count++; }
  }
  return { ok: true, moves, count };
}
/** 24 orientações do cubo: a solução pode terminar com o cubo virado. */
const ROTATIONS = ['', 'y', 'y2', "y'"].flatMap((a) => ['', 'x', 'x2', "x'", 'z', "z'"].map((b) => `${a} ${b}`.trim()));
/** A solução resolve o cubo a partir do scramble, em qualquer orientação. */
export async function solves(scramble: string, moves: string[]): Promise<boolean> {
  const { cube3x3x3 } = await import('cubing/puzzles'), kp = await cube3x3x3.kpuzzle(), solved = kp.defaultPattern();
  const end = solved.applyAlg(scramble).applyAlg(moves.join(' '));
  return ROTATIONS.some((r) => (r ? end.applyAlg(r) : end).isIdentical(solved));
}
