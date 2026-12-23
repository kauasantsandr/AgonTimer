import { tl } from './i18n';
/** Personalização do visual: fonte, tamanhos, posições, cores, fundo, opacidade e desfoque. Funções puras; hooks/useLook.ts aplica no documento. */
export type TrayPos = 'bottom' | 'top' | 'left' | 'right';
export interface Look {
  /** fonte da interface e do tempo (FONTS, ou o nome de uma instalada no aparelho) */ font?: string; timeFont?: string; /** só dos números da sessão e das estatísticas, e só dos widgets; ausentes: a do site */ statFont?: string; widgetFont?: string;
  /** tamanhos em %, 100 = padrão */ scale?: number; timeSize?: number; scrSize?: number; cubeSize?: number;
  /** largura do painel da sessão, altura dos widgets em fileira e largura deles em coluna, em px */ sideW?: number; trayH?: number; trayW?: number;
  /** em cima e embaixo, a sessão vira um painel baixo e resumido */ side?: TrayPos; /** ausente: do lado oposto ao da sessão (trayOf) */ tray?: TrayPos; /** onde os cartões encostam: topo (ou esquerda), centro, rodapé (ou direita) */ trayAt?: 'start' | 'center' | 'end';
  /** o tempo fica no centro da janela (padrão) ou do espaço livre entre os painéis */ center?: 'free' | 'screen';
  /** cores trocadas (#rrggbb); as ausentes seguem o tema */ colors?: Partial<Record<LookColor, string>>;
  /** há uma imagem de fundo guardada neste aparelho (lib/bgImage.ts) */ image?: boolean; /** desfoque da imagem em px e quanto ela é coberta pela cor de fundo, em % */ imgBlur?: number; imgDim?: number;
  /** opacidade em % do painel da sessão, da lista de solves, do fundo do timer e dos widgets */ opSide?: number; opHist?: number; opStage?: number; opTray?: number; /** fundo atrás do scramble e dos textos do timer; ausente: só com imagem de fundo */ opScr?: number;
  /** animações; ausente: suaves, ou desligadas se o sistema pede menos movimento */ motion?: 'smooth' | 'fast' | 'off';
  /** desfoque do que fica atrás dos painéis, em px */ glass?: number; /** cantos, em px */ radius?: number;
  /** borda dos elementos: espessura (0 = sem borda) e desfoque em px, opacidade em %; a cor fica em `colors.border` */ bdW?: number; bdBlur?: number; bdOp?: number;
}
export type LookColor = 'bg' | 'panel' | 'text' | 'accent' | 'time' | 'scr' | 'border';
export const COLOR_LABEL: Record<LookColor, string> = { bg: tl`Fundo`, panel: tl`Painéis`, text: tl`Texto`, accent: tl`Destaque`, time: tl`Tempo`, scr: tl`Scramble`, border: tl`Borda` };
/** Só fontes com dígitos da mesma largura: com as outras, o tempo tremeria enquanto corre. */
export const FONTS = ['Rubik', 'Barlow', 'Inter', 'Montserrat', 'Nunito', 'Outfit', 'Oxanium', 'Roboto', 'Sora', 'Space Grotesk', 'JetBrains Mono', 'Kode Mono', 'Roboto Mono'];
/** Limites e padrão de cada número. */
export const RANGES = {
  scale: [80, 140, 100], timeSize: [50, 180, 100], scrSize: [70, 180, 100], cubeSize: [60, 150, 100], sideW: [220, 420, 276], trayH: [150, 420, 240], trayW: [220, 420, 276],
  imgBlur: [0, 40, 0], imgDim: [0, 95, 35], opSide: [0, 100, 100], opHist: [0, 100, 0], opStage: [0, 100, 0], opTray: [0, 100, 100], opScr: [0, 100, 0], glass: [0, 40, 0], radius: [0, 32, 14], bdW: [0, 4, 0], bdBlur: [0, 20, 0], bdOp: [0, 100, 60],
} as const;
export type LookNum = keyof typeof RANGES;
const HEX = /^#[0-9a-f]{6}$/i;
export const lookNum = (l: Look | undefined, k: LookNum): number => { const [lo, hi, def] = RANGES[k], v = l?.[k] ?? (k === 'opScr' && l?.image ? 80 : undefined); return typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def; };
const fontName = (x: unknown) => (typeof x === 'string' ? x.replace(/["'\\;{}<>]/g, '').trim().slice(0, 60) : '');
/** Só o que é válido: usado ao aplicar e ao importar um backup de outra pessoa. */
export function cleanLook(x: unknown): Look {
  const o = (x && typeof x === 'object' && !Array.isArray(x) ? x : {}) as Record<string, unknown>, out: Look = {};
  for (const k of Object.keys(RANGES) as LookNum[]) if (typeof o[k] === 'number') out[k] = lookNum(o as Look, k);
  for (const k of ['font', 'timeFont', 'statFont', 'widgetFont'] as const) { const f = fontName(o[k]); if (f) out[k] = f; }
  for (const k of ['side', 'tray'] as const) if (['bottom', 'top', 'left', 'right'].includes(o[k] as string)) out[k] = o[k] as TrayPos;
  if (['start', 'center', 'end'].includes(o.trayAt as string)) out.trayAt = o.trayAt as Look['trayAt']; if (o.center === 'free' || o.center === 'screen') out.center = o.center;
  if (['smooth', 'fast', 'off'].includes(o.motion as string)) out.motion = o.motion as Look['motion'];
  if (o.image === true) out.image = true;
  const c = o.colors as Record<string, unknown> | undefined, colors: Look['colors'] = {};
  if (c && typeof c === 'object') for (const k of Object.keys(COLOR_LABEL) as LookColor[]) if (typeof c[k] === 'string' && HEX.test(c[k])) colors[k] = c[k].toLowerCase();
  if (Object.keys(colors).length) out.colors = colors; return out;
}
/** Onde ficam os widgets. Sem escolha: do outro lado da sessão, o que deixa o tempo no meio; ou na mesma faixa, se ela está em cima ou embaixo. */
export const trayOf = (l: Look | undefined): TrayPos => l?.tray ?? ({ left: 'right', right: 'left', top: 'top', bottom: 'bottom' } as const)[l?.side ?? 'left'];
export const inColumn = (p: TrayPos) => p === 'left' || p === 'right';
/** Luminância relativa (WCAG). */
export const luminance = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** Texto preto ou branco, o que contrastar mais com a cor. */
export const inkOn = (hex: string) => (luminance(hex) > 0.179 ? '#0b0b0d' : '#ffffff');
export const contrast = (a: string, b: string) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const stack = (f: string) => `"${f}",${/mono/i.test(f) ? 'ui-monospace,monospace' : 'system-ui,sans-serif'}`;
/** Variáveis CSS de um visual. Só entram as que mudam em relação ao padrão. */
export function lookVars(raw: Look | undefined): Record<string, string> {
  const l = cleanLook(raw), v: Record<string, string> = {}, n = (k: LookNum) => lookNum(l, k), c = l.colors ?? {};
  const put = (k: LookNum, name: string, f: (x: number) => string) => { if (n(k) !== RANGES[k][2]) v[name] = f(n(k)); };
  if (l.font) v['--font'] = v['--mono'] = stack(l.font); /* o site inteiro: scramble, tabelas e gráficos usam --mono */ if (l.statFont) v['--sfont'] = stack(l.statFont); if (l.widgetFont) v['--wfont'] = stack(l.widgetFont); if (l.timeFont ?? l.font) v['--tfont'] = stack((l.timeFont ?? l.font)!);
  put('scale', '--z', (x) => String(x / 100)); put('timeSize', '--ts', (x) => String(x / 100)); put('scrSize', '--ss', (x) => String(x / 100)); put('cubeSize', '--cs', (x) => String(x / 100));
  put('sideW', '--side-w', (x) => `${x}px`); put('trayH', '--tray-h', (x) => `${x}px`); put('trayW', '--tray-w', (x) => `${x}px`); put('radius', '--r', (x) => `${x}px`); if (v['--r']) { v['--r2'] = `${Math.round(n('radius') * 0.65)}px`; v['--rd'] = v['--r']; }
  if (n('bdW')) { v['--bd-w'] = `${n('bdW')}px`; v['--bd-b'] = `${n('bdBlur')}px`; v['--bd-c'] = `color-mix(in srgb,${c.border ?? 'var(--mut)'} ${n('bdOp')}%,transparent)`; }
  put('opSide', '--op-side', (x) => `${x}%`); put('opHist', '--op-hist', (x) => `${x}%`); put('opStage', '--op-stage', (x) => `${x}%`); put('opTray', '--op-tray', (x) => `${x}%`); put('opScr', '--op-scr', (x) => `${x}%`);
  if (c.bg) v['--bg'] = c.bg; if (c.panel) v['--panel'] = c.panel; if (c.text) v['--tx'] = c.text; if (c.time) v['--time'] = c.time; if (c.scr) v['--scr'] = c.scr;
  if (c.accent) { v['--ac'] = c.accent; v['--on-ac'] = inkOn(c.accent); }
  // Tons derivados: acompanham as cores escolhidas em vez de continuar com os do tema.
  if (c.panel || c.text) { v['--raise'] = 'color-mix(in oklab,var(--panel),var(--tx) 8%)'; v['--line'] = 'color-mix(in oklab,var(--panel),var(--tx) 16%)'; v['--mut'] = 'color-mix(in oklab,var(--panel),var(--tx) 66%)'; }
  if (l.image) { v['--img-blur'] = `${n('imgBlur')}px`; v['--img-dim'] = `${n('imgDim')}%`; }
  if (n('glass')) v['--glass'] = `blur(${n('glass')}px)`;
  return v;
}
/** Visuais prontos, para começar de algum lugar. A imagem de fundo e as posições da pessoa são mantidas. */
export const LOOKS: { id: string; label: string; look: Look }[] = [
  { id: 'padrao', label: tl`Padrão`, look: {} },
  { id: 'noite', label: tl`Noite`, look: { colors: { bg: '#07080c', panel: '#10131c', text: '#dfe6ff', accent: '#6ea8ff' } } },
  { id: 'floresta', label: tl`Floresta`, look: { colors: { bg: '#0b1410', panel: '#13201a', text: '#e4f1e8', accent: '#7fd6a2' } } },
  { id: 'vinho', label: tl`Vinho`, look: { colors: { bg: '#170b10', panel: '#241219', text: '#f6e5ea', accent: '#ff8fa8' } } },
  { id: 'vidro', label: tl`Vidro`, look: { opSide: 45, opTray: 45, opStage: 0, opHist: 0, glass: 18, imgDim: 25 } },
  { id: 'limpo', label: tl`Sem painéis`, look: { opSide: 0, opTray: 0, opStage: 0, opHist: 0 } },
];
