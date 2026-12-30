import { tl } from './i18n';
import type { Settings } from '../types';
import { cleanLook, contrast, luminance, type Look } from './look';
/**
 * Perfis de tema. Cada perfil tem um visual para o modo escuro e outro para o claro, independentes.
 * O que está em uso fica nos campos de sempre (`look`, `accent`…); o do outro modo, em `Settings.alt`. A cópia do perfil em uso, em `Settings.themes`, só é atualizada ao trocar de perfil.
 */
export type Mode = Settings['theme'];
/** O que muda com o modo. Posições, tamanhos, animações e a imagem são comuns aos dois. */
export interface Skin { look?: Look; accent?: string; pbMark?: Settings['pbMark']; pbColor?: string }
export interface Theme { id: string; name: string; dark?: Skin; light?: Skin }
type Set_ = Pick<Settings, 'theme' | 'look' | 'accent' | 'pbMark' | 'pbColor' | 'alt' | 'themes' | 'themeId'>;
export const MAX_THEMES = 20, MAX_NAME = 40;
/** Cores do tema, sem nenhuma troca (as mesmas de styles.css). */
export const BASE: Record<Mode, Record<'bg' | 'panel' | 'text' | 'border', string>> = { dark: { bg: '#0e1113', panel: '#161a1d', text: '#e8edef', border: '#94a1a8' }, light: { bg: '#e9edef', panel: '#fbfcfc', text: '#14191c', border: '#55636b' } };
const OWN = ['font', 'timeFont', 'statFont', 'widgetFont', 'colors', 'imgBlur', 'imgDim', 'opSide', 'opHist', 'opStage', 'opTray', 'opScr', 'glass', 'radius', 'bdW', 'bdBlur', 'bdOp'] as const satisfies readonly (keyof Look)[];
const part = (l: Look | undefined, own: boolean): Look => Object.fromEntries(Object.entries(l ?? {}).filter(([k, v]) => v !== undefined && (OWN as readonly string[]).includes(k) === own));
const other = (m: Mode): Mode => (m === 'dark' ? 'light' : 'dark');
export const skinOf = (s: Omit<Set_, 'theme'>): Skin => ({ look: part(s.look, true), accent: s.accent, pbMark: s.pbMark, pbColor: s.pbColor });
const wear = (s: Set_, k: Skin): Partial<Settings> => ({ look: { ...part(s.look, false), ...part(k.look, true) }, accent: k.accent, pbMark: k.pbMark, pbColor: k.pbColor });
/** Ponto de partida do modo que ainda não foi montado: igual ao outro, mas só com a cor de destaque, porque as demais foram escolhidas para o outro fundo. */
function fresh(k: Skin): Skin { const { colors, ...look } = k.look ?? {}; return { ...k, pbColor: undefined, look: colors?.accent ? { ...look, colors: { accent: colors.accent } } : look }; }
/** Muda entre claro e escuro, guardando o visual do modo que sai. */
export function switchMode(s: Set_, to: Mode): Partial<Settings> {
  if (to === s.theme) return {}; const now = skinOf(s); if (s.alt) return { ...wear(s, s.alt), theme: to, alt: now };
  // Ajustes de antes dos perfis: as cores podem ter sido escolhidas no outro modo. Aí vão para ele, e só ficam também aqui se dá para ler.
  const c = now.look?.colors, back = c?.bg ?? c?.panel, moved = !!back && luminance(back) > 0.179 === (to === 'light');
  const legible = !!back && contrast(back, c?.text ?? BASE[s.theme].text) >= 3;
  return { ...wear(s, moved ? now : fresh(now)), theme: to, alt: moved && !legible ? fresh(now) : now };
}
/** Os perfis, com o que está em uso atualizado. Quem nunca criou um tem só o "Meu tema". */
export function themesOf(s: Set_): { list: Theme[]; id: string } {
  const list: Theme[] = s.themes?.length ? s.themes : [{ id: 'meu', name: tl`Meu tema` }], id = list.some((t) => t.id === s.themeId) ? s.themeId! : list[0].id;
  return { id, list: list.map((t) => (t.id === id ? { id, name: t.name, [s.theme]: skinOf(s), [other(s.theme)]: s.alt } : t)) };
}
const open = (s: Set_, list: Theme[], t: Theme): Partial<Settings> => { const o = t[other(s.theme)], k = t[s.theme] ?? (o ? fresh(o) : {}); return { ...wear(s, k), alt: o, themes: list, themeId: t.id }; };
export function pickTheme(s: Set_, id: string): Partial<Settings> { const x = themesOf(s), t = x.list.find((y) => y.id === id); return !t || id === x.id ? {} : open(s, x.list, t); }
/** Perfil novo: começa como uma cópia do que está em uso, e o anterior fica guardado como estava. */
export function addTheme(s: Set_, name: string, id: string): Partial<Settings> { const { list } = themesOf(s); return list.length >= MAX_THEMES ? {} : { themes: [...list, { id, name: name.slice(0, MAX_NAME) }], themeId: id }; }
export function renameTheme(s: Set_, name: string): Partial<Settings> { const { list, id } = themesOf(s); return { themes: list.map((t) => (t.id === id ? { ...t, name: name.slice(0, MAX_NAME) } : t)), themeId: id }; }
/** Exclui o perfil em uso e abre o vizinho. O último não sai. */
export function removeTheme(s: Set_): Partial<Settings> { const { list, id } = themesOf(s), i = list.findIndex((t) => t.id === id), left = list.filter((t) => t.id !== id); return left.length ? open(s, left, left[Math.max(0, i - 1)]) : {}; }
/** Só o que é válido, vindo de um backup. `ok`: a validação de cada ajuste. */
export function cleanSkin(x: unknown, ok: (k: 'accent' | 'pbMark' | 'pbColor', v: unknown) => boolean): Skin | undefined {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return undefined; const o = x as Record<string, unknown>;
  return { look: part(cleanLook(o.look), true), ...Object.fromEntries((['accent', 'pbMark', 'pbColor'] as const).filter((k) => ok(k, o[k])).map((k) => [k, o[k]])) };
}
export function cleanThemes(x: unknown, ok: Parameters<typeof cleanSkin>[1]): Theme[] {
  const seen = new Set<string>(); return (Array.isArray(x) ? x : []).slice(0, MAX_THEMES).flatMap((t) => {
    if (!t || typeof t !== 'object' || typeof t.id !== 'string' || !/^\w{1,20}$/.test(t.id) || seen.has(t.id) || typeof t.name !== 'string' || !t.name.trim()) return [];
    seen.add(t.id); return [{ id: t.id, name: t.name.trim().slice(0, MAX_NAME), dark: cleanSkin(t.dark, ok), light: cleanSkin(t.light, ok) }];
  });
}
