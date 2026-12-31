declare const __ART_HASHES__: Record<string, string>;

// Keep this namespace separate from the versioned app shell in public/sw.js.
const CACHE = 'bahuang-art-v1';
const open = async () => {
  try { return import.meta.env.PROD ? await caches.open(CACHE) : null; }
  catch { return null; }
};

export async function artwork(url: URL, path: string, retry: boolean, signal: AbortSignal) {
  const key = url.href;
  const integrity = import.meta.env.PROD ? __ART_HASHES__[path] : undefined;
  const load = async () => {
    const cache = await open();
    if (cache && !retry) {
      const cached = await cache.match(key).catch(() => undefined);
      if (cached) {
        const blob = await cached.blob();
        const hash = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
        if ('sha256-' + btoa(String.fromCharCode(...new Uint8Array(hash))) === integrity) return blob;
        await cache.delete(key).catch(() => {});
        retry = true;
      }
    }
    if (retry) url.searchParams.set('art-retry', String(Date.now()));
    const response = await fetch(url, { integrity, signal, cache: retry ? 'no-store' : 'default' });
    if (!response.ok) throw new Error(path);
    const blob = await response.blob();
    if (cache && integrity) {
      // Cache failure (private browsing, quota) must not block rendering.
      await cache.put(key, new Response(blob)).catch(() => {});
    }
    return blob;
  };
  return navigator.locks ? navigator.locks.request(key, { signal }, load) : load();
}

export async function cachedCount(urls: string[]) {
  const cache = await open();
  if (!cache) return null;
  const keys = await cache.keys().catch(() => null);
  if (!keys) return null;
  const saved = new Set(keys.map(r => r.url));
  return urls.filter(url => saved.has(new URL(url, document.baseURI).href)).length;
}
