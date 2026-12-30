import { tl } from '../lib/i18n';
import type { useSmartCube } from '../hooks/useSmartCube';
import type { useSmartTimer } from '../hooks/useSmartTimer';
import type { useCableTimer } from '../hooks/useCableTimer';
import type { Training } from '../hooks/useTraining';
import { CubeView } from '../cube/CubeView';
import { SOLVED } from '../cube/facelets';
import { fmt } from '../lib/format';
import { FlagHelp } from '../components/FlagHelp';
const DEV = [
  ['GAN356 i Carry S', tl`Cubo`, tl`Testado em hardware`], [tl`GAN356 i Carry, i 3 (Gen2), i Carry 2 (Gen3)`, tl`Cubo`, tl`Listados pela biblioteca; sem teste em hardware`],
  ['GAN356 i4', tl`Cubo`, tl`Testado em hardware (conexão, giroscópio)`], ['GAN16 ui Max', tl`Cubo`, tl`Testado em hardware`],
  ['GAN Smart Timer', 'Timer', tl`Testado em hardware`], ['GAN Halo Smart Timer', 'Timer', tl`Testado em hardware`],
  [tl`QiYi Smart Timer e adaptador QiYi`, 'Timer', tl`Conferido com aparelho simulado; sem teste em hardware`],
  [tl`Timers com cabo P2 no padrão Stackmat (Speed Stacks, QiYi Timer e compatíveis)`, 'Timer', tl`Leitura conferida com sinal simulado; sem teste em hardware`], [tl`Timer da MoYu com cabo`, 'Timer', tl`Leitura conferida com sinal simulado; sem teste em hardware`],
];
const SYNC = { none: '', syncing: tl`sincronizando…`, synced: tl`sincronizado`, diverged: tl`divergência corrigida`, missed: tl`movimentos perdidos: ressincronizando` };
const PHASE: Record<string, string> = { disconnected: '—', idle: tl`livre`, hands_on: tl`mãos no timer`, hands_off: tl`mãos removidas`, get_set: tl`pronto`, running: tl`cronometrando`, stopped: tl`parado` };
const PH: Record<string, string> = { idle: tl`sem scramble`, scrambling: tl`executando scramble`, ready: tl`pronto para resolver`, solving: tl`resolvendo`, solved: tl`solve detectado` };
type C = ReturnType<typeof useSmartCube>; type T = ReturnType<typeof useSmartTimer>; type K = ReturnType<typeof useCableTimer>;
export function DevicesView({ cube, timer, cable, training }: { cube: C; timer: T; cable: K; training: Training }) {
  const bt = !!navigator.bluetooth, on = cube.status === 'connected', st = cube.stats;
  return (<div><h2>{tl`Dispositivos`}</h2><p className="sub">{bt ? tl`Conecte por Bluetooth, direto do navegador.` : tl`Este navegador não tem Web Bluetooth. Use Chrome ou Edge no computador ou no Android.`}</p>
    <div className="dev-cards"><section className="card">
      <h3>Smart Cube</h3>
      <div className="row"><span className="tag">{cube.status === 'connecting' ? tl`conectando…` : on ? tl`conectado` : tl`desconectado`}{cube.name ? ' · ' + cube.name : ''}{cube.battery != null ? tl` · bateria ${cube.battery}%` : ''}</span>
        {on && SYNC[cube.sync] && <span className="tag" style={cube.sync === 'missed' ? { color: 'var(--warn)' } : undefined}>{SYNC[cube.sync]}</span>}
        {on ? <button className="btn" onClick={cube.disconnect}>{tl`Desconectar`}</button> : <button className="btn" disabled={!bt || cube.status === 'connecting'} onClick={cube.connect}>{cube.lost ? tl`Reconectar cubo` : tl`Buscar Smart Cube`}</button>}</div>
      {cube.lost && <div className="note">{tl`O cubo desconectou inesperadamente. O navegador exige escolher o dispositivo novamente; o treino foi pausado.`}</div>}
      {cube.needsFlag ? <FlagHelp kind={cube.needsFlag} cube /> : cube.error && <div className="note">{cube.error}</div>}
      {on && <div className="row" style={{ marginTop: 10 }}><button className="btn" onClick={cube.resync}>{tl`Sincronizar com o cubo`}</button>
        <button className="btn" onClick={() => { if (confirm(tl`Usar somente com o cubo fisicamente resolvido. Isso redefine o estado interno do cubo para resolvido. Continuar?`)) cube.markSolved(); }}>{tl`Marcar como resolvido`}</button></div>}
      {on && <p className="k" style={{ marginTop: 10 }}>{tl`Últimos movimentos: ${cube.moves.slice(-14).map((m) => m.move).join(' ') || '—'}`}<br />
        {tl`${st.moves} recebidos · ${st.duplicates} duplicados ignorados · ${st.stale} fora de ordem · ${st.missed} perdidos · ${st.divergences} divergências corrigidas`}</p>}
      {on && <p className="k">{tl`Treino: ${PH[training.phase]}${training.phase === 'scrambling' && training.tokens.length ? ` (${training.progress}/${training.tokens.length})` : ''}`}</p>}
      </section><section className="card"><h3>Smart Timer</h3>
      <div className="row"><span className="tag">{timer.status === 'connecting' ? tl`conectando…` : timer.status === 'connected' ? tl`conectado` : tl`desconectado`}{timer.status === 'connected' ? ' · ' + (timer.reading ? PHASE[timer.view.phase] : tl`leitura parada`) : ''}{timer.view.ms != null && timer.status === 'connected' ? tl` · último ` + fmt(timer.view.ms) : ''}</span>
        {timer.status === 'connected' ? <button className="btn" onClick={timer.disconnect}>{tl`Desconectar`}</button> : <button className="btn" disabled={!bt || timer.status === 'connecting'} onClick={timer.connect}>{timer.lost ? tl`Reconectar timer` : tl`Buscar Smart Timer`}</button>}</div>
      {timer.lost && <div className="note">{tl`O timer desconectou inesperadamente. Reconecte para continuar registrando tempos.`}</div>}
      {timer.needsFlag ? <FlagHelp kind={timer.needsFlag} /> : timer.error && <div className="note">{timer.error}</div>}
      {timer.warning && <div className="note">{timer.warning}</div>}
      {timer.invalid > 0 && <p className="k">{timer.invalid} {timer.invalid === 1 ? tl`pacote inválido ignorado` : tl`pacotes inválidos ignorados`}</p>}
      <p className="hint">{tl`No método Smart Timer (ou como fonte do tempo do Smart Cube), o tempo medido pelo timer é gravado automaticamente na sessão atual, uma única vez por resolução.`}</p>
      </section><section className="card"><h3>{tl`Timer com cabo (P2)`}</h3>
      <div className="row"><span className="tag">{cable.status === 'connecting' ? tl`abrindo o microfone…` : cable.status !== 'connected' ? tl`desconectado` : cable.reading ? tl`recebendo · ${PHASE[cable.view.phase]}` : tl`ouvindo, sem sinal`}{cable.view.ms != null ? tl` · último ` + fmt(cable.view.ms) : ''}</span>
        {cable.status === 'connected' ? <button className="btn" onClick={cable.disconnect}>{tl`Desconectar`}</button> : <button className="btn" disabled={cable.status === 'connecting'} onClick={cable.connect}>{tl`Conectar pelo cabo`}</button>}</div>
      {cable.status === 'connected' && cable.inputs.length > 0 && <label className="opt col">{tl`Entrada de áudio`}<select value={cable.input} onChange={(e) => cable.pick(e.target.value)}>{cable.inputs.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></label>}
      {cable.lost && <div className="note">{tl`A entrada de áudio foi desligada. Conecte de novo.`}</div>}
      {cable.error && <div className="note">{cable.error}</div>}
      {cable.warning && <div className="note">{cable.warning}</div>}
      <p className="hint">{tl`Para timers da Speed Stacks, da MoYu e compatíveis: ligue o cabo na entrada de microfone. Em celulares e notebooks com uma entrada só, costuma ser preciso um adaptador USB com entrada de microfone. O som é lido só neste aparelho: não é gravado nem enviado.`}</p>
      </section>
    <section className="card"><CubeView facelets={on ? cube.facelets : SOLVED} height={220} gyro={on} /><p className="k">{on ? tl`Cubo físico ao vivo` : tl`Demonstração: conecte um Smart Cube para vê-lo aqui.`}</p>
      {on && cube.gyroOn && <><button className="btn" onClick={cube.calibrateGyro}>{tl`Calibrar giroscópio`}</button><p className="k">{tl`Segure com o branco em cima e o verde na frente e clique.`}</p></>}</section></div>
    <section className="card"><h3>{tl`Compatibilidade`}</h3><table><thead><tr><th>{tl`Dispositivo`}</th><th>{tl`Tipo`}</th><th>{tl`Compatibilidade`}</th></tr></thead><tbody>{DEV.map((d) => <tr key={d[0]}><td>{d[0]}</td><td>{d[1]}</td><td>{d[2]}</td></tr>)}</tbody></table></section></div>);
}
