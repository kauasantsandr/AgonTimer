import { describe, expect, it } from 'vitest';
import { cubeConnectError } from '../src/services/gan/cube';

describe('cubeConnectError', () => {
  it('explica em português a falta do MAC do cubo', () => {
    const e = cubeConnectError(new Error('Unable to determine cube MAC address, connection is not possible!'));
    expect(e.message).toMatch(/endereço Bluetooth \(MAC\)/);
  });
  it('mantém os outros erros como vieram', () => {
    const original = new Error('User cancelled the requestDevice() chooser.');
    expect(cubeConnectError(original)).toBe(original);
    expect(cubeConnectError('falhou').message).toBe('falhou');
  });
});
