import { useSyncExternalStore } from 'react';
/** A mesma condição do CSS em que a sessão vira gaveta e os widgets, uma folha embaixo. */
const Q = '(max-width:960px),(max-height:560px)';
export const isNarrow = () => matchMedia(Q).matches;
const useMedia = (q: string) => useSyncExternalStore((f) => { const m = matchMedia(q); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, () => matchMedia(q).matches);
export const useNarrow = () => useMedia(Q);
/** Tela de celular: o CSS define sozinho o tamanho do tempo e do cubo. Um tablet é `narrow`, mas não `phone`. */
export const usePhone = () => useMedia('(max-width:700px),(max-height:560px)');
/** Celular ou tablet sem mouse: os ajustes de teclado não servem. */
export const useTouch = () => useMedia('(pointer:coarse) and (max-width:960px),(pointer:coarse) and (max-height:560px)');
