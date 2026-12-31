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

function loadSingleImage(url: string, timeoutMs = 10000): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(done, timeoutMs);
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(done, done);
      } else {
        done();
      }
    };
    img.onerror = done;
    img.src = url;
  });
}

export async function preloadGameAssets(onReadyToRender?: () => void): Promise<void> {
  const urls = Array.from(new Set(Object.values(ART_GLOB).filter(Boolean)));
  const loader = document.getElementById('boot-loader');
  const bar = document.getElementById('boot-bar');
  const pctEl = document.getElementById('boot-pct');
  const detailEl = document.getElementById('boot-detail');

  const total = urls.length;
  let loaded = 0;

  const updateUi = (percent: number, detail: string) => {
    const clamped = Math.max(8, Math.min(100, Math.round(percent)));
    if (bar) bar.style.width = `${clamped}%`;
    if (pctEl) pctEl.textContent = `${clamped}%`;
    if (detailEl) detailEl.textContent = detail;
  };

  if (total === 0) {
    updateUi(100, '画卷就绪');
    onReadyToRender?.();
    if (loader) {
      loader.classList.add('fade-out');
      window.setTimeout(() => loader.remove(), 460);
    }
    return;
  }

  updateUi(12, `${STAGE_TIPS[0]} (0/${total})`);

  // 控制并发数为 6，避免移动端 Safari 并发连接阻塞
  const concurrency = 6;
  let cursor = 0;

  const worker = async () => {
    while (cursor < total) {
      const idx = cursor++;
      await loadSingleImage(urls[idx]);
      loaded++;
      const ratio = loaded / total;
      const pct = 12 + ratio * 88;
      const tip = STAGE_TIPS[Math.min(STAGE_TIPS.length - 1, Math.floor(ratio * STAGE_TIPS.length))];
      updateUi(pct, `${tip} (${loaded}/${total})`);
    }
  };

  await Promise.all(Array.from({ length: Math.min(concurrency, total) }, () => worker()));

  updateUi(100, `画卷就绪 (${total}/${total})`);
  onReadyToRender?.();

  if (loader) {
    // 稍作停顿让玩家看到 100%，再淡出进入标题界面
    window.setTimeout(() => {
      loader.classList.add('fade-out');
      window.setTimeout(() => loader.remove(), 460);
    }, 160);
  }
}
