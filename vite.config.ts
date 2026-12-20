import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  optimizeDeps: { exclude: ['cubing'] },
  worker: { format: 'es' },
  // O worker de scrambles do cubing.js usa este auxiliar do Vite. Junto do pacote principal, que usa o DOM, o worker falha e o build não gera scrambles.
  build: { rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'preload-helper', test: /vite\/preload-helper/ }] } } } },
  server: {
  host: '0.0.0.0',
  port: 5173,
          },
  test: { environment: 'node' },
});
