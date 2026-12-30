import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
const all: (() => Promise<unknown>)[] = [];
/**
 * Componente cujo código só é baixado quando aparece, ou logo depois da abertura, por `warmViews`. `blank`: o que ocupa o lugar enquanto isso.
 * Não usa Suspense: um limite acima esconderia a tela inteira, e aqui só a parte que falta fica vazia.
 */
export function lazyView<P extends object>(load: () => Promise<ComponentType<P>>, blank?: (p: P) => ReactNode): ComponentType<P> {
  let C: ComponentType<P> | null = null, wait: Promise<unknown> | null = null;
  const get = () => (wait ??= load().then((x) => { C = x; }, (e) => { wait = null; throw e; })); all.push(get);
  return function Lazy(p: P) {
    const [, draw] = useState(0);
    useEffect(() => {
      if (C) return; let on = true, t: ReturnType<typeof setTimeout>;
      const go = () => { get().then(() => { if (on) draw(1); }, () => { if (on) t = setTimeout(go, 2000); }); }; go(); // sem rede: tenta de novo enquanto estiver na tela
      return () => { on = false; clearTimeout(t); };
    }, []);
    return C ? <C {...p} /> : blank?.(p) ?? null;
  };
}
/** Com a tela já pronta, baixa o resto aos poucos: abrir uma página continua instantâneo, e nada falta se a internet cair ou se sair versão nova. */
export function warmViews() {
  const idle = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 300)), left = [...all];
  const next = () => { const f = left.shift(); if (f) void f().catch(() => { /* tenta de novo quando a página abrir */ }).then(() => idle(next)); }; idle(next);
}
