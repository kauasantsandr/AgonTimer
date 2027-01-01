export type Penalty = 0 | 2 | 'DNF';
export type Source = 'timer' | 'manual' | 'gan-timer' | 'smart-cube' | 'cable-timer';
/** src: origem da medição (padrão 'timer'; 'manual' = tempo digitado); mv: movimentos do Smart Cube no formato "R@0 U'@120" (ms desde o 1º movimento). */
export interface Solve { id: string; t: number; pen: Penalty; scr: string; c: string; ts: number; src?: Source; mv?: string;
  /** Smart Cube: estado (54 facelets) antes do 1º giro, para a reconstrução */ f0?: string;
  /** Smart Cube com giroscópio: orientação do cubo durante a solve, compactada (cube/gyroTrack.ts) */ gy?: string;
  /** Fewest Moves: o resultado é o número de movimentos (t é o tempo usado, se informado) */ fm?: number; /** Fewest Moves: a solução escrita */ sol?: string;
  /** Multi-Blind: [resolvidos, tentados]; t é o tempo total */ mb?: [number, number];
  /** Multi-Phase: marcas do meio, em ms desde o início; a última fase termina em t (lib/phases.ts) */ ph?: number[]; /** antigo: as tags saíram do app em 12/2026; as que existem continuam nos dados, no backup e no CSV */ tags?: string[]; /** quando foi editado pela última vez (sincronização; sem edição, vale ts) */ m?: number }
export interface Session { id: string; name: string; event: string; solves: Solve[];
  /** relay personalizado: quantos de cada, na ordem de RELAY_CHOICES, ex.: "1,2,0,0,0,0" (lib/relay.ts) */ relay?: string;
  /** método de medição desta sessão (padrão: Settings.entry, depois o teclado) */ method?: 'keys' | 'type' | 'gan' | 'p2' | 'cube';
  /** fonte do tempo no método Smart Cube (padrão: o cubo) */ clock?: 'keys' | 'gan' | 'p2' | 'cube';
  /** ajustes do timer próprios desta sessão; os ausentes seguem os globais (lib/scope.ts) */ set?: SessionSettings; /** quando o nome ou a modalidade mudou (sincronização) */ m?: number }
export interface Settings { theme: 'dark' | 'light'; /** antigo, sem uso: ficava ligado em todos com a inspeção desativada (ver inspOn) */ insp: boolean; hold: number; name: string; serverUrl: string; cubeAuto?: boolean; /** método das sessões sem método próprio (padrão: teclado) */ entry?: Session['method']; /** idem, a fonte do tempo no Smart Cube */ clock?: Session['clock'];
  /** inspeção antes do solve (padrão não) */ inspOn?: boolean; /** duração da inspeção em s (padrão 15) */ inspS?: number; /** avisos aos 8 e 12 s (padrão voz) */ inspAlert?: 'off' | 'voice' | 'beep';
  /** como o tempo corre na tela: centésimos (padrão), décimos, segundos ou escondido */ upd?: 'cs' | 'ds' | 's' | 'off'; /** sons ao iniciar e parar (padrão não) */ sounds?: boolean; /** aviso de recorde pessoal (padrão sim) */ pb?: boolean; /** recordes que avisam: 1 = single, n = média de n; ausente: single e as duas médias principais da modalidade */ pbOf?: number[]; /** animação do recorde (padrão nenhuma) */ pbFx?: import('./lib/celebrate').PbFx; /** som do recorde; ausente: o clássico, se os sons do timer estiverem ligados */ pbSound?: import('./lib/sound').PbSound;
  /** recordes na lista de solves: na cor `pbColor` (padrão: dourado), em arco-íris ou sem destaque */ pbMark?: 'color' | 'rainbow' | 'off'; pbColor?: string;
  /** perfis de tema (lib/themes.ts): o visual do outro modo, claro ou escuro, a lista de perfis e o que está em uso */ alt?: import('./lib/themes').Skin; themes?: import('./lib/themes').Theme[]; themeId?: string;
  /** o que some durante a solve, por parte da tela (timer/hide.ts) */ hide?: Record<string, boolean>; /** antigo: false = não esconder nada, enquanto `hide` não existir */ focus?: boolean;
  /** painéis laterais abertos no desktop (padrão sim) */ left?: boolean; right?: boolean;
  /** widgets na ordem de exibição; os ausentes usam o padrão do registro */ widgets?: WidgetState[];
  /** metas por modalidade: n = 0 é o single, senão a média de n (Ao5, Mo3…); target no valor da modalidade (ms ou movimentos) */ goals?: Record<string, Goal>;
  /** widget Solves por data: o tipo de período e, no personalizado, os dias (AAAA-MM-DD) */ count?: { by: import('./lib/insights').Span; from?: string; to?: string };
  /** painel da sessão: só os solves de um dia, semana, mês ou período (padrão: todos) */ histSpan?: import('./components/SpanNav').SpanPref;
  /** as duas médias do histórico, pelo tamanho (padrão: 5 e 12; lib/averages.ts) */ histAvgs?: [number, number];
  /** Multi-Phase: em quantas fases a solve é dividida (padrão 1, sem fases) */ phases?: number;
  /** tamanho da letra do scramble, em % (padrão: 100); a sessão pode ter o próprio */ scrSize?: number;
  /** linhas do rodapé do Timer no celular (lib/foot.ts) */ foot?: string[];
  /** médias da tabela da sessão, pelo tamanho; 3 = Mo3 (padrão: 5, 12, 50 e 100; lib/averages.ts) */ avgs?: number[]; /** cor da cruz (face): treino e cruz ótima; 'any' = todas (padrão: U, branca) */ cross?: string; /** treino de algoritmos, por caso (cube/drill.ts) */ drill?: import('./cube/drill').DrillLog;
  /** personalização do visual (lib/look.ts) */ look?: import('./lib/look').Look; /** Smart Cube conectado: cubo 3D no centro do timer (padrão sim) */ cubeStage?: boolean; /** vira a face da cruz para baixo durante a solve (padrão sim) */ cubeHold?: boolean; /** previsão experimental de rotação na reconstrução, sem giroscópio (padrão não) */ guessRot?: boolean; /** giroscópio na reconstrução e no GIF: nivelado e sem tremor (padrão sim) */ gyroSmooth?: boolean; /** GIF com as rotações do giroscópio (padrão sim) */ gifGyro?: boolean; /** solve com Smart Cube: só o cubo, o tempo e o TPS na tela (padrão sim) */ cubeFocus?: boolean;
  /** aparência: alto contraste, cor de destaque e cores do cubo no 3D */ contrast?: boolean; accent?: string; /** desenho do scramble em 3D (fora do 3x3) */ draw3d?: boolean;
  /** teclas que iniciam (padrão: só o espaço) e param (padrão: qualquer uma, menos Esc) */ startKey?: import('./timer/keymap').KeyMode; stopKey?: import('./timer/keymap').KeyMode;
  /** celular: penalidade e exclusão por gestos, botões ou os dois (padrão: os dois) */ penBy?: import('./timer/swipe').PenaltyBy;
  /** gestos no Timer pelo celular (timer/swipe.ts); os ausentes usam o padrão */ swipes?: import('./timer/swipe').Swipes;
  /** atalhos do Timer, sempre com Alt (aqui só a tecla, em minúsculas); os ausentes usam o padrão */ keys?: Partial<Record<import('./timer/keymap').KeyAction, string>>; cube?: import('./lib/appearance').CubeLook }
export type SessionSettings = Partial<Pick<Settings, 'hold' | 'inspOn' | 'inspS' | 'inspAlert' | 'upd' | 'hide' | 'sounds' | 'pb' | 'avgs' | 'scrSize' | 'phases' | 'pbOf' | 'pbFx' | 'pbSound'>>;
export interface Goal { n: number; target: number }
export interface WidgetState { id: string; on: boolean; open: boolean }
