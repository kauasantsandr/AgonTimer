import { tl } from './i18n';
import type { Session } from '../types';
import { EVENTS } from '../services/scrambles';
// Só os nomes que as versões antigas davam (as 17 da WCA): um nome como "Kilominx", criado agora, é escolha da pessoa.
const LABELS = new Set(EVENTS.filter((e) => e.group === 'wca' && e.id !== 'fto').map((e) => e.label));
/**
 * Sessões antigas criadas com o nome da modalidade ("2x2", "3x3"…) passam a se chamar "Sessão N", com o primeiro número
 * livre dentro da modalidade. Nomes escolhidos pela pessoa ficam como estão. Sem nada a mudar, devolve a mesma lista.
 */
export function renameLegacySessions(sessions: Session[]): Session[] {
  if (!sessions.some((s) => LABELS.has(s.name))) return sessions;
  const taken = new Map<string, Set<string>>();
  for (const s of sessions) if (!LABELS.has(s.name)) (taken.get(s.event) ?? taken.set(s.event, new Set()).get(s.event)!).add(s.name);
  return sessions.map((s) => {
    if (!LABELS.has(s.name)) return s;
    const used = taken.get(s.event) ?? taken.set(s.event, new Set()).get(s.event)!;
    let n = 1; while (used.has(tl`Sessão ${n}`)) n++;
    used.add(tl`Sessão ${n}`); return { ...s, name: tl`Sessão ${n}` };
  });
}
