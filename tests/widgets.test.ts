import { describe, it, expect } from 'vitest';
import { mergeLayout, moveWidget, patchWidget } from '../src/widgets/layout';
const ids = ['a', 'b', 'c'];
describe('disposição dos widgets', () => {
  it('sem nada salvo, ou com dado inválido, mostra todos', () => { for (const x of [undefined, null, 'x', {}, [null, 3, {}]]) expect(mergeLayout(ids, x)).toEqual(ids.map((id) => ({ id, on: true, open: true }))); });
  it('mantém ordem e escolhas, ignora desconhecidos e repetidos, e acrescenta os novos', () => expect(mergeLayout(ids, [{ id: 'c', on: false, open: true }, { id: 'zz', on: true, open: true }, { id: 'a', on: true, open: false }, { id: 'c', on: true, open: true }])).toEqual([{ id: 'c', on: false, open: true }, { id: 'a', on: true, open: false }, { id: 'b', on: true, open: true }]));
  it('mover e alterar afetam só o widget escolhido', () => { const l = mergeLayout(ids, []); expect(moveWidget(l, 'a', 1).map((w) => w.id)).toEqual(['b', 'a', 'c']); expect(moveWidget(l, 'a', -1)).toBe(l); expect(moveWidget(l, 'c', 1)).toBe(l); expect(patchWidget(l, 'b', { on: false }).filter((w) => !w.on).map((w) => w.id)).toEqual(['b']); });
});
import { widgetFits } from '../src/widgets/fits';
describe('widgets por sessão', () => {
  it('Solve ao vivo só no Smart Cube', () => { expect(widgetFits('live', '333', 'cube')).toBe(true); expect(widgetFits('live', '333', 'keys')).toBe(false); expect(widgetFits('live', '333', 'gan')).toBe(false); });
  it('Dispositivos e desenho somem no FMC e no Multi-Blind', () => {
    for (const id of ['devices', 'cube']) { expect(widgetFits(id, '333fm', 'keys')).toBe(false); expect(widgetFits(id, '333mbf', 'type')).toBe(false); expect(widgetFits(id, 'minx', 'keys')).toBe(true); }
    expect(widgetFits('info', '333mbf', 'keys')).toBe(true);
  });
});
