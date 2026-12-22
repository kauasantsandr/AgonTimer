import type { WidgetState } from '../types';
/** Junta o que o usuário salvou com os widgets que existem: ignora ids desconhecidos ou repetidos e acrescenta os novos no fim, visíveis. */
/** `off`: os que começam escondidos; a pessoa os liga em Adicionar widget. */
export function mergeLayout(ids: string[], saved: unknown, off: string[] = []): WidgetState[] {
  const list = (Array.isArray(saved) ? saved : []).filter((w, i, all): w is WidgetState => !!w && ids.includes(w.id) && all.findIndex((x) => x?.id === w.id) === i).map((w) => ({ id: w.id, on: w.on !== false, open: w.open !== false }));
  return [...list, ...ids.filter((id) => !list.some((w) => w.id === id)).map((id) => ({ id, on: !off.includes(id), open: true }))];
}
/** Troca o widget de lugar com o vizinho; nas pontas, não muda nada. */
export function moveWidget(list: WidgetState[], id: string, by: -1 | 1): WidgetState[] {
  const i = list.findIndex((w) => w.id === id), j = i + by; if (i < 0 || j < 0 || j >= list.length) return list;
  const out = list.slice(); [out[i], out[j]] = [out[j], out[i]]; return out;
}
/** Leva o widget para o lugar de outro (arrastar e soltar). */
export function placeWidget(list: WidgetState[], id: string, target: string): WidgetState[] {
  const from = list.findIndex((w) => w.id === id), to = list.findIndex((w) => w.id === target); if (from < 0 || to < 0 || from === to) return list;
  const out = list.slice(), [x] = out.splice(from, 1); out.splice(to, 0, x); return out;
}
export const patchWidget = (list: WidgetState[], id: string, p: Partial<WidgetState>) => list.map((w) => (w.id === id ? { ...w, ...p } : w));
