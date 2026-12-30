/**
 * Idiomas. O texto em português, escrito no próprio código com tl`…`, é a chave; os outros idiomas ficam em i18n.en.ts e i18n.es.ts,
 * com {0}, {1}… no lugar dos valores (a ordem pode mudar). tests/i18n.test.ts acusa texto sem tradução.
 * O idioma é lido uma vez, ao abrir: trocar recarrega a página, e por isso até constantes de módulo podem usar tl.
 */
export type Lang = 'pt' | 'en' | 'es';
export const LANGS: { id: Lang; label: string }[] = [{ id: 'pt', label: 'Português' }, { id: 'en', label: 'English' }, { id: 'es', label: 'Español' }];
/** Começa com `agontimer.`: o reset do app também a apaga. */ const KEY = 'agontimer.lang';
export const langOf = (code: string | null | undefined): Lang => (/^pt/i.test(code ?? '') ? 'pt' : /^es/i.test(code ?? '') ? 'es' : 'en');
/** Escolha salva. Na primeira visita, o idioma do navegador; quem já usava o app continua em português até trocar. */
function start(): Lang {
  try {
    const saved = localStorage.getItem(KEY); if (LANGS.some((l) => l.id === saved)) return saved as Lang;
    const first = localStorage.getItem('cubing.v2') ? 'pt' : langOf(navigator.language); localStorage.setItem(KEY, first); return first;
  } catch { return 'pt'; } // testes, ou navegador sem armazenamento
}
export const LANG = start();
/** Para datas, números e voz. */ export const LOCALE = { pt: 'pt-BR', en: 'en-US', es: 'es-ES' }[LANG];
export function setLang(l: Lang) { localStorage.setItem(KEY, l); location.reload(); }
let dict: Record<string, string> = {};
/** Baixa só o idioma em uso, antes de o app abrir (main.tsx). Sem ele, o texto fica em português. */
export async function loadDict() { try { if (LANG === 'en') dict = (await import('./i18n.en')).en; else if (LANG === 'es') dict = (await import('./i18n.es')).es; } catch (e) { console.info('[AgonTimer]', e); } }
export const fill = (text: string, vals: unknown[]) => text.replace(/\{(\d+)\}/g, (_, i) => { const v = vals[+i]; return v == null || typeof v === 'boolean' ? '' : String(v); });
export const keyOf = (parts: readonly string[]) => parts.map((p, i) => (i ? `{${i - 1}}` : '') + p).join('');
/** Traduz um texto da interface: tl`Solve ${n} excluído`. */
export function tl(parts: TemplateStringsArray, ...vals: unknown[]): string {
  const key = keyOf(parts); return fill(dict[key] ?? key, vals);
}
