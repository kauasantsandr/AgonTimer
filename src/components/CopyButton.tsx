import { useEffect, useState } from 'react';
import { Icon } from './Icon';
/** Copia um texto e confirma no próprio botão por um instante. */
export function CopyButton({ text, label, primary, flat, short }: { /** na tela pequena, só a prancheta */ short?: boolean; text: string | null; label: string; primary?: boolean; /** discreto, sem fundo */ flat?: boolean }) {
  const [done, setDone] = useState<'' | 'Copiado' | 'Sem permissão'>('');
  useEffect(() => { if (!done) return; const t = setTimeout(() => setDone(''), 1500); return () => clearTimeout(t); }, [done]);
  const copy = async () => { if (text == null) return; try { await navigator.clipboard.writeText(text); setDone('Copiado'); } catch { setDone('Sem permissão'); } };
  if (short) return <button type="button" className="btn flat" aria-label={done || label} title={label} disabled={text == null} onClick={copy}>{done === 'Copiado' ? '✓' : <span className="xs-only"><Icon name="clip" size={17} /></span>}<span className={done === 'Sem permissão' ? undefined : 'xs-off'}>{done || label}</span></button>;
  return <button type="button" className={primary ? 'btn primary' : flat ? 'btn flat' : 'btn'} disabled={text == null} onClick={copy}>{done ? (done === 'Copiado' ? '✓ Copiado' : done) : label}</button>;
}
