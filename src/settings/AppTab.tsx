import { LANG, LANGS, setLang, tl } from '../lib/i18n';
import { useSyncExternalStore } from 'react';
import { VERSION } from '../version';
import { BATTLES } from '../lib/features';
import { pwa } from '../lib/pwa';
/** Idioma, instalação como aplicativo e uso sem internet. */
export function AppTab() {
  const s = useSyncExternalStore(pwa.subscribe, pwa.get);
  return (<>
    <h3>{tl`Idioma`}</h3>
    <div className="seg" role="group" aria-label={tl`Idioma`}>{LANGS.map((l) => <button key={l.id} type="button" lang={l.id} className={LANG === l.id ? 'on' : ''} aria-pressed={LANG === l.id} onClick={() => { if (l.id !== LANG) setLang(l.id ); }}>{l.label}</button>)}</div>
    <p className="k">{tl`A página recarrega ao trocar. Cubos e timers conectados precisam ser conectados de novo.`}</p>
    <h3>{tl`Instalar`}</h3>
    {s.installed ? <p>{tl`O AgonTimer está aberto como aplicativo.`}</p> : s.canInstall ? <><p className="k">{tl`Abre em janela própria, com ícone, no computador ou no celular.`}</p><button className="btn primary" onClick={() => void pwa.install()}>{tl`Instalar o AgonTimer`}</button></>
      : <p className="k">{tl`Use a opção de instalar do navegador: no Chrome e no Edge, no menu ou na barra de endereço; no iPhone, Compartilhar e "Adicionar à Tela de Início". Os solves são os mesmos do navegador em que você instalar.`}</p>}
    <h3>{tl`Sem internet`}</h3>
    <p className="k">{s.offline ? tl`Pronto: o timer, os scrambles e as estatísticas funcionam sem internet.${BATTLES ? tl` O Online Battle precisa de conexão.` : ''}` : tl`Ainda não está pronto para usar sem internet. Abra o site publicado uma vez, com conexão, e espere alguns segundos.`}</p>
    <h3>{tl`Versão`}</h3><p className="mono">AgonTimer v{VERSION}</p>
    <p className="k"><a className="link" href="/privacidade.html" target="_blank" rel="noopener">{tl`Política de Privacidade`}</a> · <a className="link" href="/termos.html" target="_blank" rel="noopener">{tl`Termos de Serviço`}</a></p>
  </>);
}
