import { useCallback, useEffect, useRef, useState } from 'react';
import { generateScramble, noScramble } from '../services/scrambles';

/** Scrambles da modalidade atual, com ou sem Smart Cube. O próximo é gerado com antecedência. */
/** Sem scramble no Multi-Blind: devolve vazio e não gera nada. */
export function useScramble(event: string) {
  const off = noScramble(event);
  const [hist, setHist] = useState<string[]>([]);
  const [i, setI] = useState(-1);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const next = useRef<Promise<string> | null>(null);
  const generation = useRef(0);

  const prefetch = useCallback(() => {
    const p = generateScramble(event);
    p.catch(() => {}); // a falha é tratada por quem consumir a promessa
    next.current = p;
  }, [event]);

  const advance = useCallback(async () => {
    const token = generation.current;
    setLoading(true);
    setFailed(false);
    try {
      if (off) { setHist(['']); setI(-2); return; }
      const s = await (next.current ?? generateScramble(event));
      if (generation.current !== token) return;
      setHist((h) => [...h, s]);
      setI(-2);
      if (!off) prefetch();
    } catch {
      // Falha na geração não deve quebrar a tela; o usuário pode tentar novamente.
      if (generation.current === token) { next.current = null; setFailed(true); }
    } finally {
      if (generation.current === token) setLoading(false);
    }
  }, [event, off, prefetch]);

  useEffect(() => {
    generation.current++;
    setHist([]);
    setI(-1);
    next.current = null;
    void advance();
    return () => { generation.current++; };
  }, [advance]);

  const idx = i === -2 ? hist.length - 1 : i;
  return {
    /** Vazio enquanto carrega ou se a geração falhou: nunca devolve o scramble já usado. */
    scramble: loading || failed ? '' : (hist[idx] ?? ''),
    loading,
    failed,
    hasPrev: idx > 0,
    prev: () => setI(Math.max(0, idx - 1)),
    next: () => { if (!failed && idx < hist.length - 1) setI(idx + 1); else void advance(); },
    advance,
  };
}
