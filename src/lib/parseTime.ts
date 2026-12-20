/** Converte um tempo digitado em ms. Só dígitos preenchem da direita para a esquerda ("1234" = 12.34, "10234" = 1:02.34);
 *  com separador vale o formato usual ("12.34", "12,3", "1:02.34"). Retorna null se for inválido ou zero. */
export function parseTime(text: string): number | null {
  const s = text.trim(); let ms: number;
  if (/^\d{1,7}$/.test(s)) { const n = +s; ms = Math.floor(n / 10000) * 60000 + (n % 10000) * 10; }
  else {
    const m = /^(?:(\d{1,3}):)?(\d{1,5})(?:[.,](\d{1,3}))?$/.exec(s);
    if (!m || (m[1] !== undefined && +m[2] > 59)) return null;
    ms = +(m[1] ?? 0) * 60000 + +m[2] * 1000 + +(m[3] ?? '').padEnd(3, '0');
  }
  return ms > 0 ? ms : null;
}
