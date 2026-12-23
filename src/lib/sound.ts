import { LOCALE } from './i18n';
/** Sons curtos gerados na hora (sem arquivos) e avisos falados da inspeção. Sem permissão ou suporte, ficam em silêncio. */
let ctx: AudioContext | null = null;
function tone(freq: number, at: number, ms: number, gain = 0.15) {
  try {
    ctx ??= new AudioContext(); if (ctx.state === 'suspended') void ctx.resume();
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at / 1000, end = t + ms / 1000;
    o.frequency.value = freq; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.005); g.gain.setValueAtTime(gain, Math.max(t + 0.005, end - 0.02)); g.gain.linearRampToValueAtTime(0, end);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(end);
  } catch { /* sem áudio */ }
}
export const sound = {
  start: () => tone(880, 0, 70), stop: () => tone(587, 0, 110),
  record: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 110, i === 3 ? 320 : 120)),
  alert: (n: 1 | 2) => { for (let i = 0; i < n; i++) tone(988, i * 160, 100, 0.2); },
};
export function speak(text: string) { try { const u = new SpeechSynthesisUtterance(text); u.lang = LOCALE; u.rate = 1.15; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* sem voz */ } }
