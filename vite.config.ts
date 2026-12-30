import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { relative } from 'node:path';
import { createHash } from 'node:crypto';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import pkg from './package.json' with { type: 'json' };
// `vite --mode https` (npm run dev:https): HTTPS na rede local, para testar o Web Bluetooth no celular. Certificados: scripts/dev-cert.sh.
const https = (mode: string) => mode === 'https' ? { key: readFileSync('.cert/dev-key.pem'), cert: readFileSync('.cert/dev-cert.pem') } : undefined;
/** Service worker: grava dist/sw.js com a lista de tudo o que o build gerou, inclusive os pedaços e o worker de scrambles, para funcionar sem internet. */
const offline = (out = 'dist'): Plugin => ({
  name: 'cubing-offline', apply: 'build', enforce: 'post', configResolved(c) { out = c.build.outDir; },
  closeBundle() {
    const files = readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && f.name !== 'sw.js').map((f) => '/' + relative(out, `${f.parentPath}/${f.name}`).replace(/\\/g, '/')).sort();
    const version = createHash('sha256').update(files.map((f) => f + createHash('sha256').update(readFileSync(out + f)).digest('hex')).join()).digest('hex').slice(0, 12);
    const list = files.map((f) => (f === '/index.html' ? '/' : f));
    writeFileSync(`${out}/sw.js`, readFileSync('scripts/sw.js', 'utf8').replace('= __FILES__', () => '= ' + JSON.stringify(list)).replace("'cubing-__VERSION__'", `'cubing-${version}'`));
  },
});
/** O app fica num pedaço carregado depois do idioma (main.tsx). O aviso no HTML faz o navegador baixá-lo junto com a entrada, sem esperar por ela. */
const early = (): Plugin => ({
  name: 'agontimer-early', apply: 'build',
  transformIndexHtml: { order: 'post', handler(_, { bundle }) {
    const list = Object.values(bundle ?? {}), app = list.find((c) => c.type === 'chunk' && c.facadeModuleId?.endsWith('/src/boot.tsx')); if (app?.type !== 'chunk') throw new Error('boot.tsx não virou um pedaço próprio');
    return [app.fileName, ...app.imports].map((f) => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: '/' + f }, injectTo: 'head' as const }));
  } },
});
export default defineConfig(({ mode }) => ({
  plugins: [react(), early(), offline()],
  // Versão do app (src/version.ts). A fonte é o package.json; não repita o número em outro arquivo.
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  optimizeDeps: { exclude: ['cubing'] },
  worker: { format: 'es' },
  // O worker de scrambles do cubing.js não tem DOM. Sem estas duas opções ele carrega o pacote principal e a pré-carga do Vite,
  // que usam `document`, e o build deixa de gerar scrambles (em dev funciona). Ver também o import dinâmico em services/scrambles.ts.
  build: {
    modulePreload: { resolveDependencies: () => [] },
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'preload-helper', test: /vite\/preload-helper/ }] } } },
  },
  server: {
  host: '0.0.0.0',
  port: 5173,
  https: https(mode),
  // Em HTTPS, o navegador bloqueia o servidor multiplayer em http://…:3001; por aqui ele passa pela mesma origem.
  proxy: mode === 'https' ? { '/socket.io': { target: 'http://localhost:3001', ws: true } } : undefined,
          },
  // inline: a biblioteca GAN importa o aes-js (CommonJS) de um jeito que o Node puro não aceita.
  test: { environment: 'node', server: { deps: { inline: ['gan-web-bluetooth'] } } },
}));
