import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, it } from 'node:test';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');
const DIST_DIR = path.join(ROOT, 'dist');

describe('DevNest Phase 11 – PWA Manifest, Icons & Build Artifacts', () => {
  it('provides a valid Web App Manifest and valid PNG icons on disk', () => {
    const manifestPath = path.join(PUBLIC_DIR, 'manifest.webmanifest');
    assert.equal(fs.existsSync(manifestPath), true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert.equal(manifest.name, 'DevNest – Your Personal Project Hub');
    assert.equal(manifest.short_name, 'DevNest');
    assert.equal(manifest.display, 'standalone');
    assert.ok(manifest.start_url);
    assert.ok(manifest.theme_color);
    assert.ok(manifest.background_color);
    assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3);

    const has192 = manifest.icons.some(
      (i) => i.sizes === '192x192' && i.type === 'image/png'
    );
    const has512 = manifest.icons.some(
      (i) => i.sizes === '512x512' && i.type === 'image/png'
    );
    assert.equal(has192, true);
    assert.equal(has512, true);

    for (const icon of manifest.icons) {
      const relPath = icon.src.replace(/^\.\//, '');
      const fullPath = path.join(PUBLIC_DIR, relPath);
      assert.equal(
        fs.existsSync(fullPath),
        true,
        `Missing manifest icon: ${relPath}`
      );
      if (icon.type === 'image/png') {
        const bytes = fs.readFileSync(fullPath);
        // Verify PNG magic signature 89 50 4E 47
        assert.deepEqual(
          Array.from(bytes.subarray(0, 4)),
          [0x89, 0x50, 0x4e, 0x47]
        );
      }
    }
  });

  it('injects all built dist assets into dist/sw.js during production build', () => {
    const distSwPath = path.join(DIST_DIR, 'sw.js');
    assert.equal(
      fs.existsSync(distSwPath),
      true,
      'dist/sw.js must exist after npm run build'
    );

    const swSource = fs.readFileSync(distSwPath, 'utf8');
    assert.match(swSource, /const CACHE_NAME = 'devnest-shell-[a-f0-9]+';/);
    assert.ok(swSource.includes('./index.html'));
    assert.ok(swSource.includes('./manifest.webmanifest'));
    assert.ok(swSource.includes('./icons/icon-192.png'));
    assert.ok(swSource.includes('./icons/icon-512.png'));

    const assetsDir = path.join(DIST_DIR, 'assets');
    const builtFiles = fs.readdirSync(assetsDir);
    assert.ok(builtFiles.length > 0);
    for (const file of builtFiles) {
      assert.ok(
        swSource.includes(`./assets/${file}`),
        `Built asset missing from SW precache: ${file}`
      );
    }

    // Verify SPA routing artifacts in dist/
    assert.equal(fs.existsSync(path.join(DIST_DIR, '_redirects')), true);
    const html404 = fs.readFileSync(path.join(DIST_DIR, '404.html'), 'utf8');
    assert.ok(html404.includes('var base = "/";'));
  });
});

describe('DevNest Phase 11 – Service Worker Offline, Update & External Isolation', () => {
  function loadSwInSandbox({ online = true } = {}) {
    const swPath = path.join(
      fs.existsSync(path.join(DIST_DIR, 'sw.js'))
        ? DIST_DIR
        : PUBLIC_DIR,
      'sw.js'
    );
    const swCode = fs.readFileSync(swPath, 'utf8');

    const listeners = new Map();
    const cacheStore = new Map();
    // Seed an older cache to verify activation cleanup
    cacheStore.set('devnest-shell-old123', new Map([['./index.html', 'old']]));

    let skipWaitingCalled = false;
    let claimed = false;
    const networkFetchCalls = [];

    const makeCacheObj = (name) => {
      if (!cacheStore.has(name)) cacheStore.set(name, new Map());
      const map = cacheStore.get(name);
      return {
        async addAll(urls) {
          for (const u of urls) {
            const abs = new URL(u, 'https://devnest.local/').toString();
            map.set(abs, {
              ok: true,
              status: 200,
              type: 'basic',
              body: `cached:${u}`,
              clone() {
                return { ...this };
              },
            });
          }
        },
        async put(req, res) {
          const key =
            typeof req === 'string'
              ? new URL(req, 'https://devnest.local/').toString()
              : new URL(req.url, 'https://devnest.local/').toString();
          map.set(key, res);
        },
      };
    };

    const caches = {
      async open(name) {
        return makeCacheObj(name);
      },
      async keys() {
        return Array.from(cacheStore.keys());
      },
      async delete(name) {
        return cacheStore.delete(name);
      },
      async match(req) {
        const key =
          typeof req === 'string'
            ? new URL(req, 'https://devnest.local/').toString()
            : new URL(req.url, 'https://devnest.local/').toString();
        for (const map of cacheStore.values()) {
          if (map.has(key)) return map.get(key);
        }
        return undefined;
      },
    };

    const selfObj = {
      location: {
        origin: 'https://devnest.local',
        href: 'https://devnest.local/sw.js',
      },
      addEventListener(type, fn) {
        listeners.set(type, fn);
      },
      skipWaiting() {
        skipWaitingCalled = true;
      },
      clients: {
        async claim() {
          claimed = true;
        },
      },
    };

    const sandbox = {
      self: selfObj,
      caches,
      URL,
      Response: class MockResponse {
        constructor(body, init = {}) {
          this.body = body;
          this.status = init.status || 200;
          this.ok = this.status >= 200 && this.status < 300;
          this.type = 'basic';
        }
        clone() {
          return this;
        }
      },
      fetch: async (req) => {
        const url = typeof req === 'string' ? req : req.url;
        networkFetchCalls.push(url);
        if (!online) {
          throw new Error('NetworkError: offline');
        }
        return {
          ok: true,
          status: 200,
          type: 'basic',
          body: `live:${url}`,
          clone() {
            return { ...this };
          },
        };
      },
    };

    vm.runInNewContext(swCode, sandbox);

    return {
      listeners,
      cacheStore,
      networkFetchCalls,
      getState: () => ({ skipWaitingCalled, claimed }),
    };
  }

  it('precaches app shell on install, cleans old caches on activate, and supports SKIP_WAITING', async () => {
    const sw = loadSwInSandbox({ online: true });

    let installPromise;
    sw.listeners.get('install')({
      waitUntil(p) {
        installPromise = p;
      },
    });
    await installPromise;
    assert.equal(sw.cacheStore.size, 2);

    let activatePromise;
    sw.listeners.get('activate')({
      waitUntil(p) {
        activatePromise = p;
      },
    });
    await activatePromise;

    assert.equal(sw.cacheStore.has('devnest-shell-old123'), false);
    assert.equal(sw.getState().claimed, true);

    sw.listeners.get('message')({ data: { type: 'SKIP_WAITING' } });
    assert.equal(sw.getState().skipWaitingCalled, true);
  });

  it('serves cached DevNest shell offline and NEVER intercepts/caches external project websites', async () => {
    const sw = loadSwInSandbox({ online: false });

    let installPromise;
    sw.listeners.get('install')({
      waitUntil(p) {
        installPromise = p;
      },
    });
    await installPromise;

    // 1. Offline navigation to /projects serves cached index.html
    let navResponsePromise;
    sw.listeners.get('fetch')({
      request: {
        method: 'GET',
        mode: 'navigate',
        url: 'https://devnest.local/projects',
      },
      respondWith(p) {
        navResponsePromise = p;
      },
    });
    const navRes = await navResponsePromise;
    assert.equal(navRes.ok, true);
    assert.equal(navRes.body, 'cached:./index.html');

    // 2. External project website request must NOT call respondWith or cache
    let externalIntercepted = false;
    sw.listeners.get('fetch')({
      request: {
        method: 'GET',
        mode: 'navigate',
        url: 'https://pingup.example.com/',
      },
      respondWith() {
        externalIntercepted = true;
      },
    });
    assert.equal(externalIntercepted, false);

    // 3. External third-party asset must NOT be intercepted or cached
    let externalAssetIntercepted = false;
    sw.listeners.get('fetch')({
      request: {
        method: 'GET',
        mode: 'no-cors',
        url: 'https://github.com/user/repo',
      },
      respondWith() {
        externalAssetIntercepted = true;
      },
    });
    assert.equal(externalAssetIntercepted, false);
  });
});
