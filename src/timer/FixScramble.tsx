import { tl } from '../lib/i18n';
import { useState } from 'react';
import type { Scr } from '../hooks/useAttempt';
import { Dialog } from '../components/Dialog';
import { readScramble } from '../services/scrambles';
/** Scramble fixo: repete o atual, ou um colado, em todas as tentativas. */
export function FixScramble({ event, scr, disabled }: { event: string; scr: Scr; disabled: boolean }) {
  const [open, setOpen] = useState(false), [text, setText] = useState(''), [bad, setBad] = useState(false);
  if (scr.fixed != null) return <button className="btn flat" aria-pressed="true" disabled={disabled} onClick={() => { scr.fix(null); void scr.advance(); }}>{tl`Soltar`}</button>;
  const save = async (e: React.FormEvent) => { e.preventDefault(); const s = await readScramble(event, text); if (s == null) return setBad(true); scr.fix(s); setOpen(false); };
  return (<><button className="btn flat" title={tl`Repetir este scramble, ou colar outro`} disabled={disabled} onClick={() => { setText(scr.scramble); setBad(false); setOpen(true); }}>{tl`Fixar`}</button>
    {open && <Dialog title={tl`Fixar scramble`} onClose={() => setOpen(false)}><form onSubmit={save}>
      <p className="sub">{tl`Este scramble se repete em todas as solves até você soltar ou trocar de modalidade. Edite ou cole outro.`}</p>
      <textarea data-autofocus className="full mono" rows={4} spellCheck={false} aria-label={tl`Scramble`} aria-invalid={bad} value={text} onChange={(e) => { setText(e.target.value); setBad(false); }} />
      {bad && <p className="bad-t" role="alert">{tl`Há um movimento que não foi reconhecido. Confira a notação.`}</p>}
      <div className="row end"><button type="button" className="btn" onClick={() => setOpen(false)}>{tl`Cancelar`}</button><button className="btn primary" disabled={!text.trim()}>{tl`Fixar`}</button></div>
    </form></Dialog>}</>);
}
