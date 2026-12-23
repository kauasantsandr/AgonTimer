import { tl } from '../lib/i18n';
import { useState } from 'react';
import { flagsUrl } from '../services/gan/cube';
/**
 * Passo a passo para ativar a flag que o Smart Cube exige (o navegador só dá o MAC do cubo com ela).
 * O navegador não deixa um site abrir endereços chrome:// por link, por isso a pessoa copia e cola.
 */
export function FlagHelp({ compact }: { compact?: boolean }) {
  const url = flagsUrl(); const [copied, setCopied] = useState<boolean | null>(null);
  const copy = async () => { try { await navigator.clipboard.writeText(url); setCopied(true); } catch { setCopied(false); } };
  return (<div className="flaghelp">
    <b>{tl`Ative um recurso do navegador para conectar o Smart Cube`}</b>
    <ol>
      <li>{tl`Copie o endereço abaixo e cole na barra de endereço de uma nova aba.`}</li>
      <li>{tl`Em`} <i>Experimental Web Platform features</i>{tl`, escolha`} <b>Enabled</b>.</li>
      <li>{tl`Clique em`} <b>Relaunch</b> {tl`(reiniciar) e conecte o cubo de novo.`}</li>
    </ol>
    <div className="flagurl"><input readOnly value={url} aria-label={tl`Endereço da configuração`} onFocus={(e) => e.currentTarget.select()} /><button className="btn" onClick={copy}>{copied ? tl`Copiado` : tl`Copiar`}</button></div>
    {copied === false && <div className="k">{tl`Não deu para copiar automaticamente: selecione o endereço e copie.`}</div>}
    {!compact && <p className="k">{tl`É feito uma vez só neste navegador. O GAN Smart Timer não precisa disso.`}</p>}
  </div>);
}
