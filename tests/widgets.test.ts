import { describe, it, expect } from 'vitest';
import { mergeLayout, patchWidget, placeWidget } from '../src/widgets/layout';
const ids = ['a', 'b', 'c'];
describe('disposição dos widgets', () => {
  it('sem nada salvo, ou com dado inválido, mostra todos', () => { for (const x of [undefined, null, 'x', {}, [null, 3, {}]]) expect(mergeLayout(ids, x)).toEqual(ids.map((id) => ({ id, on: true, open: true }))); });
  it('mantém ordem e escolhas, ignora desconhecidos e repetidos, e acrescenta os novos', () => expect(mergeLayout(ids, [{ id: 'c', on: false, open: true }, { id: 'zz', on: true, open: true }, { id: 'a', on: true, open: false }, { id: 'c', on: true, open: true }])).toEqual([{ id: 'c', on: false, open: true }, { id: 'a', on: true, open: false }, { id: 'b', on: true, open: true }]));
  it('alterar afeta só o widget escolhido', () => { const l = mergeLayout(ids, []); expect(patchWidget(l, 'b', { on: false }).filter((w) => !w.on).map((w) => w.id)).toEqual(['b']); });
});
describe('bandeja', () => {
  it('widgets novos opcionais começam escondidos, sem mexer no que foi salvo', () => { expect(mergeLayout(ids, undefined, ['c']).filter((w) => w.on).map((w) => w.id)).toEqual(['a', 'b']); expect(mergeLayout(ids, [{ id: 'c', on: true }], ['c'])[0]).toEqual({ id: 'c', on: true, open: true }); });
  it('arrastar leva o widget ao lugar do outro', () => { const l = mergeLayout(ids, []); expect(placeWidget(l, 'c', 'a').map((w) => w.id)).toEqual(['c', 'a', 'b']); expect(placeWidget(l, 'a', 'c').map((w) => w.id)).toEqual(['b', 'c', 'a']); expect(placeWidget(l, 'a', 'zz')).toBe(l); });
});
import { widgetFits, widgetForEvent } from '../src/widgets/fits';
describe('widgets por sessão', () => {
  it('Solve ao vivo só no Smart Cube', () => { expect(widgetFits('live', '333', 'cube')).toBe(true); expect(widgetFits('live', '333', 'keys')).toBe(false); expect(widgetFits('live', '333', 'gan')).toBe(false); });
  it('Cruz ótima só no 3x3; Fases só no Smart Cube; Meta fora do Multi-Blind', () => { expect(widgetFits('cross', '333', 'keys')).toBe(true); expect(widgetFits('cross', '444', 'keys')).toBe(false); expect(widgetFits('stages', '333', 'keys')).toBe(false); expect(widgetFits('goal', '333mbf', 'keys')).toBe(false); });
  it('os do 3x3 não são oferecidos em outros quebra-cabeças; no 3x3, são, mesmo fora do método Smart Cube', () => { for (const id of ['cross', 'live', 'stages']) { for (const e of ['222', 'minx', 'relay', '444']) expect(widgetForEvent(id, e), id + e).toBe(false); expect(widgetForEvent(id, '333')).toBe(true); } expect(widgetFits('live', '222', 'cube')).toBe(false); expect(widgetForEvent('info', 'minx')).toBe(true); });
  it('Dispositivos somem no FMC e no Multi-Blind; o desenho, só no Multi-Blind', () => {
    expect(widgetFits('devices', '333fm', 'keys')).toBe(false); expect(widgetFits('cube', '333fm', 'keys')).toBe(true);
    for (const id of ['devices', 'cube']) { expect(widgetFits(id, '333mbf', 'type')).toBe(false); expect(widgetFits(id, 'minx', 'keys')).toBe(true); }
    expect(widgetFits('info', '333mbf', 'keys')).toBe(true);
  });
});
