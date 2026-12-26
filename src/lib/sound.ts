import { LOCALE } from './i18n';
/** Sons curtos gerados na hora (sem arquivos) e avisos falados da inspeção. Sem permissão ou suporte, ficam em silêncio. */
let ctx: AudioContext | null = null;
function tone(freq: number, at: number, ms: number, gain = 0.15, type: OscillatorType = 'sine') {
  try {
    ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume();
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at / 1000, end = t + ms / 1000;
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.005); g.gain.setValueAtTime(gain, Math.max(t + 0.005, end - 0.02)); g.gain.linearRampToValueAtTime(0, end);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(end);
  } catch { /* sem áudio */ }
}
export const sound = {
  start: () => tone(880, 0, 70), stop: () => tone(587, 0, 110),
  alert: (n: 1 | 2) => { for (let i = 0; i < n; i++) tone(988, i * 160, 100, 0.2); },
};
export type PbSound = 'off' | 'classic' | 'fanfare' | 'arcade';
/** Som de recorde: [frequência, início, duração] de cada nota. */
const RECORD: Record<Exclude<PbSound, 'off'>, { type: OscillatorType; gain: number; notes: [number, number, number][] }> = {
  classic: { type: 'sine', gain: 0.15, notes: [[523, 0, 120], [659, 110, 120], [784, 220, 120], [1047, 330, 320]] },
  fanfare: { type: 'triangle', gain: 0.16, notes: [[392, 0, 110], [392, 130, 110], [392, 260, 110], [523, 390, 260], [466, 660, 130], [523, 800, 620], [659, 800, 620], [784, 800, 620]] },
  arcade: { type: 'square', gain: 0.05, notes: [[659, 0, 70], [784, 75, 70], [1319, 150, 70], [1047, 225, 70], [1175, 300, 70], [1568, 375, 260]] },
};
export const playRecord = (kind: PbSound) => { if (kind !== 'off') for (const [f, at, ms] of RECORD[kind].notes) tone(f, at, ms, RECORD[kind].gain, RECORD[kind].type); };
export function speak(text: string) { try { const u = new SpeechSynthesisUtterance(text); u.lang = LOCALE; u.rate = 1.15; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* sem voz */ } }
