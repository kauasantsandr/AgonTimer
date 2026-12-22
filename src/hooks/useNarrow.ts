import { useSyncExternalStore } from 'react';
/** A mesma condição do CSS em que a sessão vira gaveta e os widgets, uma folha embaixo. */
const Q = '(max-width:960px),(max-height:560px)';
export const isNarrow = () => matchMedia(Q).matches;
export const useNarrow = () => useSyncExternalStore((f) => { const m = matchMedia(Q); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, isNarrow);
