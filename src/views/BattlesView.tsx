import { useState } from 'react';
import { useApp } from '../store/AppStore';
import { rankResults, resultValue, type BattleRound } from '../lib/battle';
import { generateScramble, usesSmartCube, EVENTS } from '../services/scrambles';
import { CubeView } from '../cube/CubeView';
import { SOLVED } from '../cube/facelets';
import { fmt, fmtSolve } from '../lib/format';
import type { useRoom } from '../hooks/useRoom';
import type { useSmartCube } from '../hooks/useSmartCube';
type R = ReturnType<typeof useRoom>; type C = ReturnType<typeof useSmartCube>;
export function BattlesView({ r, cube, battle, onPlay, onSubmit }: { r: R; cube: C; battle: BattleRound | null; onPlay(): void; onSubmit(): void }) {
  const a = useApp(); const [f, setF] = useState({ name: '', event: '333', mode: 'free', isPublic: true }); const [code, setCode] = useState(''); const [msg, setMsg] = useState(''); const [zoom, setZoom] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const newRound = async (event: string) => { setBusy(true); try { await r.setScramble(await generateScramble(event)); } catch { alert('Não foi possível gerar o scramble. Tente novamente.'); } finally { setBusy(false); } };
  if (r.status !== 'on') return (<><h2>Online Battle</h2><p className="sub">Salas em tempo real via Socket.IO.</p>
    <div className="row"><span className="tag">Servidor: {r.status === 'connecting' ? 'conectando…' : 'desconectado'} · {a.set.serverUrl}</span><button className="btn" onClick={r.connect}>Conectar</button></div>
    {r.error && <div className="note">{r.error}</div>}<p className="hint">Inicie o servidor com <code>npm run server</code>. A URL pode ser alterada em Perfil e ajustes.</p></>);
  if (!r.room) return (<><h2>Online Battle</h2><div className="row" style={{ marginBottom: 8 }}><span className="tag">Conectado{r.latency != null ? ` · ${r.latency} ms` : ''}</span><button className="btn" onClick={r.disconnect}>Desconectar</button></div>
    {r.error && <div className="note">{r.error}</div>}
    <h3>Criar sala</h3><div className="row"><input placeholder="Nome da sala" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      <select value={f.event} onChange={(e) => setF({ ...f, event: e.target.value })}>{EVENTS.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}</select>
      <select value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value })}>{[['single', 'Single'], ['bo3', 'Melhor de 3'], ['bo5', 'Melhor de 5'], ['ao5', 'Ao5'], ['ao12', 'Ao12'], ['free', 'Livre']].map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      <select value={f.isPublic ? 'p' : 'v'} onChange={(e) => setF({ ...f, isPublic: e.target.value === 'p' })}><option value="p">Pública</option><option value="v">Privada</option></select>
      <button className="btn" onClick={() => r.create(f)}>Criar</button></div>
    <h3>Entrar com código</h3><div className="row"><input placeholder="Código" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} style={{ width: 90 }} />
      <button className="btn" onClick={() => r.join(code, false)}>Entrar</button><button className="btn" onClick={() => r.join(code, true)}>Assistir</button></div>
    <h3>Salas públicas <button className="btn" onClick={r.refresh}>atualizar</button></h3>
    <table><tbody>{r.list.map((x) => <tr key={x.code}><td>{x.name}</td><td>{EVENTS.find((e) => e.id === x.event)?.label}</td><td>{x.mode}</td><td>{x.players} online</td><td><button className="btn" onClick={() => r.join(x.code, false)}>Entrar</button></td></tr>)}{!r.list.length && <tr><td className="k">Nenhuma sala pública. Clique em atualizar.</td></tr>}</tbody></table></>);
  const room = r.room, mine = room.members.find((m) => m.id === r.me), sharing = !!mine?.sharing;
  const rounds = [...new Set(room.results.map((x) => x.round))].sort((x, y) => y - x);
  return (<><h2>{room.name}</h2><div className="row" style={{ marginBottom: 12 }}><span className="tag">código {room.code}</span><span className="tag">{EVENTS.find((e) => e.id === room.event)?.label} · {room.mode}</span><span className="tag">{r.latency != null ? r.latency + ' ms' : '…'}</span>
    <button className="btn" onClick={r.leave}>Sair</button></div>
    {r.error && <div className="note">{r.error}</div>}
    <div className="scr" style={{ textAlign: 'left' }}>{room.scramble ? `Rodada ${room.round}: ${room.scramble}` : 'Aguardando o host iniciar a rodada.'}</div>
    <div className="row" style={{ marginBottom: 18 }}>
      {r.isHost && <button className="btn" disabled={busy} onClick={() => newRound(room.event)}>{busy ? 'gerando scramble…' : 'Nova rodada (scramble)'}</button>}
      {battle && (battle.sent ? <span className="tag">resultado enviado</span> : battle.solve ? <button className="btn" onClick={onSubmit}>Enviar {fmtSolve(battle.solve)}</button> : <button className="btn" onClick={onPlay}>Resolver no Timer</button>)}
      {!mine?.spectator && usesSmartCube(room.event) && <button className="btn" disabled={cube.status !== 'connected'} onClick={() => r.share(!sharing, cube.facelets)}>{sharing ? 'Parar de compartilhar cubo' : 'Compartilhar meu Smart Cube'}</button>}
      {usesSmartCube(room.event) && cube.status !== 'connected' && <span className="hint">Conecte um Smart Cube em Dispositivos para compartilhar.</span>}</div>
    <div className="split"><div>
      <h3>Participantes</h3><table><tbody>{room.members.map((m) => <tr key={m.id}><td>{m.name}{m.id === r.me ? ' (você)' : ''}{m.id === room.host ? ' ★' : ''}</td><td>{m.spectator ? 'espectador' : 'jogador'}</td><td>{m.sharing ? 'cubo ao vivo' : ''}</td></tr>)}</tbody></table>
      <h3>Resultados</h3><table><tbody>{rounds.map((n) => <tr key={n}><td>R{n}</td><td>{rankResults(room.results.filter((x) => x.round === n)).map((x) => `${x.name} ${fmt(resultValue(x))}${x.pen === 2 ? '+' : ''}`).join(' · ')}</td></tr>)}</tbody></table>
      <h3>Chat</h3><div style={{ maxHeight: 160, overflow: 'auto' }}>{room.chat.map((m, i) => <div key={i}><span className="k">{m.name}:</span> {m.text}</div>)}</div>
      <div className="row" style={{ marginTop: 8 }}><input value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && msg) { r.chat(msg); setMsg(''); } }} placeholder="Mensagem" /></div></div>
    {usesSmartCube(room.event) && <div><h3>Cubos</h3>{Object.keys(r.cubes).length === 0 && <p className="hint">Nenhum participante compartilhando.</p>}
      {Object.entries(r.cubes).map(([id, fl]) => <div key={id} style={{ marginBottom: 12 }}><div className="row" style={{ justifyContent: 'space-between' }}><span className="k">{room.members.find((m) => m.id === id)?.name ?? id}</span><button className="btn" onClick={() => setZoom(zoom === id ? null : id)}>{zoom === id ? 'reduzir' : 'ampliar'}</button></div><CubeView facelets={fl ?? SOLVED} height={zoom === id ? 420 : 200} /></div>)}</div>}</div></>);
}
