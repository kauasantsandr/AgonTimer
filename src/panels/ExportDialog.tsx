import { tl } from '../lib/i18n';
import { useMemo } from 'react';
import { useApp } from '../store/AppStore';
import { Dialog } from '../components/Dialog';
import { CopyButton } from '../components/CopyButton';
import { useMetric } from '../hooks/useMetric';
import { sessionCsv, sessionText } from '../lib/share';
import { download, fileDate, fileName } from '../lib/download';
import { eventLabel } from '../services/scrambles';
/** Exporta a sessão atual: texto para colar numa conversa, ou CSV para planilha. */
export function ExportDialog({ onClose }: { onClose(): void }) {
  const { session: s } = useApp(), m = useMetric(), text = useMemo(() => sessionText(s.name, eventLabel(s.event), s.solves, m), [s, m]);
  const csv = () => download(`cubing-${fileName(`${eventLabel(s.event)}-${s.name}`)}-${fileDate()}.csv`, sessionCsv(s.solves, m), 'text/csv;charset=utf-8');
  return (<Dialog title={tl`Exportar ${s.name}`} onClose={onClose} footer={<><button className="btn" onClick={csv}>{tl`Baixar CSV`}</button><CopyButton primary label={tl`Copiar texto`} text={text} /></>}>
    <p className="sub">{tl`Texto para colar no Discord ou no WhatsApp:`}</p>
    <pre className="mono wrap export-txt" tabIndex={0}>{text}</pre>
    <p className="k">{tl`O CSV abre em planilhas e traz todos os solves, com scramble, comentário e tags. Para guardar tudo e restaurar depois, use Ajustes, Dados.`}</p>
  </Dialog>);
}
