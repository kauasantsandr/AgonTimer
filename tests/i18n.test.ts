import { readFileSync, readdirSync } from 'node:fs';
import { parseAst } from 'vite';
import { describe, expect, it } from 'vitest';
import { en } from '../src/lib/i18n.en';
import { es } from '../src/lib/i18n.es';
import { fill, keyOf, langOf, tl } from '../src/lib/i18n';
const files = readdirSync('src', { recursive: true }).map((f) => 'src/' + String(f).replaceAll('\\', '/')).filter((f) => /\.tsx?$/.test(f) && !/\.d\.ts$|\/i18n/.test(f));
/** Textos do código: os marcados com tl e os soltos que têm acento (só português tem acento por aqui). */
const used = new Set<string>(), loose: string[] = [];
/** Só para diagnóstico no console ou dado de terceiros: não aparecem na interface. */ const INTERNAL = /services\/gan\/(mac|cube)\.ts$/;
for (const f of files) {
  const walk = (n: any, inTl = false): void => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) return n.forEach((x) => walk(x, inTl));
    if (n.type === 'TaggedTemplateExpression' && n.tag.name === 'tl') { used.add(keyOf(n.quasi.quasis.map((q: any) => q.value.cooked))); return walk(n.quasi.expressions); }
    const s = n.type === 'JSXText' || (n.type === 'Literal' && typeof n.value === 'string') ? n.value : n.type === 'TemplateElement' ? n.value.cooked : '';
    if (/[À-ÖØ-ú]/.test(s) && !INTERNAL.test(f)) loose.push(`${f}: ${s.trim()}`);
    for (const k in n) if (k !== 'parent' && k !== 'type') walk(n[k]);
  };
  walk(parseAst(readFileSync(f, 'utf8'), { lang: f.endsWith('x') ? 'tsx' : 'ts' }).body);
}
const holes = (s: string) => (s.match(/\{\d+\}/g) ?? []).sort().join(), edges = (s: string) => [/^\s*/.exec(s)![0], /\s*$/.exec(s)![0]];
describe('idiomas', () => {
  it('todo texto com acento passa por tl', () => { expect(used.size).toBeGreaterThan(900); expect(loose).toEqual([]); });
  for (const [lang, dict] of Object.entries({ en, es })) {
    it(`${lang}: nenhum texto sem tradução, e nenhuma tradução sobrando`, () => { expect([...used].filter((k) => !dict[k])).toEqual([]); expect(Object.keys(dict).filter((k) => !used.has(k))).toEqual([]); });
    it(`${lang}: mesmos valores e espaços nas pontas`, () => { for (const [k, v] of Object.entries(dict)) { expect(holes(v), k).toBe(holes(k)); expect(edges(v), k).toEqual(edges(k)); } });
    it(`${lang}: as palavras de confirmação são maiúsculas e sem acento`, () => { for (const w of ['EXCLUIR', 'RESETAR', 'SUBSTITUIR']) expect(dict[w]).toMatch(/^[A-Z]+$/); });
    it(`${lang}: o aviso "ainda não respondeu" é achado dentro do texto maior`, () => { const long = Object.keys(dict).find((k) => k.startsWith('O timer conectou, mas ainda não respondeu'))!; expect(dict[long]).toContain(dict['ainda não respondeu']); });
  }
  it('sem navegador, fica em português; vazio, nulo e booleano não aparecem', () => { expect(tl`Solve ${3} excluído`).toBe('Solve 3 excluído'); expect(fill('a{0}b{1}c{2}', [null, false, 0])).toBe('abc0'); });
  it('primeira visita segue o navegador', () => { expect([langOf('pt-PT'), langOf('es-MX'), langOf('en-GB'), langOf('de'), langOf(undefined)]).toEqual(['pt', 'es', 'en', 'en', 'en']); });
});
