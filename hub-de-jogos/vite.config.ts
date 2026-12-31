import { defineConfig } from 'vite';

export default defineConfig({
  oxc: { jsx: { runtime: 'automatic', importSource: 'preact' } },
  // Alvo antigo de propósito: navegadores de smart TV ficam anos sem atualizar.
  build: { target: ['chrome76', 'safari13'], outDir: 'dist' },
  server: { proxy: { '/api': { target: 'http://localhost:8787', ws: true } } },
});
