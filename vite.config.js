import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

function normalizeBasePath(rawBase) {
  const trimmed = (rawBase || '/').trim();
  const withLeading = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
}

const resolvedBase = normalizeBasePath(process.env.VITE_BASE_PATH || '/');

function devnestPwaPrecachePlugin() {
  return {
    name: 'devnest-pwa-precache',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const swPath = path.join(distDir, 'sw.js');
      if (fs.existsSync(swPath)) {
        const assets = new Set(['./', './index.html']);
        const collectFiles = (dir, prefix = '') => {
          for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
            const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) {
              collectFiles(full, rel);
            } else if (
              entry.name !== 'sw.js' &&
              entry.name !== '404.html' &&
              entry.name !== '_redirects'
            ) {
              assets.add(`./${rel}`);
            }
          }
        };
        collectFiles(distDir);

        const assetList = Array.from(assets).sort();
        const hash = crypto
          .createHash('sha256')
          .update(assetList.join('|'))
          .digest('hex')
          .slice(0, 10);

        let swContent = fs.readFileSync(swPath, 'utf8');
        swContent = swContent.replace(
          "const CACHE_NAME = 'devnest-shell-v1';",
          `const CACHE_NAME = 'devnest-shell-${hash}';`
        );
        swContent = swContent.replace(
          /const PRECACHE_ASSETS = \[[\s\S]*?\];/,
          `const PRECACHE_ASSETS = ${JSON.stringify(assetList, null, 2)};`
        );
        fs.writeFileSync(swPath, swContent, 'utf8');
      }

      // Inject exact configured base path into dist/404.html for GitHub Pages SPA redirects
      const notFoundPath = path.join(distDir, '404.html');
      if (fs.existsSync(notFoundPath)) {
        let html404 = fs.readFileSync(notFoundPath, 'utf8');
        html404 = html404.replace(
          "var base = '/';",
          `var base = ${JSON.stringify(resolvedBase)};`
        );
        fs.writeFileSync(notFoundPath, html404, 'utf8');
      }
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), devnestPwaPrecachePlugin()],
  base: resolvedBase,
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    sourcemap: false,
    assetsInlineLimit: 4096,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'icons-vendor': ['lucide-react'],
        },
      },
    },
  },
});
