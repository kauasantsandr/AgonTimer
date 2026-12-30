/**
 * Nome comercial a partir do código que o aparelho informa (nome Bluetooth ou nome de hardware, como "GANicS_1A2B" ou "icS").
 * Sem correspondência, devolve o código como veio. A lista é por padrão de nome, não garante compatibilidade.
 */
const CUBES: [RegExp, string][] = [
  [/i\s*carry\s*s|^ics$|ics_|ganics/i, 'GAN356 i Carry S'], [/i\s*carry\s*2|^ic2$|ganic2/i, 'GAN356 i Carry 2'], [/i\s*carry|^ic$|ganic(?![a-z0-9])/i, 'GAN356 i Carry'],
  [/(^|gan|356\s*)i\s*4|^i4/i, 'GAN356 i4'], [/(^|gan|356\s*)i\s*3|^i3/i, 'GAN356 i3'],
  [/12\s*ui.*(fp|free)/i, 'GAN12 ui FreePlay'], [/12\s*ui/i, 'GAN12 ui Maglev'], [/14\s*ui/i, 'GAN14 ui FreePlay'], [/16\s*ui/i, 'GAN16 ui Max'],
  [/^mg|aicube|^wcu_my3|^mhc/i, 'MoYu AI'], [/^qy-qysc/i, 'QiYi Smart Cube'], [/^xmd-tornadov4-i/i, 'X-Man Tornado V4 i'],
];
/** Tenta cada código (nome de hardware, depois nome Bluetooth); sem correspondência, o primeiro não vazio. */
export function cubeModel(...codes: (string | undefined)[]): string | undefined {
  const cs = codes.map((c) => c?.replace(/[^\x20-\x7e]/g, '').trim()).filter((c): c is string => !!c); // o nome de hardware pode vir com bytes nulos
  for (const c of cs) { const hit = CUBES.find(([re]) => re.test(c)); if (hit) return hit[1]; }
  return cs[0];
}
export function timerModel(code?: string): string {
  if (code && /^QY-/i.test(code)) return /^QY-Adapter/i.test(code) ? 'Adaptador QiYi' : 'QiYi Smart Timer';
  return code && /halo/i.test(code) ? 'GAN Halo Smart Timer' : 'GAN Smart Timer';
}
