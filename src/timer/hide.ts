import { tl } from '../lib/i18n';
import { BATTLES } from '../lib/features';
import type { Settings } from '../types';
/** Partes da tela que podem sumir durante a solve. Os widgets entram como "w:<id>". */
export const PARTS = [{ id: 'nav', label: tl`Menu do topo` }, { id: 'session', label: tl`Painel da sessão` }, { id: 'bar', label: BATTLES ? tl`Barra do método e dos painéis, e a faixa da sala` : tl`Barra do método e dos painéis` }, { id: 'scramble', label: tl`Scramble` }];
/** O que fica à vista por padrão: o menu e o Solve ao vivo (giros e TPS só servem se aparecerem durante a solve). */
const VISIBLE = new Set(['nav', 'w:live']);
/** `focus: false` é o ajuste antigo "não esconder os painéis", respeitado enquanto a pessoa não escolher de novo. */
export function isHidden(set: Pick<Settings, 'hide' | 'focus'>, id: string): boolean {
  const own = set.hide && Object.values(set.hide), none = !!own?.length && !own.includes(true); // quem escolheu não esconder nada continua assim quando surge um widget novo
  return set.hide?.[id] ?? (none || set.focus === false ? false : !VISIBLE.has(id));
}
export type Preset = 'none' | 'default' | 'focus';
/** Escolhas prontas. `focus`: só o tempo na tela. */
export const preset = (p: Preset, ids: string[]): Record<string, boolean> => Object.fromEntries(ids.map((id) => [id, p === 'focus' || (p === 'default' && !VISIBLE.has(id))]));
/** Qual escolha pronta corresponde ao que está em uso, ou null. */
export const presetOf = (set: Pick<Settings, 'hide' | 'focus'>, ids: string[]): Preset | null => (['default', 'none', 'focus'] as const).find((p) => { const x = preset(p, ids); return ids.every((id) => x[id] === isHidden(set, id)); }) ?? null;
