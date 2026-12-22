import { useSyncExternalStore } from 'react';
import { VERSION } from '../version';
import { pwa } from '../lib/pwa';
/** Instalação como aplicativo e uso sem internet. */
export function AppTab() {
  const s = useSyncExternalStore(pwa.subscribe, pwa.get);
  return (<>
    <h3>Instalar</h3>
    {s.installed ? <p>O CUBING está aberto como aplicativo.</p> : s.canInstall ? <><p className="k">Abre em janela própria, com ícone, no computador ou no celular.</p><button className="btn primary" onClick={() => void pwa.install()}>Instalar o CUBING</button></>
      : <p className="k">Use a opção de instalar do navegador: no Chrome e no Edge, no menu ou na barra de endereço; no iPhone, Compartilhar e "Adicionar à Tela de Início". Os solves são os mesmos do navegador em que você instalar.</p>}
    <h3>Sem internet</h3>
    <p className="k">{s.offline ? 'Pronto: o timer, os scrambles e as estatísticas funcionam sem internet. O Online Battle precisa de conexão.' : 'Ainda não está pronto para usar sem internet. Abra o site publicado uma vez, com conexão, e espere alguns segundos.'}</p>
    <h3>Versão</h3><p className="mono">CUBING v{VERSION}</p>
    <p className="k"><a className="link" href="/privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a> · <a className="link" href="/termos.html" target="_blank" rel="noopener">Termos de Serviço</a></p>
  </>);
}
