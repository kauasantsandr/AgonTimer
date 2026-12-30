import { tl } from '../lib/i18n';
import { useState } from 'react';
import { advertisementsEnabled, flagsUrl } from '../services/gan/cube';
import type { NeedsFlag } from '../services/gan/bluetooth';
/** Endereço de uma flag, com botão de copiar: o navegador não deixa um site abrir endereços chrome:// por link. */
function FlagUrl({ url }: { url: string }) {
  const [copied, setCopied] = useState<boolean | null>(null);
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); } catch { setCopied(false); } };
  return (<><div className="flagurl"><input readOnly value={url} aria-label={tl`Endereço da configuração`} onFocus={(e) => e.currentTarget.select()} /><button className="btn" onClick={copy}>{copied ? tl`Copiado` : tl`Copiar`}</button></div>
    {copied === false && <div className="k">{tl`Não deu para copiar automaticamente: selecione o endereço e copie.`}</div>}</>);
}
/** Passo a passo da flag que falta: a que dá o MAC do Smart Cube ou, no Brave, a que liga o Bluetooth dos sites. `cube`: quem está conectando é o Smart Cube. */
export function FlagHelp({ kind, cube, compact }: { kind: Exclude<NeedsFlag, false>; cube?: boolean; compact?: boolean }) {
  if (kind === 'bluetooth') return (<div className="flaghelp">
    <b>{tl`O Brave vem com o Bluetooth dos sites desligado. Ative-o uma vez para conectar.`}</b>
    <ol>
      <li>{tl`Copie o endereço abaixo e cole na barra de endereço de uma nova aba.`}<FlagUrl url={flagsUrl(undefined, 'brave-web-bluetooth-api')} /></li>
      <li>{tl`Em`} <i>Web Bluetooth API</i>{tl`, escolha`} <b>Enabled</b>.</li>
      {/* sem a segunda flag, o cubo pararia no passo seguinte, pedindo-a: melhor reiniciar o navegador uma vez só */}
      {cube && !advertisementsEnabled() && <li>{tl`Para o Smart Cube, faça o mesmo com`} <i>Experimental Web Platform features</i>:<FlagUrl url={flagsUrl()} /></li>}
      <li>{tl`Clique em`} <b>Relaunch</b> {tl`(reiniciar) e conecte de novo.`}</li>
    </ol>
  </div>);
  return (<div className="flaghelp">
    <b>{tl`Ative um recurso do navegador para conectar o Smart Cube`}</b>
    <ol>
      <li>{tl`Copie o endereço abaixo e cole na barra de endereço de uma nova aba.`}</li>
      <li>{tl`Em`} <i>Experimental Web Platform features</i>{tl`, escolha`} <b>Enabled</b>.</li>
      <li>{tl`Clique em`} <b>Relaunch</b> {tl`(reiniciar) e conecte o cubo de novo.`}</li>
    </ol>
    <FlagUrl url={flagsUrl()} />
    {!compact && <p className="k">{tl`É feito uma vez só neste navegador. O GAN Smart Timer não precisa disso.`}</p>}
  </div>);
}
