/** Giros a desfazer com o progresso, para marcar como no scramble: `done` já feitos, e `half` quando falta metade de um 180°. */
export interface UndoTrack { full: string[]; done: number; half: boolean }
/** `undo` é o que ainda falta (o primeiro é o próximo). A lista só recomeça quando surge outro erro. */
export function undoTrack(prev: UndoTrack | null, undo: string[]): UndoTrack {
  const done = prev ? prev.full.length - undo.length : -1;
  if (prev && undo.length && done >= 0 && undo.slice(1).every((m, i) => m === prev.full[done + 1 + i])) {
    const want = prev.full[done]; if (undo[0] === want) return { full: prev.full, done, half: false };
    if (want.endsWith('2') && undo[0][0] === want[0]) return { full: prev.full, done, half: true };
  }
  return { full: undo, done: 0, half: false };
}
