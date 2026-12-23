import { tl } from '../lib/i18n';
import { useMemo, useSyncExternalStore } from 'react';
import { cubePalette } from '../cube/colors';
import { sizeOf } from '../cube/nxn';
import { IVY_FACES } from '../cube/ivy';
/** Faces do Ivy Cube: duas quinas em cantos opostos e a folha entre elas, com arcos de centro nas quinas. `S`: lado. */
export function ivyPaths(at: [number, number], S: number): [string, string, string] {
  const p = (i: number) => `${(i % 2) * S} ${Math.floor(i / 2) * S}`, tips = [0, 1, 2, 3].filter((i) => !at.includes(i)), sweep = at[0] === 0 ? 1 : 0; // na face, as pontas da folha são as quinas que não giram
  const piece = (i: number, k: number) => `M${p(tips[0])}L${p(i)}L${p(tips[1])}A${S} ${S} 0 0 ${k} ${p(tips[0])}Z`;
  return [piece(at[0], sweep), piece(at[1], 1 - sweep), `M${p(tips[0])}A${S} ${S} 0 0 ${sweep} ${p(tips[1])}A${S} ${S} 0 0 ${sweep} ${p(tips[0])}Z`];
}
function IvyNet({ facelets, height }: { facelets: string; height: number | string }) {
  const pal = usePalette(), S = 60, G = 4;
  return (<svg className="net" viewBox={`0 0 ${4 * S + 3 * G} ${3 * S + 2 * G}`} style={{ height }} role="img" aria-label={tl`Ivy Cube planificado`}>
    {AT.map(([x, y], f) => <g key={f} transform={`translate(${x * (S + G)} ${y * (S + G)})`}><rect width={S} height={S} rx={4} className="plastic" />
      <g transform="translate(2 2)" strokeWidth={2.4} strokeLinejoin="round" className="ivy">{ivyPaths(IVY_FACES[f].at, S - 4).map((d, i) => <path key={i} d={d} fill={pal[facelets[f * 3 + i]] ?? '#555'} />)}</g></g>)}
  </svg>);
}
export const CubeNet = (p: { facelets: string; height: number | string }) => (p.facelets.length === 18 ? <IvyNet {...p} /> : <NxNNet {...p} />);
/** Cubo planificado de qualquer tamanho, com as mesmas cores e adesivos do 3D. */
export const usePalette = () => useSyncExternalStore(cubePalette.subscribe, cubePalette.get) as Record<string, string>;
const AT: [number, number][] = [[1, 0], [2, 1], [1, 1], [1, 2], [0, 1], [3, 1]]; // U R F D L B
function NxNNet({ facelets, height }: { facelets: string; height: number | string }) {
  const n = sizeOf(facelets), pal = usePalette(), flat = cubePalette.model() === 'stickerless', S = 60, G = 4, c = S / n, gap = c * (flat ? 0.012 : 0.07);
  return (<svg className="net" viewBox={`0 0 ${4 * S + 3 * G} ${3 * S + 2 * G}`} style={{ height }} role="img" aria-label={tl`Cubo planificado`}>
    {AT.map(([x, y], f) => <g key={f} transform={`translate(${x * (S + G)} ${y * (S + G)})`}><rect width={S} height={S} rx={4} className="plastic" />
      {Array.from({ length: n * n }, (_, i) => <rect key={i} x={(i % n) * c + gap + 0.6} y={Math.floor(i / n) * c + gap + 0.6} width={c - 2 * gap - 1.2 / n} height={c - 2 * gap - 1.2 / n} rx={c * 0.14} fill={pal[facelets[f * n * n + i]] ?? '#555'} />)}</g>)}
  </svg>);
}
/** Última camada vista de cima, com as laterais. `state`: 3x3 com a cruz embaixo. OLL: só a cor de cima importa. */
export function CaseIcon({ state, set, size = 64 }: { state: string; set: 'oll' | 'pll'; size?: number }) {
  const pal = usePalette(), rects = useMemo(() => {
    const top = state[4], fill = (l: string) => (set === 'pll' || l === top ? pal[l] : 'var(--sticker-off)'), out: { x: number; y: number; w: number; h: number; f: string }[] = [], A = 7, C = 12;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out.push({ x: A + c * C, y: A + r * C, w: C - 1.2, h: C - 1.2, f: fill(state[r * 3 + c]) });
    for (let i = 0; i < 3; i++) out.push({ x: A + i * C, y: A + 3 * C + 0.6, w: C - 1.2, h: 4, f: fill(state[18 + i]) }, { x: A + i * C, y: 1.200, w: C - 1.2, h: 4, f: fill(state[45 + 2 - i]) }, { x: 1.200, y: A + i * C, w: 4, h: C - 1.2, f: fill(state[36 + i]) }, { x: A + 3 * C + 0.6, y: A + i * C, w: 4, h: C - 1.2, f: fill(state[9 + 2 - i]) });
    return out;
  }, [state, set, pal]);
  return <svg className="case-ico" viewBox="0 0 49 49" width={size} height={size} aria-hidden="true"><rect x="5.600" y="5.600" width="37.600" height="37.600" rx="3" className="plastic" />{rects.map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} rx={1.600} fill={r.f} />)}</svg>;
}
