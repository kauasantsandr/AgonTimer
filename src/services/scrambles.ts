/** As 17 modalidades oficiais da WCA (Regulamento de 01/04/2026, art. 9b). `cube`: aceita Smart Cube, exclusivo do cubo 3x3. */
export const EVENTS: { id: string; label: string; cube: boolean }[] = [
  { id: '333', label: '3x3', cube: true }, { id: '222', label: '2x2', cube: false }, { id: '444', label: '4x4', cube: false },
  { id: '555', label: '5x5', cube: false }, { id: '666', label: '6x6', cube: false }, { id: '777', label: '7x7', cube: false },
  { id: '333bf', label: '3x3 Blind', cube: false }, { id: '333fm', label: '3x3 Fewest Moves', cube: false }, { id: '333oh', label: '3x3 OH', cube: true },
  { id: 'clock', label: 'Clock', cube: false }, { id: 'minx', label: 'Megaminx', cube: false }, { id: 'pyram', label: 'Pyraminx', cube: false },
  { id: 'skewb', label: 'Skewb', cube: false }, { id: 'sq1', label: 'Square-1', cube: false }, { id: '444bf', label: '4x4 Blind', cube: false },
  { id: '555bf', label: '5x5 Blind', cube: false }, { id: '333mbf', label: '3x3 Multi-Blind', cube: false },
];
export const usesSmartCube = (event: string) => !!EVENTS.find((e) => e.id === event)?.cube;
/** O import dinâmico mantém o cubing.js fora do pacote principal: o worker dele não pode carregar código que usa o DOM. */
export async function generateScramble(event: string): Promise<string> {
  const { randomScrambleForEvent } = await import('cubing/scramble');
  return (await randomScrambleForEvent(event)).toString();
}
