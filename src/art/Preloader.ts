/// <reference types="vite/client" />
import { bootProgress, renderTransfers } from './DownloadStatus';
import { artwork, artUsage } from './ArtCache';
// 自动收集 src/art 下所有 WebP 美术图集，在进入标题界面前展示真实加载进度
const ART_GLOB = import.meta.glob('./**/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const STAGE_TIPS = [
  '正在绘就九洲山海画卷…',
  '正在凝聚八十一妖兽真形…',
  '正在祭炼仙宗神装与法宝…',
  '正在引动十二流派灵气…',
  '仙途将启，静候片刻…',
];

// Canvas renderers keep these same objects through failed loads and repairs.
const assets = Object.entries(ART_GLOB).map(([path, url]) => ({
  path, url, image: new Image(), ready: false,
}));
// Prioritize the title and starting village on slow connections.
const firstView = new Set(['./heroes.webp', './items.webp', './scenes/west.webp',
  './actors/places.webp', './initiate.webp', './weapons.webp', './actors/mobs.webp']);
assets.sort((a, b) => Number(firstView.has(b.path)) - Number(firstView.has(a.path)));
type Asset = typeof assets[number];

export function artImage(path: string): HTMLImageElement {
  const asset = assets.find(a => a.path === path);
  if (!asset) throw new Error(`Unknown artwork: ${path}`);
  return asset.image;
}

const cssName = (path: string) => '--art-' + path.split('/').pop()!.replace('.webp', '');
// CSS and Canvas share a single decoded source, including during early entry.
for (const { path } of assets) document.documentElement.style.setProperty(cssName(path), 'none');

let loading = false;
let checking = false;
let report = '';
let refreshTimer = 0;
let revision = 0;

function showReport() {
  const status = document.querySelector<HTMLElement>('[data-art-report]');
  if (status) status.textContent = report;
}

async function refreshArtStatus() {
  const el = document.querySelector<HTMLElement>('[data-art-cache]');
  const button = document.querySelector<HTMLButtonElement>('[data-art-check]');
  if (!el || !button) return;
  const id = ++revision;
  button.disabled = true;
  button.textContent = checking ? '正在检查…' : loading ? '正在加载…' : '检查并修复';
  showReport();
  const usage = await artUsage(assets.map(a => a.url));
  if (id !== revision) return;
  el.textContent = usage ? `美术资源已缓存 ${usage.count}/${assets.length} · 本地占用 ${(usage.bytes / 1048576).toFixed(2)} MiB`
    : '美术资源 · 本地缓存不可用';
  button.disabled = !usage || loading || checking;
  button.onclick = checkArt;
}

async function checkArt() {
  if (loading || checking) return;
  checking = true;
  let repaired = 0, failed = 0, done = 0;
  report = '正在校验本地图集…';
  void refreshArtStatus();
  try {
    for (const asset of assets) {
      report = `正在检查 ${done + 1}/${assets.length} · 已修复 ${repaired} 张`;
      showReport();
      const result = await loadImage(asset, false, true);
      if (!result) failed++;
      else if (result.repaired) repaired++;
      done++;
    }
    report = failed ? `已修复 ${repaired} 张，仍有 ${failed} 张异常。${navigator.onLine ? '请检查网络和可用空间后重试。' : '请联网后重试。'}`
      : repaired ? `已修复 ${repaired} 张，全部图集校验通过。` : `全部 ${done} 张图集校验通过。`;
    if (assets.every(a => a.ready)) window.dispatchEvent(new Event('art-restored'));
  } finally {
    checking = false;
    void refreshArtStatus();
  }
}

export function initArtStatus(body: HTMLElement) {
  renderTransfers();
  void refreshArtStatus();
  const state = body.querySelector<HTMLElement>('[data-persist-status]')!;
  const button = body.querySelector<HTMLButtonElement>('[data-persist]')!;
  async function update(request: boolean) {
    button.disabled = true;
    const storage = navigator.storage;
    if (!storage?.persisted) {
      state.textContent = '当前浏览器不支持查询';
      button.hidden = true;
      return;
    }
    try {
      const granted = request ? await storage.persist() : await storage.persisted();
      state.textContent = granted ? '已授权' : request ? '未获授权，仍可正常缓存' : '未授权';
      button.hidden = granted || !storage.persist;
      if (!granted && !storage.persist) state.textContent = '当前浏览器不支持申请';
    } catch {
      state.textContent = request ? '申请失败，请稍后重试' : '暂时无法查询';
      button.hidden = !storage.persist;
    } finally {
      button.disabled = false;
    }
  }
  button.onclick = () => void update(true);
  void update(false);
}

async function loadImage(asset: Asset, retry: boolean, checkingCache = false) {
  const { image, url, path } = asset;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 180000);
  let src = '';
  try {
    const result = await artwork(new URL(url, document.baseURI), path, retry, controller.signal, checkingCache);
    if (asset.ready) return result;
    const { blob } = result;
    src = URL.createObjectURL(blob);
    image.src = src;
    await image.decode();
    asset.ready = image.naturalWidth > 0;
    if (asset.ready) document.documentElement.style.setProperty(cssName(path), `url("${src}")`);
    if (asset.ready) return result;
  } catch {
    // A failed cache repair must not invalidate a working on-screen image.
    return undefined;
  } finally {
    if (!checkingCache) bootProgress(path,asset.ready?undefined:0);
    if (!asset.ready && src) URL.revokeObjectURL(src);
    clearTimeout(timer);
    if (!checkingCache && document.querySelector('[data-art-cache]')) {
      clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(refreshArtStatus, 350);
    }
  }
}

export async function preloadGameAssets(onReadyToRender: () => void) {
  const loader = document.getElementById('boot-loader')!;
  const detail = document.getElementById('boot-detail')!;
  const actions = document.getElementById('boot-actions')!;
  const retryButton = document.getElementById('boot-retry')!;
  const hint = document.getElementById('boot-hint')!;
  const total = assets.length;
  const missing = () => assets.filter(a => !a.ready);
  let entered = false;

  function progress(message?: string) {
    const loaded = total - missing().length;
    const ratio = total ? loaded / total : 1;
    if (loaded === total) {
      document.getElementById('boot-bar')!.style.width = '100%';
      document.getElementById('boot-pct')!.textContent = '100%';
    }
    const tip = STAGE_TIPS[Math.min(STAGE_TIPS.length - 1, Math.floor(ratio * STAGE_TIPS.length))];
    detail.textContent = `${message || tip} (${loaded}/${total})`;
  }

  function enter() {
    if (entered) return;
    entered = true;
    onReadyToRender();
    loader.classList.add('fade-out');
    window.setTimeout(() => loader.remove(), 460);
  }

  async function batch(retry: boolean) {
    const queue = missing();
    async function worker() {
      for (let asset = queue.shift(); asset; asset = queue.shift()) {
        await loadImage(asset, retry);
        if (!entered) progress(retry ? '正在修复缺失图集…' : undefined);
      }
    }
    await Promise.all(Array.from({ length: 4 }, worker));
  }

  async function run(first = false) {
    if (loading || checking) return;
    loading = true;
    report = '';
    void refreshArtStatus();
    actions.hidden = true;
    if (!entered) progress(first ? undefined : '正在修复缺失图集…');
    const slow = window.setTimeout(() => {
      if (entered) return;
      hint.textContent = '图集仍在下载，可先进入游戏，图片会陆续显示。';
      retryButton.hidden = true;
      actions.hidden = false;
    }, 8000);
    if (first) await batch(false);
    if (missing().length && (!first || navigator.onLine)) await batch(true);
    window.clearTimeout(slow);
    loading = false;
    void refreshArtStatus();
    const failed = missing();
    if (!failed.length) {
      window.removeEventListener('online', retry);
      if (entered) window.dispatchEvent(new Event('art-restored'));
      else {
        progress('画卷就绪');
        enter();
      }
    } else {
      console.warn('未加载的游戏图集', failed.map(a => a.path));
      if (!entered) {
        progress(`${failed.length} 张图集加载失败`);
        hint.textContent = '请联网重试。暂时进入后，恢复联网会自动补图。';
        retryButton.hidden = false;
        actions.hidden = false;
      }
      window.addEventListener('online', retry);
    }
  }
  function retry() { void run(); }
  retryButton.onclick = retry;
  document.getElementById('boot-continue')!.onclick = enter;
  await run(true);
}
