import { useCallback, useEffect, useRef, useState } from 'react';
import { generateScramble, noScramble } from '../services/scrambles';

/** Scrambles da modalidade atual, com ou sem Smart Cube. O próximo é gerado com antecedência. */
/** Sem scramble no Multi-Blind: devolve vazio e não gera nada. */
export function useScramble(event: string, /** cubos do relay personalizado */ relay?: string) {
  const off = noScramble(event);
  const [hist, setHist] = useState<string[]>([]);
  const [i, setI] = useState(-1);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const next = useRef<Promise<string> | null>(null);
  const generation = useRef(0);
  /** Scramble fixo: repetido em todas as tentativas até a pessoa soltá-lo ou trocar de modalidade. */
  const [fixed, setFixed] = useState<string | null>(null), F = useRef(fixed), [turn, setTurn] = useState(0);
  const fix = (s: string | null) => { F.current = s; setFixed(s); setTurn((t) => t + 1); };

  const prefetch = useCallback(() => {
    const p = generateScramble(event, relay);
    p.catch(() => {}); // a falha é tratada por quem consumir a promessa
    next.current = p;
  }, [event, relay]);

  const advance = useCallback(async () => {
    if (F.current != null) return setTurn((t) => t + 1);
    const token = generation.current;
    setLoading(true);
    setFailed(false);
    try {
      if (off) { setHist(['']); setI(-2); return; }
      const s = await (next.current ?? generateScramble(event, relay));
      if (generation.current !== token) return;
      setHist((h) => [...h.slice(-1), s]); // o atual e o anterior: voltar vai só um passo
      setI(-2);
      if (!off) prefetch();
    } catch {
      // Falha na geração não deve quebrar a tela; o usuário pode tentar novamente.
      if (generation.current === token) { next.current = null; setFailed(true); }
    } finally {
      if (generation.current === token) setLoading(false);
    }
  }, [event, relay, off, prefetch]);

  useEffect(() => {
    generation.current++;
    F.current = null; setFixed(null);
    setHist([]);
    setI(-1);
    next.current = null;
    void advance();
    return () => { generation.current++; };
  }, [advance]);

  /** Coloca um scramble digitado ou colado no lugar do atual: vale para a próxima tentativa, e "Anterior" volta ao que estava. */
  const insert = (s: string) => {
    generation.current++; F.current = null; setFixed(null); // uma geração em andamento não passa por cima; o scramble dela fica para a tentativa seguinte
    setHist((h) => [...h.slice(-1), s]); setI(-2); setLoading(false); setFailed(false); setTurn((t) => t + 1);
    if (!next.current && !off) prefetch();
  };

  const idx = i === -2 ? hist.length - 1 : i;
  return {
    /** Vazio enquanto carrega ou se a geração falhou: nunca devolve o scramble já usado. */
    scramble: fixed ?? (loading || failed ? '' : (hist[idx] ?? '')),
    loading: loading && fixed == null,
    failed: failed && fixed == null,
    fixed, fix, insert, turn,
    hasPrev: idx > 0 && fixed == null,
    prev: () => setI(Math.max(0, idx - 1)),
    next: () => { if (!failed && idx < hist.length - 1) setI(idx + 1); else void advance(); },
    advance,
  };
}
