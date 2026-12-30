// Tipos mínimos do aes-js: ECB no timer e no cubo da QiYi, CBC no cubo da MoYu e no GAN simulado dos testes.
declare module 'aes-js' {
  interface Cipher { encrypt(b: Uint8Array | number[]): Uint8Array; decrypt(b: Uint8Array | number[]): Uint8Array }
  export const ModeOfOperation: { cbc: new (key: number[] | Uint8Array, iv: number[] | Uint8Array) => Cipher; ecb: new (key: number[] | Uint8Array) => Cipher };
}
