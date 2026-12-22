export type Penalty = 0 | 2 | 'DNF';
export type Source = 'timer' | 'manual' | 'gan-timer' | 'smart-cube';
/** src: origem da medição (padrão 'timer'; 'manual' = tempo digitado); mv: movimentos do Smart Cube no formato "R@0 U'@120" (ms desde o 1º movimento). */
export interface Solve { id: string; t: number; pen: Penalty; scr: string; c: string; ts: number; src?: Source; mv?: string;
  /** Smart Cube: estado (54 facelets) antes do 1º giro, para a reconstrução */ f0?: string;
  /** Fewest Moves: o resultado é o número de movimentos (t é o tempo usado, se informado) */ fm?: number; /** Fewest Moves: a solução escrita */ sol?: string;
  /** Multi-Blind: [resolvidos, tentados]; t é o tempo total */ mb?: [number, number] }
export interface Session { id: string; name: string; event: string; solves: Solve[];
  /** método de medição desta sessão (padrão: Settings.entry, depois o teclado) */ method?: 'keys' | 'type' | 'gan' | 'cube';
  /** fonte do tempo no método Cubo Smart (padrão: teclado) */ clock?: 'keys' | 'gan' | 'cube' }
export interface Settings { theme: 'dark' | 'light'; insp: boolean; hold: number; name: string; serverUrl: string; cubeAuto?: boolean; /** entrada manual: teclado/toque (padrão) ou digitação */ entry?: 'keys' | 'type';
  /** duração da inspeção em s (padrão 15) */ inspS?: number; /** esconder painéis durante o solve (padrão sim) */ focus?: boolean;
  /** painéis laterais abertos no desktop (padrão sim) */ left?: boolean; right?: boolean;
  /** widgets na ordem de exibição; os ausentes usam o padrão do registro */ widgets?: WidgetState[];
  /** metas por modalidade: n = 0 é o single, senão a média de n (Ao5, Mo3…); target no valor da modalidade (ms ou movimentos) */ goals?: Record<string, Goal>;
  /** aparência: alto contraste, cor de destaque e cores do cubo no 3D */ contrast?: boolean; accent?: string; /** desenho do scramble em 3D (fora do 3x3) */ draw3d?: boolean;
  /** atalhos de uma tecla no Timer (KeyboardEvent.key em minúsculas); os ausentes usam o padrão */ keys?: Partial<Record<import('./timer/keymap').KeyAction, string>>; cube?: import('./lib/appearance').CubeLook }
export interface Goal { n: number; target: number }
export interface WidgetState { id: string; on: boolean; open: boolean }
