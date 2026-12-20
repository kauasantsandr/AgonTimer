import type { Training } from '../hooks/useTraining';
import { fmt } from '../lib/format';
const MSG: Record<string, string> = { ok: 'Siga o scramble no cubo', half: 'Meio movimento: complete o giro de 180°', wrong: 'Movimento incorreto', unknown: 'Estado diferente do esperado: sincronize o cubo ou reinicie a partir do estado atual', done: 'Scramble validado' };
/** Scramble com progresso ao vivo quando há Smart Cube conectado. */
export function ScrambleTrack({ t, plain }: { t: Training; plain: string }) {
  if (t.phase === 'idle' || !t.tokens.length) return <div className="scr">{plain}</div>;
  const msg = t.phase === 'ready' ? 'Scramble validado. Pronto: comece a resolver' : t.phase === 'solving' ? `Resolvendo… ${t.solveMoves} movimentos` : t.phase === 'solved' ? t.detected && t.detected.ms == null ? 'Solve detectado, mas o cubo não informou o horário do primeiro ou do último movimento. Tempo não gravado.' : `Solve detectado pelo cubo${t.detected ? ': ' + fmt(t.detected.ms) : ''}` : t.status === 'wrong' ? `Movimento incorreto. Desfaça: ${t.undo.join(' ')}` : MSG[t.status];
  return (<div style={{ marginBottom: 36, textAlign: 'center' }}>
    <div className="scr" style={{ marginBottom: 8 }}>{t.tokens.map((x, i) => <span key={i} style={{ marginRight: 10, color: t.phase !== 'scrambling' || i < t.progress ? 'var(--mut)' : i === t.progress ? (t.status === 'wrong' ? 'var(--bad)' : 'var(--ac)') : 'var(--tx)', opacity: t.phase !== 'scrambling' || i < t.progress ? 0.5 : 1, textDecoration: i === t.progress && t.half ? 'underline' : 'none' }}>{x}</span>)}</div>
    <div className="hint" style={{ margin: 0, color: t.status === 'wrong' ? 'var(--bad)' : undefined }}>{msg}</div>
    {t.phase === 'scrambling' && <div className="row" style={{ justifyContent: 'center', marginTop: 8 }}><button className="btn" onClick={t.rebase}>Reiniciar a partir do estado atual</button></div>}
    {t.detected && <div className="row" style={{ justifyContent: 'center', marginTop: 8 }}>{t.detected.ms != null && <button className="btn" onClick={t.saveDetected}>Salvar {fmt(t.detected.ms)} (cubo)</button>}<button className="btn" onClick={t.dismiss}>Descartar</button></div>}
  </div>);
}
