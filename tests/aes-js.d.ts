// Tipos mínimos do aes-js (dependência da gan-web-bluetooth), usado só pelo cubo simulado em ganCube.test.ts.
declare module 'aes-js' {
  export const ModeOfOperation: { cbc: new (key: number[] | Uint8Array, iv: number[] | Uint8Array) => { encrypt(b: Uint8Array): Uint8Array; decrypt(b: Uint8Array): Uint8Array } };
}
