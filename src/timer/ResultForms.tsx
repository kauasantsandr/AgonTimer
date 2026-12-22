import { useState } from 'react';
import type { Attempt } from '../hooks/useAttempt';
import { parseTime } from '../lib/parseTime';
import { fmt } from '../lib/format';
import { FM_MAX, MBF_MAX, mbfDnf, mbfPoints } from '../lib/result';
import { parseSolution, solves } from '../services/fmc';
import { Ask, type Question } from '../components/Dialog';
/**
 * Fewest Moves: a pessoa cola a solução (o app conta os movimentos) ou digita só o número.
 * Nada é conferido enquanto ela escreve: só depois de enviar e confirmar o app verifica se a solução resolve.
 * A que não resolve, ou passa de 80 movimentos, vale DNF.
 */
export function FmForm({ at }: { at: Attempt }) {
  const [sol, setSol] = useState(''), [typed, setTyped] = useState(''), [time, setTime] = useState('');
  const [ask, setAsk] = useState<Question | null>(null), [busy, setBusy] = useState(false), [verdict, setVerdict] = useState<{ ok: boolean; text: string } | null>(null);
  const p = sol.trim() ? parseSolution(sol) : null, moves = p?.ok ? p.count : Number(typed), ms = time.trim() ? parseTime(time) : 0;
  const valid = Number.isInteger(moves) && moves > 0 && ms != null && !!at.scramble && !busy && (p == null || p.ok);
  const send = async () => {
    const scramble = at.scramble, text = p?.ok ? sol.trim().replace(/\s+/g, ' ') : undefined;
    setBusy(true);
    let solved = true;
    if (p?.ok) { try { solved = await solves(scramble, p.moves); } catch { setBusy(false); setVerdict({ ok: false, text: 'Não foi possível conferir a solução agora. Nada foi salvo; tente de novo.' }); return; } }
    const over = moves > FM_MAX, dnf = !solved || over;
    at.typed(ms ?? 0, { fm: moves, sol: text, pen: dnf ? 'DNF' : 0 });
    setVerdict(!p ? { ok: !over, text: over ? `${moves} movimentos: acima de ${FM_MAX}, registrado como DNF.` : `${moves} movimentos registrados (sem solução para conferir).` }
      : dnf ? { ok: false, text: solved ? `A solução resolve, mas tem ${moves} movimentos (máximo ${FM_MAX}): registrado como DNF.` : 'A solução não resolve o cubo: registrado como DNF.' }
      : { ok: true, text: `Solução conferida: resolve o cubo em ${moves} movimentos.` });
    setSol(''); setTyped(''); setTime(''); setBusy(false);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); if (!valid) return;
    setAsk({ title: 'Enviar a solução?', text: p ? `${moves} movimentos. Depois de enviada, a solução é conferida e o resultado é registrado; se ela não resolver o cubo, vale DNF.` : `${moves} movimentos, sem solução escrita para conferir.`, ok: 'Enviar', onOk: () => void send() });
  };
  const note = !p ? `Ou digite só o número de movimentos. Máximo de ${FM_MAX}.` : !p.ok ? `"${p.bad}" não é um movimento válido no FMC (giros de fatia como M não valem).` : `${p.count} movimentos`;
  // A confirmação fica fora do <form>: o envio dela subiria pela árvore do React até o onSubmit daqui.
  return (<><form className="result-form" onSubmit={submit} data-free>
    <label className="field"><span>Solução (rotações não contam; Rw ou r contam 1)</span>
      <textarea rows={3} className="mono" spellCheck={false} autoComplete="off" placeholder="R U R' F2 …" value={sol} onChange={(e) => { setSol(e.target.value); setVerdict(null); }} /></label>
    <p className="k" data-bad={(p && !p.ok) || undefined}>{note}</p>
    <div className="row center">
      {!p && <label className="k inline">Movimentos <input className="num" inputMode="numeric" value={typed} onChange={(e) => { setTyped(e.target.value); setVerdict(null); }} /></label>}
      <label className="k inline">Tempo usado (opcional) <input inputMode="decimal" placeholder="mm:ss" value={time} onChange={(e) => setTime(e.target.value)} /></label>
      <button className="btn primary" disabled={!valid}>{busy ? 'Conferindo…' : 'Enviar'}</button>
    </div>
    {verdict && <p className="status" role="status" data-alert={!verdict.ok || undefined}>{verdict.text}</p>}
  </form>{ask && <Ask q={ask} onClose={() => setAsk(null)} />}</>);
}
/** Multi-Blind: só registra a tentativa (a pessoa embaralha os próprios cubos): resolvidos, tentados e o tempo total. */
export function MbfForm({ at }: { at: Attempt }) {
  const [ok, setOk] = useState(''), [tried, setTried] = useState(''), [time, setTime] = useState('');
  const o = Number(ok), n = Number(tried), ms = parseTime(time);
  const valid = ok.trim() !== '' && tried.trim() !== '' && Number.isInteger(o) && Number.isInteger(n) && n >= 2 && n <= MBF_MAX && o >= 0 && o <= n && ms != null;
  const save = (e: React.FormEvent) => { e.preventDefault(); if (!valid) return; at.typed(ms!, { mb: [o, n] }); setOk(''); setTried(''); setTime(''); };
  return (<form className="result-form" onSubmit={save} data-free>
    <div className="row center">
      <label className="k inline">Resolvidos <input className="num" inputMode="numeric" value={ok} onChange={(e) => setOk(e.target.value)} /></label>
      <label className="k inline">de <input aria-label="Tentados" className="num" inputMode="numeric" value={tried} onChange={(e) => setTried(e.target.value)} /></label>
      <label className="k inline">Tempo <input inputMode="decimal" placeholder="mm:ss (ex.: 75:30)" value={time} onChange={(e) => setTime(e.target.value)} /></label>
      <button className="btn primary" disabled={!valid}>Salvar</button>
    </div>
    <p className="k">{valid ? (mbfDnf(o, n) ? `${o}/${n}: DNF (menos de 2 resolvidos ou pontos negativos)` : `${o}/${n} ${fmt(ms!)} · ${mbfPoints(o, n)} pontos`) : 'Pontos = resolvidos − não resolvidos. Embaralhe os seus cubos e registre a tentativa aqui.'}</p>
  </form>);
}
