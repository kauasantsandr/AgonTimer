import type { useSmartCube } from '../hooks/useSmartCube';
import type { useSmartTimer } from '../hooks/useSmartTimer';
import type { Training } from '../hooks/useTraining';
import { CubeView } from '../cube/CubeView';
import { SOLVED } from '../cube/facelets';
import { fmt } from '../lib/format';
import { FlagHelp } from '../components/FlagHelp';
const DEV = [
  ['GAN356 i Carry S', 'Cubo', 'Testado em hardware'], ['GAN356 i Carry, i 3 (Gen2), i Carry 2 (Gen3)', 'Cubo', 'Listados pela biblioteca; sem teste em hardware'],
  ['GAN356 i4', 'Cubo', 'Testado em hardware (conexão, giroscópio)'], ['GAN16 ui Max', 'Cubo', 'NÃO listado pela biblioteca; requer teste'],
  ['GAN Smart Timer', 'Timer', 'Testado em hardware'], ['GAN Halo Smart Timer', 'Timer', 'Testado em hardware'],
];
const SYNC = { none: '', syncing: 'sincronizando…', synced: 'sincronizado', diverged: 'divergência corrigida', missed: 'movimentos perdidos: ressincronizando' };
const PHASE: Record<string, string> = { disconnected: '—', idle: 'livre', hands_on: 'mãos no timer', hands_off: 'mãos removidas', get_set: 'pronto', running: 'cronometrando', stopped: 'parado' };
const PH: Record<string, string> = { idle: 'sem scramble', scrambling: 'executando scramble', ready: 'pronto para resolver', solving: 'resolvendo', solved: 'solve detectado' };
type C = ReturnType<typeof useSmartCube>; type T = ReturnType<typeof useSmartTimer>;
export function DevicesView({ cube, timer, training }: { cube: C; timer: T; training: Training }) {
  const bt = !!navigator.bluetooth, on = cube.status === 'connected', st = cube.stats;
  return (<><h2>Dispositivos</h2><p className="sub">Conexões reais via Web Bluetooth. A tabela abaixo mostra a compatibilidade de cada aparelho.</p>
    <div className="row" style={{ marginBottom: 14 }}><span className="tag">Web Bluetooth: {bt ? 'disponível' : 'indisponível neste navegador'}</span></div>
    <div className="split"><div>
      <h3>Smart Cube</h3>
      <div className="row"><span className="tag">{cube.status === 'connecting' ? 'conectando…' : on ? 'conectado' : 'desconectado'}{cube.name ? ' · ' + cube.name : ''}{cube.battery != null ? ` · bateria ${cube.battery}%` : ''}</span>
        {on && SYNC[cube.sync] && <span className="tag" style={cube.sync === 'missed' ? { color: 'var(--warn)' } : undefined}>{SYNC[cube.sync]}</span>}
        {on ? <button className="btn" onClick={cube.disconnect}>Desconectar</button> : <button className="btn" disabled={!bt || cube.status === 'connecting'} onClick={cube.connect}>{cube.lost ? 'Reconectar cubo' : 'Buscar Smart Cube'}</button>}</div>
      {cube.lost && <div className="note">O cubo desconectou inesperadamente. O navegador exige escolher o dispositivo novamente; o treino foi pausado.</div>}
      {cube.needsFlag ? <FlagHelp /> : cube.error && <div className="note">{cube.error}</div>}
      {on && <div className="row" style={{ marginTop: 10 }}><button className="btn" onClick={cube.resync}>Sincronizar com o cubo</button>
        <button className="btn" onClick={() => { if (confirm('Usar somente com o cubo fisicamente resolvido. Isso redefine o estado interno do cubo para resolvido. Continuar?')) cube.markSolved(); }}>Marcar como resolvido</button></div>}
      {on && <p className="k" style={{ marginTop: 10 }}>Últimos movimentos: {cube.moves.slice(-14).map((m) => m.move).join(' ') || '—'}<br />
        {st.moves} recebidos · {st.duplicates} duplicados ignorados · {st.stale} fora de ordem · {st.missed} perdidos · {st.divergences} divergências corrigidas</p>}
      {on && <p className="k">Treino: {PH[training.phase]}{training.phase === 'scrambling' && training.tokens.length ? ` (${training.progress}/${training.tokens.length})` : ''}</p>}
      <h3>Smart Timer</h3>
      <div className="row"><span className="tag">{timer.status === 'connecting' ? 'conectando…' : timer.status === 'connected' ? 'conectado' : 'desconectado'}{timer.status === 'connected' ? ' · ' + (timer.reading ? PHASE[timer.view.phase] : 'leitura parada') : ''}{timer.view.ms != null && timer.status === 'connected' ? ' · último ' + fmt(timer.view.ms) : ''}</span>
        {timer.status === 'connected' ? <button className="btn" onClick={timer.disconnect}>Desconectar</button> : <button className="btn" disabled={!bt || timer.status === 'connecting'} onClick={timer.connect}>{timer.lost ? 'Reconectar timer' : 'Buscar Smart Timer'}</button>}</div>
      {timer.lost && <div className="note">O timer desconectou inesperadamente. Reconecte para continuar registrando tempos.</div>}
      {timer.error && <div className="note">{timer.error}</div>}
      {timer.warning && <div className="note">{timer.warning}</div>}
      {timer.invalid > 0 && <p className="k">{timer.invalid} {timer.invalid === 1 ? 'pacote inválido ignorado' : 'pacotes inválidos ignorados'}</p>}
      <p className="hint">No método Smart Timer (ou como fonte do tempo do Smart Cube), o tempo medido pelo timer é gravado automaticamente na sessão atual, uma única vez por resolução.</p>
      <table style={{ marginTop: 16 }}><thead><tr><th>Dispositivo</th><th>Tipo</th><th>Compatibilidade</th></tr></thead><tbody>{DEV.map((d) => <tr key={d[0]}><td>{d[0]}</td><td>{d[1]}</td><td>{d[2]}</td></tr>)}</tbody></table></div>
    <div><CubeView facelets={on ? cube.facelets : SOLVED} height={360} gyro={on} /><div className="hint">{on ? 'Cubo físico ao vivo' : 'Cubo demonstrativo (simulação): conecte um Smart Cube'}</div>
      {on && cube.gyroOn && <div className="row"><button className="btn" onClick={cube.calibrateGyro}>Calibrar giroscópio</button><span className="hint">Segure com o branco em cima e o verde na frente e clique.</span></div>}</div></div></>);
}
