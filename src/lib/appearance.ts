import { tl } from './i18n';
/** Aparência: cor de destaque e esquema de cores do cubo. Funções puras; o AppStore aplica no documento e no 3D. */
export type Face = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';
export const FACES: Face[] = ['U', 'F', 'R', 'D', 'B', 'L'];
export const FACE_LABEL: Record<Face, string> = { U: tl`Cima (U)`, F: tl`Frente (F)`, R: tl`Direita (R)`, D: tl`Baixo (D)`, B: tl`Trás (B)`, L: tl`Esquerda (L)` };
/** Destaques com contraste de ao menos 4,5:1 do texto sobre o botão e 3:1 do botão sobre o fundo, nos dois temas. */
export const ACCENTS = {
  azul: { label: tl`Azul`, dark: ['#7c8cff', '#0b0b0d'], light: ['#4a5bff', '#ffffff'] },
  verde: { label: tl`Verde`, dark: ['#3ddc97', '#0b0b0d'], light: ['#0b7a4c', '#ffffff'] },
  laranja: { label: tl`Laranja`, dark: ['#ff9f43', '#0b0b0d'], light: ['#a04f00', '#ffffff'] },
  rosa: { label: tl`Rosa`, dark: ['#ff7eb6', '#0b0b0d'], light: ['#b8175a', '#ffffff'] },
  roxo: { label: tl`Roxo`, dark: ['#b58cff', '#0b0b0d'], light: ['#6d35d9', '#ffffff'] },
} as const;
export type Accent = keyof typeof ACCENTS;
export const accentVars = (id: string | undefined, theme: 'dark' | 'light') => { const [ac, on] = (ACCENTS[id as Accent] ?? ACCENTS.azul)[theme]; return { ac, on }; };
/** Esquemas oficiais: o ocidental (padrão da WCA) e o japonês (azul oposto ao branco). */
export const SCHEMES: Record<'western' | 'japanese', { label: string; colors: Record<Face, string> }> = {
  western: { label: tl`Ocidental (padrão)`, colors: { U: '#ffffff', D: '#ffd500', F: '#009b48', B: '#0051ba', R: '#c41e3a', L: '#ff6a00' } },
  japanese: { label: tl`Japonês`, colors: { U: '#ffffff', D: '#0051ba', F: '#009b48', B: '#ffd500', R: '#c41e3a', L: '#ff6a00' } },
};
/** Corpo do cubo. Vale em 2D, 3D e no GIF. */
export const MODELS = { black: tl`Preto`, white: tl`Branco`, stickerless: 'Stickerless', clear: tl`Transparente` } as const;
export type CubeModel = keyof typeof MODELS;
export const modelOf = (look: { model?: string } | undefined): CubeModel => (look?.model && look.model in MODELS ? (look.model as CubeModel) : 'black');
export interface CubeLook { model?: CubeModel; scheme?: keyof typeof SCHEMES; custom?: Partial<Record<Face, string>> }
const HEX = /^#[0-9a-f]{6}$/i;
/** Cor de cada face: o esquema escolhido, com as trocas da pessoa (só cores #rrggbb válidas). */
export function cubeColors(look: CubeLook | undefined): Record<Face, string> {
  const base = SCHEMES[look?.scheme ?? 'western']?.colors ?? SCHEMES.western.colors, out = { ...base };
  for (const f of FACES) { const c = look?.custom?.[f]; if (c && HEX.test(c)) out[f] = c.toLowerCase(); }
  return out;
}
