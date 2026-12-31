import { downloadArt, matchesArt } from './Transfer';
import { transferStatus } from './DownloadStatus';
declare const __ART_SIZES__: Record<string, number>;
declare const __ART_HASHES__: Record<string, string>;

// Keep this namespace separate from the versioned app shell in public/sw.js.
const CACHE = 'bahuang-art-v1';
const open = async () => {
  try {
    return import.meta.env.PROD ? await caches.open(CACHE) : null;
  } catch {
    return null;
  }
};

export async function artwork(url: URL, path: string, retry: boolean, signal: AbortSignal, checking = false) {
  const key = url.href;
  const integrity = import.meta.env.PROD ? __ART_HASHES__[path] : undefined;
  const load = async () => {
    const cache = await open();
    if (checking && !cache) throw new Error('无法打开图集缓存');
    if (cache && !retry) {
      const cached = await cache.match(key).catch(() => undefined);
      if (cached) {
        const blob = await cached.blob();
        if (integrity && (await matchesArt(blob, integrity))) return { blob, repaired: false };
        await cache.delete(key).catch(() => {});
        retry = true;
      }
    }
    if (checking && !navigator.onLine) throw new Error('离线缺图');
    if (retry || checking) url.searchParams.set('art-retry', String(Date.now()));
    let blob: Blob;
    try {
      blob = await downloadArt(
        url.href,
        { signal, cache: retry || checking ? 'no-store' : 'default' },
        integrity,
        __ART_SIZES__[path],
        (state) => transferStatus(path, state),
      );
    } finally {
      transferStatus(path, null);
    }
    if (cache && integrity) {
      // Cache failure (private browsing, quota) must not block rendering.
      const saved = cache.put(key, new Response(blob));
      if (checking) await saved;
      else await saved.catch(() => {});
    }
    return { blob, repaired: true };
  };
  return navigator.locks ? navigator.locks.request(key, { signal }, load) : load();
}

// Measure only this game's current WebP bodies. Origin estimates include other sites
// under the same GitHub Pages host, saves and the application shell.
export async function artUsage(urls: string[]) {
  const cache = await open();
  if (!cache) return null;
  try {
    let count = 0,
      bytes = 0;
    for (const url of new Set(urls)) {
      const entry = await cache.match(new URL(url, document.baseURI));
      if (!entry) continue;
      bytes += (await entry.blob()).size;
      count++;
    }
    return { count, bytes };
  } catch {
    return null;
  }
}
