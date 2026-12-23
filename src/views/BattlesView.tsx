import { tl } from '../lib/i18n';
import { useState } from 'react';
import { useApp } from '../store/AppStore';
import { rankResults, resultValue, type BattleRound } from '../lib/battle';
import { EVENTS, generateScramble, usesSmartCube, eventLabel } from '../services/scrambles';
import { EventOptions } from '../components/EventOptions';
import { CubeView } from '../cube/CubeView';
import { SOLVED } from '../cube/facelets';
import { fmt, fmtSolve } from '../lib/format';
import type { useRoom } from '../hooks/useRoom';
import type { useSmartCube } from '../hooks/useSmartCube';
type R = ReturnType<typeof useRoom>; type C = ReturnType<typeof useSmartCube>;
export function BattlesView({ r, cube, battle, onPlay, onSubmit }: { r: R; cube: C; battle: BattleRound | null; onPlay(): void; onSubmit(): void }) {
  const a = useApp(); const [f, setF] = useState({ name: '', event: '333', mode: 'free', isPublic: true }); const [code, setCode] = useState(''); const [msg, setMsg] = useState(''); const [zoom, setZoom] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const newRound = async (event: string) => { setBusy(true); try { await r.setScramble(await generateScramble(event)); } catch { alert(tl`Não foi possível gerar o scramble. Tente novamente.`); } finally { setBusy(false); } };
  if (r.status !== 'on') return (<><h2>Online Battle</h2><p className="sub">{tl`Salas em tempo real via Socket.IO.`}</p>
    <div className="row"><span className="tag">{tl`Servidor: ${r.status === 'connecting' ? tl`conectando…` : tl`desconectado`} · ${a.set.serverUrl}`}</span><button className="btn" onClick={r.connect}>{tl`Conectar`}</button></div>
    {r.error && <div className="note">{r.error}</div>}<p className="hint">{tl`Inicie o servidor com`} <code>npm run server</code>{tl`. A URL pode ser alterada em Perfil e ajustes.`}</p></>);
  if (!r.room) return (<><h2>Online Battle</h2><div className="row" style={{ marginBottom: 8 }}><span className="tag">{tl`Conectado${r.latency != null ? ` · ${r.latency} ms` : ''}`}</span><button className="btn" onClick={r.disconnect}>{tl`Desconectar`}</button></div>
    {r.error && <div className="note">{r.error}</div>}
    <h3>{tl`Criar sala`}</h3><div className="row"><input placeholder={tl`Nome da sala`} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <select value={f.event} onChange={(e) => setF({ ...f, event: e.target.value })}><EventOptions skip={EVENTS.filter((e) => e.group === 'big' || ['guildford', 'miniguild', 'relay'].includes(e.id)).map((e) => e.id)} /></select>
      <select value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value })}>{[['single', 'Single'], ['bo3', tl`Melhor de 3`], ['bo5', tl`Melhor de 5`], ['ao5', 'Ao5'], ['ao12', 'Ao12'], ['free', tl`Livre`]].map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      <select value={f.isPublic ? 'p' : 'v'} onChange={(e) => setF({ ...f, isPublic: e.target.value === 'p' })}><option value="p">{tl`Pública`}</option><option value="v">{tl`Privada`}</option></select>
      <button className="btn" onClick={() => r.create(f)}>{tl`Criar`}</button></div>
    <h3>{tl`Entrar com código`}</h3><div className="row"><input placeholder={tl`Código`} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} style={{ width: 90 }} />
      <button className="btn" onClick={() => r.join(code, false)}>{tl`Entrar`}</button><button className="btn" onClick={() => r.join(code, true)}>{tl`Assistir`}</button></div>
    <h3>{tl`Salas públicas`} <button className="btn" onClick={r.refresh}>{tl`atualizar`}</button></h3>
    <table><tbody>{r.list.map((x) => <tr key={x.code}><td>{x.name}</td><td>{eventLabel(x.event)}</td><td>{x.mode}</td><td>{tl`${x.players} online`}</td><td><button className="btn" onClick={() => r.join(x.code, false)}>{tl`Entrar`}</button></td></tr>)}{!r.list.length && <tr><td className="k">{tl`Nenhuma sala pública. Clique em atualizar.`}</td></tr>}</tbody></table></>);
  const room = r.room, mine = room.members.find((m) => m.id === r.me), sharing = !!mine?.sharing;
  const rounds = [...new Set(room.results.map((x) => x.round))].sort((x, y) => y - x);
  return (<><h2>{room.name}</h2><div className="row" style={{ marginBottom: 12 }}><span className="tag">{tl`código ${room.code}`}</span><span className="tag">{eventLabel(room.event)} · {room.mode}</span><span className="tag">{r.latency != null ? r.latency + ' ms' : '…'}</span>
    <button className="btn" onClick={r.leave}>{tl`Sair`}</button></div>
    {r.error && <div className="note">{r.error}</div>}
    <div className="scr" style={{ textAlign: 'left' }}>{room.scramble ? tl`Rodada ${room.round}: ${room.scramble}` : tl`Aguardando o host iniciar a rodada.`}</div>
    <div className="row" style={{ marginBottom: 18 }}>
      {r.isHost && <button className="btn" disabled={busy} onClick={() => newRound(room.event)}>{busy ? tl`gerando scramble…` : tl`Nova rodada (scramble)`}</button>}
      {battle && (battle.sent ? <span className="tag">{tl`resultado enviado`}</span> : battle.solve ? <button className="btn" onClick={onSubmit}>{tl`Enviar ${fmtSolve(battle.solve)}`}</button> : <button className="btn" onClick={onPlay}>{tl`Resolver no Timer`}</button>)}
      {!mine?.spectator && usesSmartCube(room.event) && <button className="btn" disabled={cube.status !== 'connected'} onClick={() => r.share(!sharing, cube.facelets)}>{sharing ? tl`Parar de compartilhar cubo` : tl`Compartilhar meu Smart Cube`}</button>}
      {usesSmartCube(room.event) && cube.status !== 'connected' && <span className="hint">{tl`Conecte um Smart Cube em Dispositivos para compartilhar.`}</span>}</div>
    <div className="split"><div>
      <h3>{tl`Participantes`}</h3><table><tbody>{room.members.map((m) => <tr key={m.id}><td>{m.name}{m.id === r.me ? tl` (você)` : ''}{m.id === room.host ? ' ★' : ''}</td><td>{m.spectator ? tl`espectador` : tl`jogador`}</td><td>{m.sharing ? tl`cubo ao vivo` : ''}</td></tr>)}</tbody></table>
      <h3>{tl`Resultados`}</h3><table><tbody>{rounds.map((n) => <tr key={n}><td>R{n}</td><td>{rankResults(room.results.filter((x) => x.round === n)).map((x) => `${x.name} ${fmt(resultValue(x))}${x.pen === 2 ? '+' : ''}`).join(' · ')}</td></tr>)}</tbody></table>
      <h3>Chat</h3><div style={{ maxHeight: 160, overflow: 'auto' }}>{room.chat.map((m, i) => <div key={i}><span className="k">{m.name}:</span> {m.text}</div>)}</div>
      <div className="row" style={{ marginTop: 8 }}><input value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && msg) { r.chat(msg); setMsg(''); } }} placeholder={tl`Mensagem`} /></div></div>
    {usesSmartCube(room.event) && <div><h3>{tl`Cubos`}</h3>{Object.keys(r.cubes).length === 0 && <p className="hint">{tl`Nenhum participante compartilhando.`}</p>}
      {Object.entries(r.cubes).map(([id, fl]) => <div key={id} style={{ marginBottom: 12 }}><div className="row" style={{ justifyContent: 'space-between' }}><span className="k">{room.members.find((m) => m.id === id)?.name ?? id}</span><button className="btn" onClick={() => setZoom(zoom === id ? null : id)}>{zoom === id ? tl`reduzir` : tl`ampliar`}</button></div><CubeView facelets={fl ?? SOLVED} height={zoom === id ? 420 : 200} /></div>)}</div>}</div></>);
}
