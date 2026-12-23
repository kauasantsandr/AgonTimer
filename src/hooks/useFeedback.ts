import { tl } from '../lib/i18n';
import { useEffect, useRef } from 'react';
import type { Core } from '../timer/core';
import type { Settings } from '../types';
import { DEFAULTS } from '../lib/scope';
import { sound, speak } from '../lib/sound';
/** Avisos da inspeção aos 8 e aos 12 s, como o juiz faz na WCA. */
const ALERTS = [8, 12] as const;
/** Sons do timer. Só reage ao núcleo: não inicia, não para e não grava nada. */
export function useFeedback(core: Core, set: Settings, /** solve que bateu recorde, ou null */ record: string | null) {
  const S = useRef(set); S.current = set;
  const was = useRef(core.phase), heard = useRef(record);
  useEffect(() => {
    const from = was.current; was.current = core.phase; if (!S.current.sounds || from === core.phase) return;
    if (core.phase === 'running') sound.start(); else if (from === 'running' && core.ms != null) sound.stop();
  }, [core.phase, core.ms]);
  useEffect(() => {
    if (record && record !== heard.current && S.current.sounds) { const t = setTimeout(sound.record, 180); heard.current = record; return () => clearTimeout(t); }
    heard.current = record;
  }, [record]);
  useEffect(() => { // inspAt some quando o solve começa ou a inspeção é cancelada
    if (core.inspAt == null) return;
    const kind = set.inspAlert ?? DEFAULTS.inspAlert, limit = set.inspS ?? DEFAULTS.inspS; if (kind === 'off') return;
    const ts = ALERTS.flatMap((s, i) => { const wait = core.inspAt! + s * 1000 - performance.now(); return s < limit && wait > 0 ? [setTimeout(() => (kind === 'voice' ? speak(tl`${s} segundos`) : sound.alert((i + 1) as 1 | 2)), wait)] : []; });
    return () => ts.forEach(clearTimeout);
  }, [core.inspAt, set.inspAlert, set.inspS]);
}
