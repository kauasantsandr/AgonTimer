import { tl } from '../lib/i18n';
import { motion } from '../lib/motion';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
/** Ao fechar, uma cópia sem interação some aos poucos: a janela de verdade já saiu, e nada espera a animação. */
function ghost(d: HTMLDialogElement) {
  if (!motion() || !d.open) return; const r = d.getBoundingClientRect(), z = d.currentCSSZoom ?? 1, g = document.createElement('div'), top = d.scrollTop; g.className = d.className + ' ghost'; g.append(...[...d.childNodes].map((x) => x.cloneNode(true)));
  g.inert = true; g.setAttribute('aria-hidden', 'true'); g.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id')); Object.assign(g.style, { left: `${r.x / z}px`, top: `${r.y / z}px`, width: `${r.width / z}px`, height: `${r.height / z}px` });
  queueMicrotask(() => { if (d.isConnected) return; document.body.append(g); g.scrollTop = top; g.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(10px) scale(.97)' }], { duration: 240 * motion(), easing: 'ease-in', fill: 'forwards' }).finished.finally(() => g.remove()); });
}
/** Janela modal nativa: Esc, foco e fundo por conta do navegador. Com uma aberta, o timer ignora o teclado. */
/** `footer`: ações que ficam sempre visíveis, presas ao pé da janela mesmo com rolagem. */
export function Dialog({ title, wide, className, onClose, footer, children }: { title: string; wide?: boolean; className?: string; onClose(): void; footer?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  // showModal leva o foco ao primeiro botão (o de fechar): o React não repassa autoFocus ao navegador, então o campo marcado é focado aqui.
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); d.querySelector<HTMLElement>('[data-autofocus]')?.focus(); return () => d.close(); }, []);
  useLayoutEffect(() => { const d = ref.current!; return () => ghost(d); }, []);
  return (<dialog ref={ref} className={['dlg', wide && 'wide', className].filter(Boolean).join(' ')} aria-label={title} onCancel={(e) => { if (e.target !== ref.current) return; /* fechar o seletor de arquivos também dispara cancel */ e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
    <div className="dlg-in"><header className="dlg-head"><h2>{title}</h2><button className="icon" aria-label={tl`Fechar`} onClick={onClose}>✕</button></header>{children}{footer && <footer className="dlg-foot">{footer}</footer>}</div>
  </dialog>);
}
export interface Question { title: string; text?: string; /** presente: pede um texto, com este valor inicial */ value?: string; ok: string; danger?: boolean; onOk(value: string): void }
/** Confirmação ou pergunta de um campo só. */
export function Ask({ q, onClose }: { q: Question; onClose(): void }) {
  const [v, setV] = useState(q.value ?? ''); const asks = q.value != null;
  return (<Dialog title={q.title} onClose={onClose}>
    <form onSubmit={(e) => { e.preventDefault(); if (asks && !v.trim()) return; q.onOk(v.trim()); onClose(); }}>
      {q.text && <p className="sub">{q.text}</p>}
      {asks && <input data-autofocus className="full" aria-label={q.title} maxLength={60} value={v} onChange={(e) => setV(e.target.value)} />}
      <div className="row end"><button type="button" className="btn" data-autofocus={asks ? undefined : true} onClick={onClose}>{tl`Cancelar`}</button><button className={q.danger ? 'btn danger' : 'btn primary'} disabled={asks && !v.trim()}>{q.ok}</button></div>
    </form>
  </Dialog>);
}
/** Confirmação para excluir um solve, igual no atalho, no botão e nos detalhes. O foco começa em Cancelar. */
export const askDelete = (result: string, onOk: () => void): Question => ({ title: tl`Excluir o solve ${result}?`, text: tl`Dá para desfazer logo em seguida, no aviso que aparece embaixo.`, ok: tl`Excluir solve`, danger: true, onOk });
