import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const apiPort = Number(process.env.STUDIO_API_PORT || 4311);

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  cacheDir: fileURLToPath(new URL('../node_modules/.cache/studio-vite', import.meta.url)),
  esbuild: { jsx: 'automatic', jsxImportSource: 'preact' },
  server: {
    host: '127.0.0.1',
    strictPort: true,
    proxy: {
      '/__studio/asset': `http://127.0.0.1:${apiPort}`,
      '/api': `http://127.0.0.1:${apiPort}`,
    },
  },
});
