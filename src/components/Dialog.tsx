import { useEffect, useRef, useState, type ReactNode } from 'react';
/** Janela modal nativa: Esc, foco e fundo por conta do navegador. Com uma aberta, o timer ignora o teclado. */
/** `footer`: ações que ficam sempre visíveis, presas ao pé da janela mesmo com rolagem. */
export function Dialog({ title, wide, onClose, footer, children }: { title: string; wide?: boolean; onClose(): void; footer?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  // showModal leva o foco ao primeiro botão (o de fechar): o React não repassa autoFocus ao navegador, então o campo marcado é focado aqui.
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); d.querySelector<HTMLElement>('[data-autofocus]')?.focus(); return () => d.close(); }, []);
  return (<dialog ref={ref} className={wide ? 'dlg wide' : 'dlg'} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
    <div className="dlg-in"><header className="dlg-head"><h2>{title}</h2><button className="icon" aria-label="Fechar" onClick={onClose}>✕</button></header>{children}{footer && <footer className="dlg-foot">{footer}</footer>}</div>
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
      <div className="row end"><button type="button" className="btn" data-autofocus={asks ? undefined : true} onClick={onClose}>Cancelar</button><button className={q.danger ? 'btn danger' : 'btn primary'} disabled={asks && !v.trim()}>{q.ok}</button></div>
    </form>
  </Dialog>);
}
