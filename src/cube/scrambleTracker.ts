import { applyMove, SOLVED } from './facelets';
const OPP: Record<string, string> = { U: 'D', D: 'U', R: 'L', L: 'R', F: 'B', B: 'F' };
interface Point { key: string; done: number; half?: boolean }
/** Até aqui só mostra como desfazer; passou disso, troca o scramble por um caminho novo, sozinho. */
export const UNDO_MAX = 2;
/**
 * Acompanha um scramble no Smart Cube, no modelo do ONCUBE Timer:
 * - o scramble parte do cubo RESOLVIDO: o alvo é o estado oficial, não importa como o cubo estava;
 * - compara ESTADOS, incluindo a meia volta de cada "X2", então R2 vale como R R ou R' R';
 * - fora do caminho, junta os giros errados (R R' some; R L R' vira L) e mostra como desfazer;
 * - com mais de UNDO_MAX erros, ou com o cubo fora do caminho desde o início, pede um caminho novo do estado atual
 *   até o alvo (`setRoute`), que passa a ser mostrado no lugar do scramble;
 * - sem saber como o cubo chegou ao estado atual (`known` falso), pede para resolver o cubo e recomeça dali.
 */
export class ScrambleTracker {
  tokens: string[]; supported = true; progress = 0; half = false; unknown = false; needRoute = false;
  /** giros errados juntados: [face, quartos de volta] */ wrongs: [string, number][] = [];
  /** caminho novo em uso no lugar do scramble */ route: string | null = null;
  path: Point[] = []; target = ''; cur: string;
  constructor(public scramble: string, cur: string = SOLVED, known = true) {
    this.tokens = scramble.split(/\s+/).filter(Boolean); this.cur = cur;
    if (!this.tokens.every((x) => /^[URFDLB][2']?$/.test(x))) { this.supported = false; return; }
    this.path = this.build(this.tokens, SOLVED); this.target = this.path.at(-1)!.key;
    if (!this.locate(cur)) { if (known) this.needRoute = true; else this.unknown = true; }
  }
  private build(tokens: string[], start: string): Point[] {
    let c = start; const out: Point[] = [{ key: c, done: 0 }];
    tokens.forEach((t, i) => {
      if (t.endsWith('2')) for (const q of [t[0], t[0] + "'"]) out.push({ key: applyMove(c, q)!, done: i, half: true });
      c = applyMove(c, t)!; out.push({ key: c, done: i + 1 });
    });
    return out;
  }
  /** Ponto do caminho com este estado (o mais adiantado). */
  private locate(f: string): boolean {
    let hit: Point | null = null;
    for (const p of this.path) if (p.key === f && (!hit || p.done > hit.done || (p.done === hit.done && hit.half && !p.half))) hit = p;
    if (!hit) return false;
    this.progress = hit.done; this.half = !!hit.half; this.wrongs = []; this.needRoute = false; this.unknown = false; return true;
  }
  get expected() { return this.target; }
  get done() { return this.supported && this.cur === this.target; }
  get wrong() { return this.wrongs.map(([f, a]) => f + ['', '', '2', "'"][a]); }
  get status(): 'done' | 'wrong' | 'half' | 'ok' | 'unknown' { return this.unknown ? 'unknown' : this.wrongs.length ? 'wrong' : this.half ? 'half' : this.done ? 'done' : 'ok'; }
  /** Movimentos que desfazem o desvio atual. */
  get undo() { return this.wrongs.slice().reverse().map(([f, a]) => f + ['', "'", '2', ''][a]); }
  /** Precisa de um caminho novo do estado atual até o alvo. */
  get wantsRoute() { return this.supported && !this.unknown && (this.needRoute || this.wrongs.length > UNDO_MAX); }
  private pushWrong(mv: string) {
    const f = mv[0], a = mv.endsWith('2') ? 2 : mv.endsWith("'") ? 3 : 1, w = this.wrongs;
    let n = w.length - 1;
    if (n > 0 && w[n][0] === OPP[f] && w[n - 1][0] === f) n--; // R L R' = L: a face oposta no meio não atrapalha
    const last = w[n];
    if (last && last[0] === f) { last[1] = (last[1] + a) % 4; if (!last[1]) w.splice(n, 1); } else w.push([f, a]);
  }
  private restart() { this.route = null; this.tokens = this.scramble.split(/\s+/).filter(Boolean); this.path = this.build(this.tokens, SOLVED); }
  /**
   * Estado após um giro (`move`) ou após uma ressincronização (sem `move`).
   * `known`: sabe-se como o cubo chegou aqui desde a última vez resolvido (base do caminho novo).
   */
  onState(f: string, move?: string, known = !!move) {
    if (!this.supported) return;
    this.cur = f;
    if (this.locate(f)) return;
    // Com um caminho novo em uso, voltar a um ponto do scramble original (ou ao cubo resolvido) retoma o original.
    if (this.route) { const orig = this.build(this.scramble.split(/\s+/).filter(Boolean), SOLVED); if (orig.some((p) => p.key === f)) { this.restart(); this.locate(f); return; } }
    if (!move) { this.wrongs = []; this.half = false; if (known) this.needRoute = true; else this.unknown = true; return; }
    if (this.unknown) return;
    this.half = false; this.pushWrong(move);
  }
  /** Caminho novo calculado a partir de `from`. Ignorado se o cubo já mudou ou se não leva ao alvo. */
  setRoute(from: string, tokens: string[]): boolean {
    if (from !== this.cur || !this.wantsRoute) return false;
    const path = this.build(tokens, from); if (path.at(-1)!.key !== this.target) return false;
    this.path = path; this.tokens = tokens; this.route = tokens.join(' ');
    this.progress = 0; this.half = false; this.wrongs = []; this.needRoute = false; return true;
  }
}
