import { defineConfig } from 'vite';
import { resolve, join } from 'path';
import { globSync } from 'glob';
import fs from 'fs';
import { shopSettingsPlugin } from './vite-plugins/shop-settings.js';
import { sitemapPlugin } from './vite-plugins/sitemap.js';
import { prerenderHeaderPlugin } from './vite-plugins/prerender-header.js';

// Get all HTML files in pages/ as entry points
const pageFiles = globSync('pages/*.html');
const input = {};
for (const file of pageFiles) {
  const normalized = file.replace(/\\/g, '/');
  const name = normalized.replace('pages/', '').replace('.html', '');
  input[name] = resolve(__dirname, normalized);
}

function adminPasswordDevPlugin() {
  return {
    name: 'admin-password-dev-sync',
    configureServer(server) {
      server.middlewares.use('/__admin/password', (req, res, next) => {
        if (req.method !== 'POST') return next();
        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', () => {
          try {
            const { currentHash, newHash } = JSON.parse(body || '{}');
            if (!/^[a-f0-9]{64}$/.test(currentHash || '') || !/^[a-f0-9]{64}$/.test(newHash || '')) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Invalid password hash format' }));
              return;
            }
            const cfgPath = resolve(__dirname, 'services/admin-config.js');
            const src = fs.readFileSync(cfgPath, 'utf8');
            const match = src.match(/passwordHash:\s*'([a-f0-9]{64})'/);
            if (!match || match[1] !== currentHash) {
              res.statusCode = 403;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Current password verification failed' }));
              return;
            }
            const updated = src.replace(
              /passwordHash:\s*'[a-f0-9]{64}'/,
              `passwordHash: '${newHash}'`
            );
            fs.writeFileSync(cfgPath, updated, 'utf8');
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true }));
          } catch (err) {
            res.statusCode = 500;
            res.end(err.message);
          }
        });
      });
    },
  };
}

function copyStaticImagesPlugin() {
  return {
    name: 'copy-static-images',
    writeBundle(outputOptions) {
      const outDir = outputOptions.dir || resolve(__dirname, 'exports');
      const srcImagesDir = resolve(__dirname, 'assets/images');
      const destImagesDir = join(outDir, 'assets/images');
      if (fs.existsSync(srcImagesDir)) {
        fs.mkdirSync(destImagesDir, { recursive: true });
        for (const file of fs.readdirSync(srcImagesDir)) {
          if (/\.(svg|png|jpe?g|webp|avif)$/i.test(file)) {
            fs.copyFileSync(join(srcImagesDir, file), join(destImagesDir, file));
          }
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [
    shopSettingsPlugin(__dirname),
    prerenderHeaderPlugin(__dirname),
    adminPasswordDevPlugin(),
    copyStaticImagesPlugin(),
    sitemapPlugin(__dirname),
  ],
  root: 'pages',
  publicDir: '../public',
  // root is 'pages', so Vite's envDir would default there too;
  // force it back to the project root so a root-level .env/.env.local
  // (e.g. VITE_API_BASE_URL — see server/README.md) is actually read.
  envDir: __dirname,
  build: {
    outDir: '../exports',
    emptyOutDir: true,
    minify: 'esbuild',
    cssCodeSplit: true,
    rollupOptions: {
      input,
      output: {
        entryFileNames: 'assets/js/[name]-[hash].js',
        chunkFileNames: 'assets/js/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          if (/\.(png|jpe?g|gif|svg|webp|avif)$/.test(assetInfo.name)) {
            return 'assets/images/[name]-[hash].[ext]';
          }
          if (/\.(woff2?|ttf|eot)$/.test(assetInfo.name)) {
            return 'assets/fonts/[name]-[hash].[ext]';
          }
          if (/\.css$/.test(assetInfo.name)) {
            return 'assets/css/[name]-[hash].[ext]';
          }
          return 'assets/[name]-[hash].[ext]';
        },
      },
    },
    copyPublicDir: true,
  },
  server: {
    port: 3000,
    open: '/index.html',
  },
  resolve: {
    alias: {
      '/assets': resolve(__dirname, 'assets'),
      '/main.js': resolve(__dirname, 'main.js'),
      '/components': resolve(__dirname, 'components'),
      '/services': resolve(__dirname, 'services'),
      '/product-data': resolve(__dirname, 'product-data'),
      '/product-images': resolve(__dirname, 'product-images'),
      '/content': resolve(__dirname, 'content'),
      '@components': resolve(__dirname, 'components'),
      '@services': resolve(__dirname, 'services'),
      '@assets': resolve(__dirname, 'assets'),
      '@data': resolve(__dirname, 'product-data'),
    },
  },
});
