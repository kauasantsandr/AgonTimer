import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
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
          },
  // inline: a biblioteca GAN importa o aes-js (CommonJS) de um jeito que o Node puro não aceita.
  test: { environment: 'node', server: { deps: { inline: ['gan-web-bluetooth'] } } },
});
