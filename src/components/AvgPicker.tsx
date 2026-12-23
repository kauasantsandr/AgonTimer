import { tl } from '../lib/i18n';
import { useState } from 'react';
import { useApp } from '../store/AppStore';
import { AVG_CHOICES, AVG_MAX, AVG_MIN, avgLabel, cleanAvgs } from '../lib/averages';
/** Escolhe quais médias aparecem na tabela da sessão, nas estatísticas e nos widgets. */
export function AvgPicker() {
  const { eff, patchTimer } = useApp(), now = cleanAvgs(eff.avgs), [text, setText] = useState(''), n = Number(text);
  const ok = Number.isInteger(n) && n >= AVG_MIN && n <= AVG_MAX && !now.includes(n), save = (xs: number[]) => patchTimer({ avgs: cleanAvgs(xs) });
  return (<div className="avg-pick">
    <div className="row tight" role="group" aria-label={tl`Médias exibidas`}>{cleanAvgs([...AVG_CHOICES, ...now]).map((x) => { const on = now.includes(x); return <button type="button" key={x} className={on ? 'tag on' : 'tag'} aria-pressed={on} onClick={() => save(on ? now.filter((y) => y !== x) : [...now, x])}>{avgLabel(x)}</button>; })}</div>
    <form className="row" onSubmit={(e) => { e.preventDefault(); if (ok) { save([...now, n]); setText(''); } }}><label className="k inline">{tl`Outro tamanho`} <input className="num" inputMode="numeric" placeholder="75" value={text} onChange={(e) => setText(e.target.value)} /></label><button className="btn" disabled={!ok}>{tl`Adicionar`}</button></form>
  </div>);
}
