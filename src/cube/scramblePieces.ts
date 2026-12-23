import { isRelay } from '../services/scrambles';
import { splitLeg } from '../lib/relay';
import { SOLVED, applyAlg } from './facelets';
/** Pedaço do scramble como aparece na tela. `upTo`: o scramble até este movimento, inclusive; ausente no que não é movimento (espaços, "2x2:"). */
export interface Piece { text: string; upTo?: string }
/** Um movimento; o par do Square-1, "(1, 0)", é um só. */
const MOVE = /\([^)]*\)|\/|[^\s/(]+/g;
/** Separa o scramble em movimentos, sem mudar o texto. No relay, cada linha é um cubo, então o estado recomeça nela. */
export function scramblePieces(event: string, scramble: string): Piece[] {
  const relay = isRelay(event), out: Piece[] = [];
  const line = (text: string) => {
    let at = 0; const gap = (to: number) => { if (to > at) out.push({ text: text.slice(at, to) }); at = to; }, head = relay ? splitLeg(text).prefix.length : 0; gap(head); // "3x3 OH: " não é movimento
    for (const m of text.slice(head).matchAll(MOVE)) { const i = head + m.index; gap(i); at = i + m[0].length; out.push({ text: m[0], upTo: text.slice(0, at) }); }
    gap(text.length);
  };
  if (!relay) line(scramble); else scramble.split('\n').forEach((l, i) => { if (i) out.push({ text: '\n' }); line(l); });
  return out;
}
const undo = (m: string) => (m.endsWith('2') ? m : m.endsWith("'") ? m[0] : m + "'");
/** Smart Cube: o estado depois do giro `i` do caminho mostrado, que pode ser outro, mas sempre termina no estado do scramble. */
export function stateAfter(tokens: string[], i: number, scramble: string): string | null {
  const end = applyAlg(SOLVED, scramble); return end && applyAlg(end, tokens.slice(i + 1).reverse().map(undo).join(' '));
}
