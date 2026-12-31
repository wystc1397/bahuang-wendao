import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, Plugin } from 'vite';

/**
 * 构建期自动生成全量离线预缓存清单与版本哈希并注入 dist/sw.js，
 * 让 iOS / Android PWA 在首次打开后即可实现 100% 断网离线秒开。
 */
function pwaAutoPrecachePlugin(): Plugin {
  let outDir = 'dist';
  let builtAssetFiles: string[] = [];
  const artIntegrity: Record<string, string> = {};

  return {
    name: 'bahuang-pwa-precache',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    generateBundle(_options, bundle) {
      for (const file of Object.values(bundle)) {
        if (file.type === 'asset' && file.fileName.endsWith('.webp')) {
          artIntegrity['./' + file.fileName] = 'sha256-' + createHash('sha256').update(file.source).digest('base64');
        }
      }
      builtAssetFiles = Object.keys(bundle)
        .filter((file) => !file.endsWith('.map'))
        .map((file) => `./${file.replace(/^\.\//, '')}`);
    },
    closeBundle() {
      const swPath = resolve(process.cwd(), outDir, 'sw.js');
      if (!existsSync(swPath)) return;

      const staticUrls = [
        './',
        './index.html',
        './manifest.json',
        './icon.svg',
        './icons/icon-192.png',
        './icons/icon-512.png',
        './icons/icon-maskable-512.png',
        './icons/apple-touch-icon-180.png',
      ];
      const precacheList = Array.from(new Set([...staticUrls, ...builtAssetFiles]));
      const hash = createHash('sha256')
        .update(precacheList.join('|'))
        .digest('hex')
        .slice(0, 10);
      const cacheName = `bahuang-wendao-${hash}`;

      let swCode = readFileSync(swPath, 'utf-8');
      swCode = swCode.replace(
        /const CACHE_NAME = [\s\S]*?;/,
        `const CACHE_NAME = '${cacheName}';`
      );
      swCode = swCode.replace(
        /const PRECACHE_URLS = [\s\S]*?\[[\s\S]*?\];/,
        `const PRECACHE_URLS = ${JSON.stringify(precacheList, null, 2)};`
      );
      swCode = swCode.replace('/*__ART_INTEGRITY__*/ {}', JSON.stringify(artIntegrity));
      writeFileSync(swPath, swCode, 'utf-8');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [pwaAutoPrecachePlugin()],
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  build: {
    target: 'es2020',
  },
});
