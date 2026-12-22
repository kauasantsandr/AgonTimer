/** Multiplicador da duração das animações: 0 desliga. Quem decide é Ajustes, Aparência (hooks/useLook.ts); o CSS usa --mo. */
export const motion = (): number => { const m = typeof document === 'undefined' ? 'off' : document.documentElement.dataset.motion; return m === 'off' ? 0 : m === 'fast' ? 0.5 : 1; };
