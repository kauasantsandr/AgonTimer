import { LOCALE, tl } from '../lib/i18n';
import { dayKey, dayTime, spanOf, type Span } from '../lib/insights';
export interface SpanPref { by: Span | 'all'; from?: string; to?: string }
/** Primeiro e último dia do período escolhido; vazio não limita. `back`: quantos períodos atrás. */
export const spanDays = (p: SpanPref, back: number, now = Date.now()): { from: string; to: string } => (p.by === 'all' ? { from: '', to: '' } : p.by === 'custom' ? { from: p.from ?? '', to: p.to ?? '' } : spanOf(p.by, now, back));
/** Setas para andar entre dias, semanas ou meses; no período personalizado, as duas datas. */
export function SpanNav({ pref, back, onBack, onDates }: { pref: SpanPref; back: number; onBack(n: number): void; onDates(p: { from?: string; to?: string }): void }) {
  if (pref.by === 'all') return null;
  const { from, to } = spanDays(pref, back), today = dayKey(Date.now()), date = (k: string, o: Intl.DateTimeFormatOptions) => new Date(dayTime(k)).toLocaleDateString(LOCALE, o), short = { day: '2-digit', month: 'short' } as const;
  if (pref.by === 'custom') return <div className="count-dates"><label>{tl`De`}<input type="date" value={from} max={to || today} onChange={(e) => onDates({ from: e.target.value })} /></label><label>{tl`Até`}<input type="date" value={to} min={from || undefined} max={today} onChange={(e) => onDates({ to: e.target.value })} /></label></div>;
  const label = pref.by === 'day' ? (back === 0 ? tl`Hoje` : back === 1 ? tl`Ontem` : date(from, { weekday: 'short', ...short, year: 'numeric' })) : pref.by === 'week' ? `${date(from, short)} a ${date(to, short)}` : date(from, { month: 'long', year: 'numeric' });
  return <div className="count-nav"><button className="icon" aria-label={tl`Período anterior`} onClick={() => onBack(back + 1)}>←</button><b>{label}</b><button className="icon" aria-label={tl`Período seguinte`} disabled={!back} onClick={() => onBack(back - 1)}>→</button></div>;
}
