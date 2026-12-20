import { applyMove, SOLVED } from './facelets';
const inv = (m: string) => (m.endsWith("'") ? m[0] : m.endsWith('2') ? m : m + "'");
/** Acompanha a execução de um scramble comparando ESTADOS (não sequências), então "R2" vale como R R ou R' R'. */
export class ScrambleTracker {
  tokens: string[]; states: string[] = []; supported = true; progress = 0; half: string | null = null; wrong: string[] = []; unknown = false;
  constructor(public scramble: string, public base: string = SOLVED) {
    this.tokens = scramble.split(/\s+/).filter(Boolean); this.states = [base]; let s: string | null = base;
    for (const t of this.tokens) { s = s && applyMove(s, t); if (!s) { this.supported = false; break; } this.states.push(s); }
  }
  get expected() { return this.states[this.states.length - 1]; }
  get done() { return this.supported && this.progress === this.tokens.length && !this.half && !this.wrong.length && !this.unknown; }
  get status(): 'done' | 'wrong' | 'half' | 'ok' | 'unknown' { return this.unknown ? 'unknown' : this.wrong.length ? 'wrong' : this.half ? 'half' : this.done ? 'done' : 'ok'; }
  /** Movimentos que desfazem o desvio atual. */
  get undo() { return this.wrong.slice().reverse().map(inv); }
  /** Chamado com o estado completo após cada movimento (ou após uma ressincronização). */
  onState(f: string, move?: string) {
    if (!this.supported) return;
    const k = this.states.indexOf(f);
    if (k >= 0) { this.progress = k; this.half = null; this.wrong = []; this.unknown = false; return; }
    if (this.half === f) { this.wrong = []; this.unknown = false; return; }
    const t = this.tokens[this.progress];
    if (!this.wrong.length && t?.endsWith('2'))
      for (const q of [t[0], t[0] + "'"]) if (applyMove(this.states[this.progress], q) === f) { this.half = f; return; }
    if (move) this.wrong.push(move); else this.unknown = true; // sem movimento associado (ressincronização): estado fora do scramble
  }
}
