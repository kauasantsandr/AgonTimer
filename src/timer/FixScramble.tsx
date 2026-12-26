import { tl } from '../lib/i18n';
import { useState } from 'react';
import type { Scr } from '../hooks/useAttempt';
import { Dialog } from '../components/Dialog';
import { readScramble, type ReadScramble } from '../services/readScramble';
import { eventLabel } from '../services/scrambles';
interface P { event: string; /** cubos do relay personalizado */ relay?: string; /** método Smart Cube: só giros das faces */ faces: boolean; scr: Scr; disabled: boolean }
/** Por que o texto não serve de scramble nesta modalidade. */
function reason(event: string, r: Extract<ReadScramble, { bad: string }>): string {
  if (r.why === 'legs') return tl`Use uma linha por cubo, na ordem do relay e com o nome, como "2x2: R U F".`;
  if (r.why === 'faces') return tl`O Smart Cube só acompanha giros das faces: tire ${r.bad} ou mude o método.`;
  if (r.why === 'sq1') return tl`O corte não gira neste ponto: ${r.bad}`;
  return r.bad ? tl`"${r.bad}" não existe em ${eventLabel(event)}. Confira a notação.` : tl`Escreva ou cole um scramble.`;
}
/** Janela com o campo do scramble, conferido na modalidade antes de valer. */
function ScrambleDialog({ event, relay, faces, title, about, ok, start, onOk, onClose }: Pick<P, 'event' | 'relay' | 'faces'> & { title: string; about: string; ok: string; start: string; onOk(s: string): void; onClose(): void }) {
  const [text, setText] = useState(start), [bad, setBad] = useState('');
  const save = async (e: React.FormEvent) => { e.preventDefault(); const r = await readScramble(event, text, { relay, faces }); if ('bad' in r) return setBad(reason(event, r)); onOk(r.scr); onClose(); };
  return (<Dialog title={title} onClose={onClose}><form onSubmit={save}>
    <p className="sub">{about}</p>
    <textarea data-autofocus className="full mono" rows={4} spellCheck={false} autoCapitalize="off" autoComplete="off" aria-label={tl`Scramble`} aria-invalid={!!bad} value={text} onChange={(e) => { setText(e.target.value); setBad(''); }} />
    {bad && <p className="bad-t" role="alert">{bad}</p>}
    <div className="row end"><button type="button" className="btn" onClick={onClose}>{tl`Cancelar`}</button><button className="btn primary" disabled={!text.trim()}>{ok}</button></div>
  </form></Dialog>);
}
/** Scramble fixo: repete o atual, ou um colado, em todas as tentativas. */
export function FixScramble(p: P) {
  const [open, setOpen] = useState(false), { scr } = p;
  if (scr.fixed != null) return <button className="btn flat" aria-pressed="true" disabled={p.disabled} onClick={() => { scr.fix(null); void scr.advance(); }}>{tl`Soltar`}</button>;
  return (<><button className="btn flat" title={tl`Repetir este scramble, ou colar outro`} disabled={p.disabled} onClick={() => setOpen(true)}>{tl`Fixar`}</button>
    {open && <ScrambleDialog {...p} title={tl`Fixar scramble`} about={tl`Este scramble se repete em todas as solves até você soltar ou trocar de modalidade. Edite ou cole outro.`} ok={tl`Fixar`} start={scr.scramble} onOk={scr.fix} onClose={() => setOpen(false)} />}</>);
}
/** Scramble digitado ou colado, só para a próxima solve. No relay, começa com o atual, para editar um cubo só. */
export function TypeScramble(p: P & { relay?: string }) {
  const [open, setOpen] = useState(false), { scr } = p;
  return (<><button className="btn flat" title={tl`Digitar ou colar um scramble`} disabled={p.disabled} onClick={() => setOpen(true)}>{tl`Inserir`}</button>
    {open && <ScrambleDialog {...p} title={tl`Inserir scramble`} about={tl`Vale para a próxima solve; depois, o app volta a gerar.`} ok={tl`Usar`} start={scr.legs.length > 1 ? scr.scramble : ''} onOk={scr.insert} onClose={() => setOpen(false)} />}</>);
}
