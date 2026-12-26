/**
 * Orientação física do Smart Cube (giroscópio), fora do React: chega dezenas de vezes por segundo.
 * O 3D assina e lê direto daqui. A calibração toma a pose atual como "branco em cima, verde na frente".
 */
export interface Quat { x: number; y: number; z: number; w: number }
const ID: Quat = { x: 0, y: 0, z: 0, w: 1 };
export const mul = (a: Quat, b: Quat): Quat => ({
  w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z, x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
  y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
});
const inv = (q: Quat): Quat => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
/** Eixos do GAN → eixos do 3D (y para cima), como no kitsune-cube. */
export const fromGan = (q: Quat): Quat => ({ x: q.x, y: q.z, z: -q.y, w: q.w });
let raw: Quat | null = null, offset: Quat | null = null, current: Quat | null = null;
/** Amostras já calibradas, para a solve que terminar (cerca de 15 minutos a 60 por segundo). Só são gravadas junto com uma solve. */
const KEEP = 54_000; let log: { at: number; q: Quat }[] = [];
const subs = new Set<(q: Quat | null) => void>();
const emit = () => subs.forEach((f) => f(current));
export const gyro = {
  /** Amostra crua do cubo. A primeira da conexão calibra sozinha. `at`: quando ela chegou, no mesmo relógio do horário local dos giros. */
  push(q: Quat, at?: number) {
    const n = Math.hypot(q.x, q.y, q.z, q.w); if (!(n > 0.1)) return; // amostra vazia ou inválida: girar com ela deformaria o cubo
    raw = fromGan({ x: q.x / n, y: q.y / n, z: q.z / n, w: q.w / n }); offset ??= inv(raw); current = mul(offset, raw); if (at != null) { log.push({ at, q: current }); if (log.length > KEEP * 1.2) log = log.slice(-KEEP); } emit(); },
  samples: () => log,
  calibrate() { if (!raw) return; offset = inv(raw); current = ID; log = []; emit(); },
  /** Cubo desconectado: volta à vista fixa. */
  clear() { raw = offset = current = null; log = []; emit(); },
  get: () => current,
  subscribe(f: (q: Quat | null) => void) { subs.add(f); return () => { subs.delete(f); }; },
};
