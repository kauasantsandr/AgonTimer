import { tl } from '../lib/i18n';
import { Dialog } from '../components/Dialog';
import type { Penalty } from '../types';
/** Penalidade da última solve, aberta por gesto no celular. Um toque aplica e fecha; excluir dá para desfazer no aviso que aparece depois. */
export function PenaltyDialog({ result, pen, plus2, onPick, onRemove, onClose }: { result: string; pen: Penalty; /** falso no FMC e no Multi-Blind */ plus2: boolean; onPick(p: Penalty): void; onRemove(): void; onClose(): void }) {
  const b = (p: Penalty, label: string) => <button className="btn" aria-pressed={pen === p} onClick={() => { onPick(p); onClose(); }}>{label}</button>;
  return (<Dialog title={tl`Última solve: ${result}`} onClose={onClose}><div className="pen-grid">{plus2 && b(2, '+2')}{b('DNF', 'DNF')}{b(0, tl`Sem penalidade`)}<button className="btn danger" onClick={() => { onRemove(); onClose(); }}>{tl`Excluir`}</button></div></Dialog>);
}
