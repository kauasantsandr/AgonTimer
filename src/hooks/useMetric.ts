import { useMemo } from 'react';
import { useApp } from '../store/AppStore';
import { avgDefs } from '../lib/averages';
import { metric, type Metric } from '../lib/result';
/** Modalidade da sessão com as médias que a pessoa escolheu mostrar. */
export function useMetric(): Metric {
  const { session, eff } = useApp(), key = eff.avgs?.join();
  return useMemo(() => { const m = metric(session.event); return { ...m, defs: avgDefs(m, eff.avgs) }; }, [session.event, key]); // eslint-disable-line
}
