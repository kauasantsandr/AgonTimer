/** Eventos padronizados emitidos pela camada Bluetooth. A UI 3D e o multiplayer só conhecem estes tipos. */
export type CubeEvent =
  | { type: 'facelets'; facelets: string; serial: number; at?: number }
  | { type: 'move'; move: string; serial: number; localTs: number | null; cubeTs: number | null; at?: number }
  | { type: 'hardware'; name?: string; /** nome Bluetooth do aparelho */ device?: string }
  | { type: 'battery'; level: number }
  /** orientação (quaternion cru do cubo); só nos modelos com giroscópio */
  | { type: 'gyro'; q: { x: number; y: number; z: number; w: number }; /** chegada, no relógio do navegador */ at?: number }
  | { type: 'disconnect' };
