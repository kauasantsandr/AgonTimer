export type Penalty = 0 | 2 | 'DNF';
export type Source = 'timer' | 'manual' | 'gan-timer' | 'smart-cube';
/** src: origem da medição (padrão 'timer'; 'manual' = tempo digitado); mv: movimentos do Smart Cube no formato "R@0 U'@120" (ms desde o 1º movimento). */
export interface Solve { id: string; t: number; pen: Penalty; scr: string; c: string; ts: number; src?: Source; mv?: string }
export interface Session { id: string; name: string; event: string; solves: Solve[] }
export interface Settings { theme: 'dark' | 'light'; insp: boolean; hold: number; name: string; serverUrl: string; cubeAuto?: boolean; /** entrada manual: teclado/toque (padrão) ou digitação */ entry?: 'keys' | 'type' }
