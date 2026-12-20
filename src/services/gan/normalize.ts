/** Eventos padronizados emitidos pela camada Bluetooth. A UI 3D e o multiplayer só conhecem estes tipos. */
export type CubeEvent =
  | { type: 'facelets'; facelets: string; serial: number; at?: number }
  | { type: 'move'; move: string; serial: number; localTs: number | null; cubeTs: number | null; at?: number }
  | { type: 'hardware'; name?: string }
  | { type: 'battery'; level: number }
  | { type: 'disconnect' };
