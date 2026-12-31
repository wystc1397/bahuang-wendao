import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, Plugin, transformWithEsbuild } from 'vite';

// The page validates cached bytes even before a service worker takes control.
const artRoot = resolve('src/art');
const checksums: Record<string, string> = {};
const sizes: Record<string, number> = {};
for (const file of readdirSync(artRoot, { recursive: true, encoding: 'utf8' })) {
  if (!file.endsWith('.webp')) continue;
  const key = './' + file.split('\\').join('/');
  const bytes = readFileSync(resolve(artRoot, file));
  checksums[key] = 'sha256-' + createHash('sha256').update(bytes).digest('base64');
  sizes[key] = bytes.length;
}

function pwaAutoPrecachePlugin(): Plugin {
  let outDir = 'dist';
  let builtAssetFiles: string[] = [];
  const lengths: Record<string, number> = {};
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
          lengths['./' + file.fileName] = file.source.length;
          artIntegrity['./' + file.fileName] =
            'sha256-' + createHash('sha256').update(file.source).digest('base64');
        }
      }
      builtAssetFiles = Object.keys(bundle)
        .filter((file) => !file.endsWith('.map'))
        .map((file) => `./${file.replace(/^\.\//, '')}`);
    },
    async closeBundle() {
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
      const hash = createHash('sha256').update(precacheList.join('|')).digest('hex').slice(0, 10);
      const cacheName = `bahuang-wendao-${hash}`;

      let swCode = readFileSync(swPath, 'utf-8');
      swCode = swCode.replace(/const CACHE_NAME = [\s\S]*?;/, `const CACHE_NAME = '${cacheName}';`);
      swCode = swCode.replace(
        /const PRECACHE_URLS = [\s\S]*?\[[\s\S]*?\];/,
        `const PRECACHE_URLS = ${JSON.stringify(precacheList, null, 2)};`,
      );
      swCode = swCode.replace('/*__ART_INTEGRITY__*/ {}', JSON.stringify(artIntegrity));
      const transfer = resolve('src/art/Transfer.ts');
      const { code } = await transformWithEsbuild(readFileSync(transfer, 'utf8'), transfer, {
        format: 'iife',
        globalName: 'ArtTransfer',
        target: 'es2020',
      });
      swCode = code + '\n' + swCode.replace('/*__ART_SIZES__*/ {}', JSON.stringify(lengths));
      writeFileSync(swPath, swCode, 'utf-8');
    },
  };
}

export default defineConfig({
  base: './',
  define: { __ART_HASHES__: JSON.stringify(checksums), __ART_SIZES__: JSON.stringify(sizes) },
  plugins: [pwaAutoPrecachePlugin()],
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
  },
});
