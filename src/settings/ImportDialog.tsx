import { LOCALE, tl } from '../lib/i18n';
import { useState } from 'react';
import { useApp } from '../store/AppStore';
import { Dialog } from '../components/Dialog';
import { eventDef, eventLabel } from '../services/scrambles';
import { EventOptions } from '../components/EventOptions';
import type { ImportFile, Incoming } from '../lib/backup';
import { Check } from './parts';
const WORD = tl`SUBSTITUIR`;
export const many = (n: number, one: string, more: string) => `${n.toLocaleString(LOCALE)} ${n === 1 ? one : more}`;
/** Conferência de um arquivo antes de importar. O botão fica no rodapé fixo: aparece sem rolar, por maior que seja a lista. */
export function ImportDialog({ file, synced, onBackup, onDone, onClose }: { file: ImportFile; /** a troca também chega a outros aparelhos */ synced: boolean; onBackup(): void; onDone(text: string): void; onClose(): void }) {
  const a = useApp(), [events, setEvents] = useState(() => file.sessions.map((s) => s.event ?? '')), [withSet, setWithSet] = useState(false), [full, setFull] = useState(false);
  // Substituir apaga o que está aqui e não tem volta: pede a palavra digitada, como na Zona de risco.
  const [replace, setReplace] = useState(false), [word, setWord] = useState(''), sure = !replace || word.trim().toUpperCase() === WORD, now = a.sessions.reduce((n, s) => n + s.solves.length, 0);
  const list = file.sessions.flatMap((s, i) => (events[i] ? [{ ...s, event: events[i] } as Incoming & { event: string }] : [])), solves = list.reduce((n, s) => n + s.solves.length, 0), out = file.sessions.length - list.length;
  const run = () => {
    const r = a.importSessions(list, withSet ? file.set : undefined, replace); if (!r) return setFull(true);
    if (replace) return onDone(tl`Sessões substituídas: agora são ${many(r.sessions, tl`sessão`, tl`sessões`)} e ${many(r.solves, 'solve', 'solves')}.`);
    onDone(r.solves ? `${many(r.solves, tl`solve importado`, tl`solves importados`)}${r.sessions ? tl`, com ${many(r.sessions, tl`sessão nova`, tl`sessões novas`)}` : ''}.` : tl`Nenhum solve novo: tudo já estava aqui.${withSet ? tl` Ajustes aplicados.` : ''}`);
  };
  return (<Dialog title={tl`Importar do ${file.from}`} className="import" wide onClose={onClose} footer={<>
    <span className={full ? 'bad-t' : 'k'} role={full ? 'alert' : undefined}>{full ? tl`Não cabe no espaço do navegador. Nada foi importado.` : out ? tl`${many(out, tl`sessão fica`, tl`sessões ficam`)} de fora: escolha a modalidade para incluir.` : replace ? tl`As sessões atuais serão apagadas.` : tl`Nada do que já está aqui é apagado.`}</span>
    <button className="btn" onClick={onClose}>{tl`Cancelar`}</button><button className={replace ? 'btn danger' : 'btn primary'} data-autofocus disabled={!list.length || !sure || (replace && !solves)} onClick={run}>{replace ? tl`Substituir por` : tl`Importar`} {many(solves, 'solve', 'solves')}</button></>}>
    {now > 0 && <fieldset className="imp-mode"><legend>{tl`O que fazer com as sessões atuais`}</legend>
      <label className="opt"><input type="radio" name="imp" checked={!replace} onChange={() => setReplace(false)} /><span>{tl`Manter e adicionar as do arquivo`}<small>{tl`Solves repetidos não entram de novo.`}</small></span></label>
      <label className="opt"><input type="radio" name="imp" checked={replace} onChange={() => setReplace(true)} /><span>{tl`Apagar tudo e ficar só com o arquivo`}<small>{tl`Saem ${many(a.sessions.length, tl`sessão`, tl`sessões`)} e ${many(now, 'solve', 'solves')}. Os ajustes ficam.`}</small></span></label></fieldset>}
    {replace && <div className="dz-alert" role="alert"><b>{tl`Não dá para desfazer.`}</b>{synced && <p>{tl`As sessões atuais somem também dos aparelhos sincronizados pelo Google Drive.`}</p>}
      <p className="row"><button type="button" className="btn" onClick={onBackup}>{tl`Baixar backup antes`}</button></p>
      <label className="dz-word">{tl`Para confirmar, digite ${WORD}`}<input className="full" value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} /></label></div>}
    {file.set && <Check label={tl`Trazer também os ajustes do arquivo`} on={withSet} onChange={setWithSet} note={tl`Substitui os ajustes atuais, menos o servidor.`} />}
    {file.skipped > 0 && <p className="k">{tl`${many(file.skipped, tl`solve ilegível ficará`, tl`solves ilegíveis ficarão`)} de fora.`}</p>}
    <table><thead><tr><th>{tl`Sessão`}</th><th>Solves</th><th>{tl`Modalidade`}</th></tr></thead><tbody>{file.sessions.map((s, i) => <tr key={i}><td>{s.name}</td><td>{s.solves.length}</td>
      <td><select aria-label={tl`Modalidade de ${s.name}`} value={events[i]} onChange={(e) => setEvents(events.map((x, k) => (k === i ? e.target.value : x)))}><option value="">{tl`Não importar${s.event == null && s.hint ? tl` (tipo ${s.hint})` : ''}`}</option><EventOptions skip={s.event === 'relay' ? [] : ['relay']} />{eventDef(s.event ?? '')?.old && <option value={s.event!}>{eventLabel(s.event!)}</option>}</select></td></tr>)}</tbody></table>
  </Dialog>);
}
