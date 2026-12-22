import { describe, it, expect } from 'vitest';
import type { Session, Settings } from '../src/types';
import { effective, scopeOf, splitPatch, withScope } from '../src/lib/scope';
import { PARTS, isHidden, preset, presetOf } from '../src/timer/hide';
import { inspects, methodOf, sourceOf } from '../src/timer/mode';
import { runningText } from '../src/timer/TimerDisplay';
const set: Settings = { theme: 'dark', insp: true, hold: 300, name: 'A', serverUrl: 'x' }, ses: Session = { id: 's1', name: 'S', event: '333', solves: [] };
describe('ajustes globais ou por sessão', () => {
  it('sem trocas, a sessão usa os globais (o mesmo objeto)', () => { expect(effective(set, undefined)).toBe(set); expect(effective(set, {})).toBe(set); });
  it('passar para a sessão parte do valor em uso; voltar ao global esquece a troca', () => {
    const own = withScope(ses, set, 'hold', 'session'); expect(own.set).toEqual({ hold: 300 }); expect(scopeOf(own, 'hold')).toBe('session'); expect(scopeOf(own, 'upd')).toBe('global');
    const back = withScope({ ...own, set: { hold: 700 } }, set, 'hold', 'global'); expect(back.set).toBeUndefined(); expect(effective(set, back.set).hold).toBe(300);
    expect(withScope(ses, set, 'hold', 'global')).toBe(ses);
  });
  it('um ajuste desligado na sessão vale mesmo com o global ligado', () => expect(effective({ ...set, inspOn: true }, { inspOn: false }).inspOn).toBe(false));
  it('cada alteração vai para onde o ajuste vale', () => expect(splitPatch({ set: { hold: 1 } }, { hold: 500, sounds: true })).toEqual({ own: { hold: 500 }, global: { sounds: true } }));
  it('método e fonte: o da sessão vence o global', () => {
    expect(methodOf({}, { entry: 'gan' }, true)).toBe('gan'); expect(methodOf({ method: 'type' }, { entry: 'gan' }, true)).toBe('type'); expect(methodOf({}, { entry: 'cube' }, false)).toBe('keys');
    expect(sourceOf({ event: '333' }, { clock: 'gan' })).toBe('gan'); expect(sourceOf({ event: '333bf' }, { clock: 'cube' })).toBe('keys'); expect(sourceOf({ event: '333', clock: 'keys' }, { clock: 'gan' })).toBe('keys');
  });
});
describe('o que esconder durante a solve', () => {
  const ids = [...PARTS.map((p) => p.id), 'w:cube', 'w:live'];
  it('por padrão, o Solve ao vivo (TPS) continua na tela', () => { expect(isHidden({}, 'w:live')).toBe(false); expect(isHidden({}, 'w:cube')).toBe(true); expect(isHidden({}, 'session')).toBe(true); });
  it('respeita quem já tinha pedido para não esconder nada', () => { expect(ids.some((id) => isHidden({ focus: false }, id))).toBe(false); expect(isHidden({ focus: false, hide: { session: true } }, 'session')).toBe(true); });
  it('quem escolheu não esconder nada também vê os widgets que surgirem depois', () => { expect(isHidden({ hide: { session: false, nav: false } }, 'w:novo')).toBe(false); expect(isHidden({ hide: { session: true } }, 'w:novo')).toBe(true); });
  it('escolhas prontas são reconhecidas; uma mistura não é nenhuma', () => { for (const p of ['none', 'default', 'focus'] as const) expect(presetOf({ hide: preset(p, ids) }, ids)).toBe(p); expect(presetOf({ hide: { ...preset('focus', ids), scramble: false } }, ids)).toBeNull(); });
});
describe('inspeção e tempo correndo', () => {
  it('só quando ligada, fora do Blind e com alguém para iniciar', () => { expect(inspects({}, '333', 'keys')).toBe(false); expect(inspects({ inspOn: true }, '333', 'gan')).toBe(true); for (const e of ['333bf', '444bf', '555bf']) expect(inspects({ inspOn: true }, e, 'keys')).toBe(false); expect(inspects({ inspOn: true }, '333', 'cube')).toBe(false); });
  it('precisão só na exibição', () => { expect(runningText(72345, undefined)).toBe('1:12.34'); expect(runningText(72345, 'ds')).toBe('1:12.3'); expect(runningText(72345, 's')).toBe('1:12'); expect(runningText(950, 's')).toBe('0'); expect(runningText(950, 'off')).toBe('…'); });
});
