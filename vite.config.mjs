import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Preserves legacy URL compatibility:
 * - Serves `/public/*` assets directly from `public/` in dev/preview and copies them to `dist/public/` on build
 * - Routes `/matches.html` and `/cricket/*.html` SPA requests to `index.html` in dev/preview
 * - Provides dev mock responses for `/api/live-users` and `/api/cricket` when running standalone `vite dev`
 */
function playupCompatPlugin() {
  const spaHtmlRoutes = new Set([
    '/matches.html',
    '/playup.html',
    '/cricket/playup.html',
    '/cricket/willow.html',
    '/cricket/sports.html',
    '/cricket/eng.html',
    '/cricket/ssphd2.html',
    '/cricket/sonyLivEng.html',
    '/cricket/sonyLivHin.html',
    '/cricket/sonyLivtel.html',
  ]);

  function copyRecursiveSync(src, dest) {
    if (!fs.existsSync(src)) return;
    const stats = fs.statSync(src);
    if (stats.isDirectory()) {
      fs.mkdirSync(dest, { recursive: true });
      for (const entry of fs.readdirSync(src)) {
        if (entry === 'public') continue;
        copyRecursiveSync(path.join(src, entry), path.join(dest, entry));
      }
    } else {
      fs.copyFileSync(src, dest);
    }
  }

  return {
    name: 'playup-compat-plugin',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanUrl = (req.url || '').split('?')[0];

        if (cleanUrl === '/api/live-users') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ activeUsers: 1 }));
          return;
        }

        if (cleanUrl === '/api/cricket') {
          const fallbackJson = path.resolve(import.meta.dirname, 'public/api/cricket.json');
          if (fs.existsSync(fallbackJson)) {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            fs.createReadStream(fallbackJson).pipe(res);
            return;
          }
        }

        if (cleanUrl.startsWith('/public/')) {
          const relPath = cleanUrl.replace(/^\/public\//, '');
          const assetPath = path.resolve(import.meta.dirname, 'public', relPath);
          if (fs.existsSync(assetPath) && fs.statSync(assetPath).isFile()) {
            const ext = path.extname(assetPath).toLowerCase();
            const mimeMap = {
              '.png': 'image/png',
              '.ico': 'image/x-icon',
              '.json': 'application/json',
              '.txt': 'text/plain',
              '.xml': 'application/xml',
              '.html': 'text/html',
              '.js': 'application/javascript',
            };
            if (mimeMap[ext]) res.setHeader('Content-Type', mimeMap[ext]);
            fs.createReadStream(assetPath).pipe(res);
            return;
          }
        }

        if (spaHtmlRoutes.has(cleanUrl)) {
          req.url = '/index.html';
        }
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanUrl = (req.url || '').split('?')[0];
        if (cleanUrl === '/api/live-users') {
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ activeUsers: 1 }));
          return;
        }
        if (cleanUrl === '/api/cricket') {
          const fallbackJson = path.resolve(import.meta.dirname, 'public/api/cricket.json');
          if (fs.existsSync(fallbackJson)) {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            fs.createReadStream(fallbackJson).pipe(res);
            return;
          }
        }
        if (spaHtmlRoutes.has(cleanUrl)) {
          req.url = '/index.html';
        }
        next();
      });
    },
    writeBundle(options) {
      const outDir = options.dir || path.resolve(import.meta.dirname, 'dist');
      const publicDir = path.resolve(import.meta.dirname, 'public');
      copyRecursiveSync(publicDir, path.join(outDir, 'public'));
    },
  };
}

export default defineConfig({
  plugins: [react(), playupCompatPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
