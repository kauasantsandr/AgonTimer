import { tl } from '../lib/i18n';
import { useApp } from '../store/AppStore';
import { metric } from '../lib/result';
import { pbList, pbSoundOf } from '../lib/records';
import { AVG_CHOICES, avgLabel, cleanAvgs } from '../lib/averages';
import { celebrate, type PbFx } from '../lib/celebrate';
import { motion } from '../lib/motion';
import { playRecord, sound, type PbSound } from '../lib/sound';
import { Row, Toggle, useScope } from './parts';
const FX: [PbFx, string][] = [['off', tl`Nenhuma`], ['confetti', tl`Explosão de confetes`], ['rain', tl`Chuva de confetes`], ['fireworks', tl`Fogos de artifício`]];
const SOUNDS: [PbSound, string][] = [['off', tl`Nenhum`], ['classic', tl`Clássico`], ['fanfare', tl`Fanfarra`], ['arcade', tl`Videogame`]];
/** Recordes que avisam, como avisam, e os sons do timer. */
export function AlertsTab() {
  const { eff, session, patchTimer: p } = useApp(), at = useScope(), on = eff.pb !== false, now = pbList(eff.pbOf, metric(session.event)), fx = eff.pbFx ?? 'off', snd = pbSoundOf(eff);
  const flip = (n: number) => p({ pbOf: now.includes(n) ? now.filter((x) => x !== n) : [...now, n].sort((a, b) => a - b) });
  return (<>
    <h3>{tl`Recordes pessoais`}</h3>
    <Row label={tl`Avisar quando eu bater um recorde`} note={tl`Conta todas as sessões da modalidade.`} {...at('pb')}><Toggle label={tl`Avisar quando eu bater um recorde`} on={on} onChange={(pb) => p({ pb })} /></Row>
    {on && <>
      <Row label={tl`Quais recordes avisam`} note={tl`Só os marcados. Sem escolher, valem o single e as duas médias principais da modalidade.`} {...at('pbOf')}>{null}</Row>
      <div className="avg-pick"><div className="row tight" role="group" aria-label={tl`Quais recordes avisam`}>{[1, ...cleanAvgs([...AVG_CHOICES, ...cleanAvgs(eff.avgs), ...now])].map((n) => <button type="button" key={n} className={now.includes(n) ? 'tag on' : 'tag'} aria-pressed={now.includes(n)} onClick={() => flip(n)}>{n === 1 ? 'Single' : avgLabel(n)}</button>)}</div>
        {!now.length && <p className="k" role="status">{tl`Nenhum marcado: nada será avisado.`}</p>}</div>
      <Row label={tl`Animação`} note={motion() ? tl`Some sozinha, ou assim que você começa outra solve.` : tl`As animações estão desligadas em Aparência, então esta também não aparece.`} {...at('pbFx')}>
        <div className="row tight"><select aria-label={tl`Animação do recorde`} value={fx} onChange={(e) => { const v = e.target.value as PbFx; p({ pbFx: v }); celebrate(v); }}>{FX.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>{fx !== 'off' && <button className="btn" onClick={() => celebrate(fx)}>{tl`Testar`}</button>}</div></Row>
      <Row label={tl`Som`} {...at('pbSound')}>
        <div className="row tight"><select aria-label={tl`Som do recorde`} value={snd} onChange={(e) => { const v = e.target.value as PbSound; p({ pbSound: v }); playRecord(v); }}>{SOUNDS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>{snd !== 'off' && <button className="btn" onClick={() => playRecord(snd)}>{tl`Testar`}</button>}</div></Row></>}
    <h3>{tl`Sons`}</h3>
    <Row label={tl`Sons do timer`} note={tl`Ao iniciar e ao parar.`} {...at('sounds')}><Toggle label={tl`Sons do timer`} on={!!eff.sounds} onChange={(sounds) => { p({ sounds, ...(eff.pbSound ? {} : { pbSound: snd }) }); if (sounds) sound.start(); }} /></Row>
    <p className="k">{tl`O aviso dos 8 e 12 segundos da inspeção fica em Tempo e inspeção.`}</p>
  </>);
}
