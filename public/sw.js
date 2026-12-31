const CACHE_NAME = /*__PWA_CACHE_NAME__*/ 'bahuang-wendao-dev';
const PRECACHE_URLS = /*__PWA_PRECACHE_URLS__*/ [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon-180.png',
];

// Built from the exact WebP bytes in this release. HTTP 200 alone can be a bad image.
const ART_INTEGRITY = /*__ART_INTEGRITY__*/ {};

function fetchAsset(request, cache) {
  const url = new URL(typeof request === 'string' ? request : request.url, self.registration.scope);
  const key = './' + url.pathname.slice(new URL(self.registration.scope).pathname.length);
  return fetch(request, { cache, integrity: ART_INTEGRITY[key] || '' });
}

const ART_SIZES = /*__ART_SIZES__*/ {};
const ART_CACHE = 'bahuang-art-v1';

// During upgrades, reuse existing content-hashed URLs, including legacy shell entries.
async function prepareArt(url) {
  const key = new URL(url, self.registration.scope).href;
  const save = async () => {
    const store = await caches.open(ART_CACHE);
    if (await store.match(key)) return;
    const legacy = await caches.match(key);
    if (legacy) {
      if (await ArtTransfer.matchesArt(await legacy.clone().blob(), ART_INTEGRITY[url])) {
        return store.put(key, legacy);
      }
    }
    const clients = await self.clients.matchAll({includeUncontrolled:true, type:'window'});
    const notify = state => {
      for (const client of clients) {
        if (client.url.startsWith(self.registration.scope)) client.postMessage({type:'ART_TRANSFER',path:url,state});
      }
    };
    try {
      const blob = await ArtTransfer.downloadArt(key, {cache:'default'}, ART_INTEGRITY[url], ART_SIZES[url], notify);
      await store.put(key,new Response(blob));
    } finally {
      notify(null);
    }
  };
  return navigator.locks ? navigator.locks.request(key, save) : save();
}

async function installAssets() {
  const cache = await caches.open(CACHE_NAME);
  const queue = [...PRECACHE_URLS];
  async function worker() {
    for (let url = queue.shift(); url; url = queue.shift()) {
      if (ART_INTEGRITY[url]) {
        // First visit streams art from the page independently of shell installation.
        if (self.registration.active) await prepareArt(url);
        continue;
      }
      const response = await fetchAsset(url, 'reload');
      if (!response.ok) {
        throw new Error('无法缓存游戏资源 ' + url);
      }
      await cache.put(url, response);
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
}

self.addEventListener('install', (event) => {
  event.waitUntil(installAssets());
  // 首次安装（尚无控制中的旧 SW）立即激活；已有旧版本时等待用户确认热更新
  if (!self.registration.active) {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('bahuang-wendao-') && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(async () => {
        const store = await caches.open(ART_CACHE);
        const current = new Set(Object.keys(ART_INTEGRITY).map(url => new URL(url, self.registration.scope).href));
        for (const req of await store.keys()) {
          if (req.url.startsWith(self.registration.scope) && !current.has(req.url)) await store.delete(req);
        }
      })
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (!event.data) return;
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (event.data.type === 'GET_VERSION' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: CACHE_NAME });
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 页面导航请求：网络优先，断网或超时自动回退到缓存的 index.html（兼容 ?source=pwa 等参数）
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', clone));
          }
          return res;
        })
        .catch(() =>
          caches
            .match('./index.html')
            .then((cached) => cached || caches.match('./'))
        )
    );
    return;
  }

  // The page reads and verifies art directly. Never duplicate it in the shell.
  if (url.pathname.endsWith('.webp')) return;

  // 带内容哈希的构建产物 (/assets/*)：缓存优先，零延迟秒开
  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      caches.match(req, { cacheName: CACHE_NAME }).then((cached) => {
        if (cached) return cached;
        return fetchAsset(req, 'default').then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return res;
        });
      })
    );
    return;
  }

  // 其余同源资源（图标、manifest 等）：网络优先，断网回退缓存
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
