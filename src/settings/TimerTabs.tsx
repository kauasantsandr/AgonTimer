import { tl } from '../lib/i18n';
import { useApp } from '../store/AppStore';
import { DEFAULTS, SCR_SIZE, scopeOf, type ScopedKey } from '../lib/scope';
import type { Settings } from '../types';
import { MethodOptions, SourceOptions } from '../timer/MethodOptions';
import { PARTS, isHidden, preset, presetOf } from '../timer/hide';
import { WIDGETS } from '../widgets/registry';
import { methodOf, sourceOf, type Method, type TimeSource } from '../timer/mode';
import { usesSmartCube } from '../services/scrambles';
import { sound, speak } from '../lib/sound';
import { AvgPicker } from '../components/AvgPicker';
import { AVG_CHOICES, avgLabel, cleanAvgs, cleanHist } from '../lib/averages';
import { MAX_PHASES, cleanPhases } from '../lib/phases';
import { FootPicker } from '../components/FootPicker';
import { useNarrow } from '../hooks/useNarrow';
import { Check, Num, Row, Slider } from './parts';
/** Onde o ajuste vale e como mudar isso. A chave remonta o campo numérico quando o valor em uso troca junto. */
function useScope() {
  const a = useApp();
  return (key: ScopedKey) => ({ scope: scopeOf(a.session, key), onScope: (s: 'global' | 'session') => a.setScope(key, s) });
}
/** As duas colunas de média do histórico. Escolher a que já está na outra troca as duas de lugar. */
function HistAvgs() {
  const { set, eff, patchSettings } = useApp(), [a, b] = cleanHist(set.histAvgs), opts = cleanAvgs([...AVG_CHOICES, ...cleanAvgs(eff.avgs), a, b]), save = (x: number, y: number) => patchSettings({ histAvgs: [x, y] });
  const pick = (label: string, v: number, onChange: (v: number) => void) => <select aria-label={label} value={v} onChange={(e) => onChange(+e.target.value)}>{opts.map((n) => <option key={n} value={n}>{avgLabel(n)}</option>)}</select>;
  return (<div className="look-row" role="group" aria-label={tl`Médias do histórico`}><div className="cfg-name"><span>{tl`Médias do histórico`}</span><small>{tl`As duas colunas ao lado do tempo, em todas as sessões. No 6x6 e no 7x7, a Mo3 entra na frente.`}</small></div>
    <div className="row tight">{pick(tl`Primeira média do histórico`, a, (v) => save(v, v === b ? a : b))}{pick(tl`Segunda média do histórico`, b, (v) => save(v === a ? b : a, v))}</div></div>);
}
const Toggle = ({ on, label, onChange }: { on: boolean; label: string; onChange(v: boolean): void }) => <input type="checkbox" role="switch" aria-label={label} checked={on} onChange={(e) => onChange(e.target.checked)} />;
export function TimerTab() {
  const a = useApp(), { session: s, eff, set } = a, at = useScope(), p = a.patchTimer, trainable = usesSmartCube(s.event);
  const method = methodOf(s, set, trainable), source = sourceOf(s, set), own = s.method != null, ownClock = s.clock != null;
  const small = useNarrow(), alert = eff.inspAlert ?? DEFAULTS.inspAlert, inspS = eff.inspS ?? DEFAULTS.inspS;
  return (<>
    <h3>{tl`Medição`}</h3>
    <Row label={tl`Método`} note={tl`Trocar o método na tela do Timer vale só para a sessão.`} scope={own ? 'session' : 'global'} onScope={(x) => a.setTiming({ method: x === 'session' ? method : undefined })}>
      <select aria-label={tl`Método`} value={own ? method : set.entry ?? 'keys'} onChange={(e) => { const v = e.target.value as Method; if (own) a.setTiming({ method: v }); else a.patchSettings({ entry: v }); }}><MethodOptions event={own ? s.event : undefined} /></select></Row>
    {(own ? method : set.entry) === 'cube' && <Row label={tl`Fonte do tempo`} note={tl`Quem mede no método Smart Cube.`} scope={ownClock ? 'session' : 'global'} onScope={(x) => a.setTiming({ clock: x === 'session' ? source : undefined })}>
      <select aria-label={tl`Fonte do tempo`} value={ownClock ? source : set.clock ?? 'cube'} onChange={(e) => { const v = e.target.value as TimeSource; if (ownClock) a.setTiming({ clock: v }); else a.patchSettings({ clock: v }); }}><SourceOptions event={ownClock ? s.event : undefined} /></select></Row>}
    <Row label={tl`Tempo segurando para iniciar`} note={tl`Em milissegundos.`} {...at('hold')}><Num key={`${s.id}${eff.hold}`} label={tl`Tempo segurando para iniciar`} value={eff.hold} min={0} max={1500} step={50} onSave={(hold) => p({ hold })} /></Row>
    <Row label={tl`Fases da solve`} note={tl`Multi-Phase: cada toque ou tecla marca o fim de uma fase, e o último para o tempo. Nos timers externos, quem para é o aparelho. Não vale quando o Smart Cube mede o tempo.`} {...at('phases')}><select aria-label={tl`Fases da solve`} value={cleanPhases(eff.phases)} onChange={(e) => p({ phases: +e.target.value })}>{Array.from({ length: MAX_PHASES }, (_, i) => <option key={i} value={i + 1}>{i ? tl`${i + 1} fases` : tl`Sem fases`}</option>)}</select></Row>
    <h3>{tl`Scramble`}</h3>
    <Row label={tl`Tamanho do scramble`} note={tl`Vale para os scrambles de todas as modalidades, gerados ou inseridos.`} {...at('scrSize')}><Slider bare label={tl`Tamanho do scramble`} value={eff.scrSize ?? DEFAULTS.scrSize} {...SCR_SIZE} def={DEFAULTS.scrSize} unit="%" onSave={(scrSize) => p({ scrSize })} /></Row>
    <p className="scr sample" aria-hidden="true">R U2 F' L D</p>
    <h3>{tl`Inspeção`}</h3>
    <Row label={tl`Inspeção antes da solve`} note={tl`Passar do limite vale +2; mais de 2 segundos além dele, DNF. Não vale no Blind nem quando o Smart Cube mede o tempo.`} {...at('inspOn')}><Toggle label={tl`Inspeção antes da solve`} on={!!eff.inspOn} onChange={(inspOn) => p({ inspOn })} /></Row>
    {eff.inspOn && <><Row label={tl`Duração`} note={tl`Em segundos.`} {...at('inspS')}><Num key={`${s.id}${inspS}`} label={tl`Duração da inspeção`} value={inspS} min={3} max={60} step={1} onSave={(v) => p({ inspS: v })} /></Row>
      <Row label={tl`Aviso aos 8 e 12 segundos`} {...at('inspAlert')}><select aria-label={tl`Aviso da inspeção`} value={alert} onChange={(e) => { const v = e.target.value as NonNullable<Settings['inspAlert']>; p({ inspAlert: v }); if (v === 'voice') speak(tl`8 segundos`); else if (v === 'beep') sound.alert(1); }}><option value="beep">{tl`Bipe`}</option><option value="off">{tl`Nenhum`}</option><option value="voice">{tl`Voz`}</option></select></Row></>}
    <h3>{tl`Médias`}</h3>
    <Row label={tl`Médias exibidas`} note={tl`Na tabela da sessão, nas estatísticas e nos widgets. O FMC e o Multi-Blind têm as próprias.`} {...at('avgs')}>{null}</Row><AvgPicker />
    <HistAvgs />
    {small && <><h3>{tl`Resumo na tela do Timer`}</h3><p className="k">{tl`Até 5 linhas, no canto de baixo da tela do Timer. Solves conta a sessão atual; Total, todas as sessões.`}</p><FootPicker /></>}
    <h3>{tl`Sons e recordes`}</h3>
    <Row label={tl`Sons do timer`} note={tl`Ao iniciar, ao parar e ao bater recorde.`} {...at('sounds')}><Toggle label={tl`Sons do timer`} on={!!eff.sounds} onChange={(sounds) => { p({ sounds }); if (sounds) sound.start(); }} /></Row>
    <Row label={tl`Aviso de recorde pessoal`} note={tl`Single, Ao5 e Ao12, contando todas as sessões da modalidade.`} {...at('pb')}><Toggle label={tl`Aviso de recorde pessoal`} on={eff.pb !== false} onChange={(pb) => p({ pb })} /></Row>
  </>);
}
const ITEMS = [...PARTS, ...WIDGETS.map((w) => ({ id: 'w:' + w.id, label: `Widget ${w.title}` }))], IDS = ITEMS.map((x) => x.id);
/** Na tela pequena, os widgets já ficam fechados durante a solve: só o desenho do scramble, que está no rodapé, segue a escolha. */
const SMALL: Record<string, string> = { session: tl`Resumo no rodapé`, 'w:cube': tl`Desenho do scramble` };
export function SolvingTab() {
  const { eff, set, patchSettings, patchTimer: p } = useApp(), at = useScope(), now = presetOf(eff, IDS), small = useNarrow(), items = small ? ITEMS.filter((x) => !x.id.startsWith('w:') || x.id in SMALL).map((x) => ({ ...x, label: SMALL[x.id] ?? x.label })) : ITEMS;
  const flip = (id: string, hide: boolean) => p({ hide: { ...Object.fromEntries(IDS.map((x) => [x, isHidden(eff, x)])), [id]: hide } });
  return (<>
    <h3>Smart Cube</h3>
    <Check label={tl`Cubo 3D no centro do timer`} note={tl`Quando o cubo está conectado. Vale para todas as sessões.`} on={set.cubeStage !== false} onChange={(cubeStage) => patchSettings({ cubeStage })} />
    <Check label={tl`Na solve, só o cubo, o tempo e o TPS`} note={tl`No método Smart Cube, no lugar das escolhas abaixo.`} on={set.cubeFocus !== false} onChange={(cubeFocus) => patchSettings({ cubeFocus })} />
    <Check label={tl`Previsão experimental de rotação`} note={tl`Na reconstrução e no GIF de solves sem giroscópio, tenta adivinhar como você virou o cubo. É só visual e pode errar; sem confiança suficiente, mostra a cruz embaixo.`} on={!!set.guessRot} onChange={(guessRot) => patchSettings({ guessRot })} />
    <h3>{tl`Tela durante a solve`}</h3>
    <Row label={tl`Tempo correndo`} note={tl`O tempo gravado é sempre completo.`} {...at('upd')}><select aria-label={tl`Tempo correndo`} value={eff.upd ?? 'cs'} onChange={(e) => p({ upd: e.target.value as Settings['upd'] })}><option value="cs">{tl`Centésimos`}</option><option value="ds">{tl`Décimos`}</option><option value="s">{tl`Segundos`}</option><option value="off">{tl`Escondido`}</option></select></Row>
    <Row label={tl`O que esconder`} note={tl`Marque o que some da tela enquanto o tempo corre. Tudo volta quando ele para.`} {...at('hide')}>
      <div className="seg small" role="group" aria-label={tl`Escolhas prontas`}>{([['none', tl`Nada`], ['default', tl`Padrão`], ['focus', tl`Modo foco`]] as const).map(([id, l]) => <button key={id} className={now === id ? 'on' : ''} aria-pressed={now === id} onClick={() => p({ hide: preset(id, IDS) })}>{l}</button>)}</div></Row>
    <ul className="cfg-hide">{items.map((x) => <li key={x.id}><label><input type="checkbox" checked={isHidden(eff, x.id)} onChange={(e) => flip(x.id, e.target.checked)} />{x.label}</label></li>)}</ul>
    {!small && <p className="k">{tl`Giros e TPS em tempo real ficam no widget Solve ao vivo, no método Smart Cube.`}</p>}
  </>);
}
