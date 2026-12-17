import { defineConfig } from 'vite';
import { resolve } from 'path';
import { globSync } from 'glob';
import { shopSettingsPlugin } from './vite-plugins/shop-settings.js';

const adminPageFiles = globSync('pages/admin/*.html');
const input = {};
for (const file of adminPageFiles) {
  const normalized = file.replace(/\\/g, '/');
  const name = normalized.replace('pages/admin/', '').replace('.html', '');
  input[name] = resolve(__dirname, normalized);
}

export default defineConfig({
  plugins: [shopSettingsPlugin(__dirname)],
  root: resolve(__dirname, 'pages/admin'),
  // Same reasoning as vite.config.js: keep reading .env/.env.local from
  // the project root, not from pages/admin/.
  envDir: __dirname,
  base: '/admin/',
  publicDir: resolve(__dirname, 'public'),
  build: {
    outDir: resolve(__dirname, 'exports/admin'),
    emptyOutDir: true,
    minify: 'esbuild',
    cssCodeSplit: true,
    manifest: true,
    assetsDir: 'assets',
    rollupOptions: {
      input,
    },
  },
  server: {
    port: 3001,
    open: '/admin/index.html',
  },
  resolve: {
    alias: {
      '/assets': resolve(__dirname, 'assets'),
      '/components': resolve(__dirname, 'components'),
      '/services': resolve(__dirname, 'services'),
      '/product-data': resolve(__dirname, 'product-data'),
      '/content': resolve(__dirname, 'content'),
      '@components': resolve(__dirname, 'components'),
      '@services': resolve(__dirname, 'services'),
      '@assets': resolve(__dirname, 'assets'),
      '@data': resolve(__dirname, 'product-data'),
      '@content': resolve(__dirname, 'content'),
    },
  },
});
