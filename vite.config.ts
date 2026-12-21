import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import pkg from './package.json' with { type: 'json' };
// `vite --mode https` (npm run dev:https): HTTPS na rede local, para testar o Web Bluetooth no celular. Certificados: scripts/dev-cert.sh.
const https = (mode: string) => mode === 'https' ? { key: readFileSync('.cert/dev-key.pem'), cert: readFileSync('.cert/dev-cert.pem') } : undefined;
export default defineConfig(({ mode }) => ({
  plugins: [react()],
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
