import { useEffect, useState } from 'react';
/** Copia um texto e confirma no próprio botão por um instante. */
export function CopyButton({ text, label, primary }: { text: string | null; label: string; primary?: boolean }) {
  const [done, setDone] = useState<'' | 'Copiado' | 'Sem permissão'>('');
  useEffect(() => { if (!done) return; const t = setTimeout(() => setDone(''), 1500); return () => clearTimeout(t); }, [done]);
  const copy = async () => { if (text == null) return; try { await navigator.clipboard.writeText(text); setDone('Copiado'); } catch { setDone('Sem permissão'); } };
  return <button type="button" className={primary ? 'btn primary' : 'btn'} disabled={text == null} onClick={copy}>{done ? (done === 'Copiado' ? '✓ Copiado' : done) : label}</button>;
}
