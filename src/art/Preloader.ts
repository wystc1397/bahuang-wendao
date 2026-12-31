/// <reference types="vite/client" />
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

function loadImage(asset: Asset, retry: boolean): Promise<boolean> {
  const { image, url, path } = asset;
  const source = new URL(url, document.baseURI);
  // A distinct request bypasses a broken entry in both old and new workers.
  if (retry) source.searchParams.set('art-retry', String(Date.now()));
  return new Promise(resolve => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      image.onload = image.onerror = null;
      asset.ready = ok && image.naturalWidth > 0;
      if (asset.ready && retry) {
        const name = path.split('/').pop()!.replace('.webp', '');
        document.documentElement.style.setProperty('--art-' + name, `url("${source.href}")`);
      }
      resolve(asset.ready);
    };
    const timer = window.setTimeout(() => {
      finish(false);
      image.removeAttribute('src');
    }, 180000);
    image.onerror = () => finish(false);
    image.onload = () => {
      if (image.decode) image.decode().then(() => finish(true), () => finish(false));
      else finish(true);
    };
    image.src = source.href;
  });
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
  let loading = false;

  function progress(message?: string) {
    const loaded = total - missing().length;
    const ratio = total ? loaded / total : 1;
    const percent = Math.round(8 + ratio * 92);
    document.getElementById('boot-bar')!.style.width = percent + '%';
    document.getElementById('boot-pct')!.textContent = percent + '%';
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
    if (loading) return;
    loading = true;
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
