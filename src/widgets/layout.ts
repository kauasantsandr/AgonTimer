import type { WidgetState } from '../types';
/** Junta o que o usuário salvou com os widgets que existem: ignora ids desconhecidos ou repetidos e acrescenta os novos no fim, visíveis. */
export function mergeLayout(ids: string[], saved: unknown): WidgetState[] {
  const list = (Array.isArray(saved) ? saved : []).filter((w, i, all): w is WidgetState => !!w && ids.includes(w.id) && all.findIndex((x) => x?.id === w.id) === i).map((w) => ({ id: w.id, on: w.on !== false, open: w.open !== false }));
  return [...list, ...ids.filter((id) => !list.some((w) => w.id === id)).map((id) => ({ id, on: true, open: true }))];
}
/** Troca o widget de lugar com o vizinho; nas pontas, não muda nada. */
export function moveWidget(list: WidgetState[], id: string, by: -1 | 1): WidgetState[] {
  const i = list.findIndex((w) => w.id === id), j = i + by; if (i < 0 || j < 0 || j >= list.length) return list;
  const out = list.slice(); [out[i], out[j]] = [out[j], out[i]]; return out;
}
export const patchWidget = (list: WidgetState[], id: string, p: Partial<WidgetState>) => list.map((w) => (w.id === id ? { ...w, ...p } : w));
