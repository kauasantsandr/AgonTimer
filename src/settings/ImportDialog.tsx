import { useState } from 'react';
import { useApp } from '../store/AppStore';
import { Dialog } from '../components/Dialog';
import { EventOptions } from '../components/EventOptions';
import type { ImportFile, Incoming } from '../lib/backup';
import { Check } from './parts';
export const many = (n: number, one: string, more: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? one : more}`;
/** Conferência de um arquivo antes de importar. O botão fica no rodapé fixo: aparece sem rolar, por maior que seja a lista. */
export function ImportDialog({ file, onDone, onClose }: { file: ImportFile; onDone(text: string): void; onClose(): void }) {
  const a = useApp(), [events, setEvents] = useState(() => file.sessions.map((s) => s.event ?? '')), [withSet, setWithSet] = useState(false), [full, setFull] = useState(false);
  const list = file.sessions.flatMap((s, i) => (events[i] ? [{ ...s, event: events[i] } as Incoming & { event: string }] : [])), solves = list.reduce((n, s) => n + s.solves.length, 0), out = file.sessions.length - list.length;
  const run = () => {
    const r = a.importSessions(list, withSet ? file.set : undefined); if (!r) return setFull(true);
    onDone(r.solves ? `${many(r.solves, 'solve importado', 'solves importados')}${r.sessions ? `, com ${many(r.sessions, 'sessão nova', 'sessões novas')}` : ''}.` : `Nenhum solve novo: tudo já estava aqui.${withSet ? ' Ajustes aplicados.' : ''}`);
  };
  return (<Dialog title={`Importar do ${file.from}`} className="import" wide onClose={onClose} footer={<>
    <span className={full ? 'bad-t' : 'k'} role={full ? 'alert' : undefined}>{full ? 'Não cabe no espaço do navegador. Nada foi importado.' : out ? `${many(out, 'sessão fica', 'sessões ficam')} de fora: escolha a modalidade para incluir.` : 'Nada do que já está aqui é apagado.'}</span>
    <button className="btn" onClick={onClose}>Cancelar</button><button className="btn primary" data-autofocus disabled={!list.length} onClick={run}>Importar {many(solves, 'solve', 'solves')}</button></>}>
    {file.set && <Check label="Trazer também os ajustes do arquivo" on={withSet} onChange={setWithSet} note="Substitui os ajustes atuais, menos o servidor." />}
    {file.skipped > 0 && <p className="k">{many(file.skipped, 'solve ilegível ficará', 'solves ilegíveis ficarão')} de fora.</p>}
    <table><thead><tr><th>Sessão</th><th>Solves</th><th>Modalidade</th></tr></thead><tbody>{file.sessions.map((s, i) => <tr key={i}><td>{s.name}</td><td>{s.solves.length}</td>
      <td><select aria-label={`Modalidade de ${s.name}`} value={events[i]} onChange={(e) => setEvents(events.map((x, k) => (k === i ? e.target.value : x)))}><option value="">Não importar{s.event == null && s.hint ? ` (tipo ${s.hint})` : ''}</option><EventOptions /></select></td></tr>)}</tbody></table>
  </Dialog>);
}
