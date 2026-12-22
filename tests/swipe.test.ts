import { describe, expect, it } from 'vitest';
import { DEFAULT_SWIPES, SWIPE_ACTIONS, swipeDir, swipesOf } from '../src/timer/swipe';
import { KEY_ACTIONS } from '../src/timer/keymap';
import { methodOf, sourceOf } from '../src/timer/mode';
describe('gestos no Timer', () => {
  it('direção; curto, lento ou torto não vale', () => {
    expect([swipeDir(90, 10, 200), swipeDir(-90, 10, 200), swipeDir(5, 80, 200), swipeDir(5, -80, 200)]).toEqual(['right', 'left', 'down', 'up']);
    expect([swipeDir(40, 0, 100), swipeDir(120, 0, 1500), swipeDir(80, 70, 200)]).toEqual([null, null, null]);
  });
  it('padrões, trocas e valores inválidos', () => { expect(swipesOf(undefined)).toEqual(DEFAULT_SWIPES); expect(swipesOf({ up: 'session', down: 'xx' as never })).toEqual({ ...DEFAULT_SWIPES, up: 'session' }); });
  it('todo atalho de teclado também pode ser gesto', () => { for (const k of KEY_ACTIONS) expect(SWIPE_ACTIONS.some((a) => a.id === k.id)).toBe(true); });
});
it('timer com cabo: método próprio e fonte do Smart Cube, inclusive no Blind', () => { expect(methodOf({ method: 'p2' }, {}, false)).toBe('p2'); expect(sourceOf({ clock: 'p2', event: '333bf' })).toBe('p2'); });
