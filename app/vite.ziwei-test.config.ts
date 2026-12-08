import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { rename, writeFile } from 'node:fs/promises';
export default defineConfig({
  plugins: [react(), { name: 'ziwei-test-index', async closeBundle() {
    await rename('dist-ziwei-test/ziwei-test.html', 'dist-ziwei-test/index.html');
    await writeFile('dist-ziwei-test/robots.txt', 'User-agent: *\nDisallow: /\n');
  } }],
  publicDir: false,
  define: { 'import.meta.env.VITE_API_BASE': JSON.stringify('https://crystalfield-ziwei-sandbox.wadehuang77.workers.dev') },
  build: { outDir: 'dist-ziwei-test', rollupOptions: { input: 'ziwei-test.html' } },
});
