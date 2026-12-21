import { describe, expect, it } from 'vitest';
import { cubeModel, timerModel } from '../src/services/gan/models';
describe('nome comercial dos aparelhos', () => {
  it('reconhece códigos de hardware e nomes Bluetooth', () => {
    expect(cubeModel('icS')).toBe('GAN356 i Carry S'); expect(cubeModel('icS\0\0', 'GANicS_1')).toBe('GAN356 i Carry S'); expect(cubeModel('\0\0')).toBeUndefined(); expect(cubeModel('GANicS_1A2B')).toBe('GAN356 i Carry S');
    expect(cubeModel('GANi4-77')).toBe('GAN356 i4'); expect(cubeModel('xyz', 'GANi3_01')).toBe('GAN356 i3'); expect(cubeModel('GAN12uiFP')).toBe('GAN12 ui FreePlay');
    expect(cubeModel('ABC')).toBe('ABC'); expect(cubeModel()).toBeUndefined();
    expect(timerModel('GAN Halo 1')).toBe('GAN Halo Smart Timer'); expect(timerModel('GAN-T')).toBe('GAN Smart Timer');
  });
});
