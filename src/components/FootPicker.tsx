import { tl } from '../lib/i18n';
import { useApp } from '../store/AppStore';
import { FOOT_MAX, cleanFoot, footChoices } from '../lib/foot';
/** Escolhe o que aparece no rodapé do Timer no celular, até FOOT_MAX linhas. */
export function FootPicker() {
  const { set, eff, patchSettings } = useApp(), now = cleanFoot(set.foot), full = now.length >= FOOT_MAX, save = (foot: string[] | undefined) => patchSettings({ foot });
  return (<div className="avg-pick">
    <div className="row tight" role="group" aria-label={tl`Resumo na tela do Timer`}>{footChoices(eff.avgs, now).map((x) => { const on = now.includes(x.id); return <button type="button" key={x.id} className={on ? 'tag on' : 'tag'} title={x.about} aria-pressed={on} disabled={!on && full} onClick={() => save(cleanFoot(on ? now.filter((y) => y !== x.id) : [...now, x.id]))}>{x.label}</button>; })}</div>
    <div className="row between"><span className="k" role="status">{tl`${now.length} de ${FOOT_MAX} linhas`}</span>{set.foot && <button className="link" onClick={() => save(undefined)}>{tl`Voltar ao padrão`}</button>}</div>
  </div>);
}
