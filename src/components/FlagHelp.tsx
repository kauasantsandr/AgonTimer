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
    <b>Ative um recurso do navegador para conectar o Smart Cube</b>
    <ol>
      <li>Copie o endereço abaixo e cole na barra de endereço de uma nova aba.</li>
      <li>Em <i>Experimental Web Platform features</i>, escolha <b>Enabled</b>.</li>
      <li>Clique em <b>Relaunch</b> (reiniciar) e conecte o cubo de novo.</li>
    </ol>
    <div className="flagurl"><input readOnly value={url} aria-label="Endereço da configuração" onFocus={(e) => e.currentTarget.select()} /><button className="btn" onClick={copy}>{copied ? 'Copiado' : 'Copiar'}</button></div>
    {copied === false && <div className="k">Não deu para copiar automaticamente: selecione o endereço e copie.</div>}
    {!compact && <p className="k">É feito uma vez só neste navegador. O GAN Smart Timer não precisa disso.</p>}
  </div>);
}
