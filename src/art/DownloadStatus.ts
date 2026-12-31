import type { Transfer } from './Transfer';

const names: Record<string, string> = {
  heroes: '人物头像',
  items: '装备与道具',
  initiate: '初始道袍',
  weapons: '兵刃',
  boots: '法靴',
  crowns: '冠冕',
  vestments: '套装道袍',
  spells: '功法特效',
  sects: '门派',
  beasts: '山海妖兽',
  wild: '九洲妖兽',
  frontier: '边境妖兽',
  assault: '妖王攻击',
  leap: '妖兽跃击',
  lords: '妖王立绘',
  march: '妖兽行进',
  men: '男修立绘',
  women: '女修立绘',
  places: '地图建筑',
  mobs: '妖兽立绘',
  prowl: '妖兽巡游',
  run: '奔跑动作',
  stride: '移动动作',
  abyss: '深渊战场',
  ascension: '飞升仙境',
  coast: '海岸地图',
  court: '庭院战场',
  east: '东部地图',
  glacier: '冰川地图',
  west: '西部地图',
  woods: '山林战场',
};
declare const __ART_SIZES__: Record<string, number>;
const totalBytes = Object.values(__ART_SIZES__).reduce((sum, n) => sum + n, 0);
const receivedBytes = new Map<string, number>();

export function bootProgress(path: string, received?: number) {
  const pct = document.getElementById('boot-pct');
  if (!pct || !totalBytes || !__ART_SIZES__[path]) return;
  const expected = __ART_SIZES__[path];
  receivedBytes.set(path, Math.min(expected, received ?? expected));
  const loaded = [...receivedBytes.values()].reduce((sum, n) => sum + n, 0);
  const percent = Math.min(99, Math.floor((100 * loaded) / totalBytes));
  pct.textContent = percent + '%';
  document.getElementById('boot-bar')!.style.width = percent + '%';
}

const active = new Map<string, Transfer>();
const size = (bytes: number) =>
  bytes < 1048576 ? Math.round(bytes / 1024) + ' KiB' : (bytes / 1048576).toFixed(2) + ' MiB';
let frame = 0;

export function transferStatus(path: string, state: Transfer | null) {
  if (state) {
    active.set(path, state);
    bootProgress(path, state.received);
  } else active.delete(path);
  if (!frame) frame = requestAnimationFrame(renderTransfers);
}

export function renderTransfers() {
  frame = 0;
  for (const panel of document.querySelectorAll<HTMLElement>('[data-transfers]')) {
    panel.hidden = active.size === 0;
    const rows: HTMLElement[] = [];
    for (const [path, state] of active) {
      const { received, total, verifying } = state;
      const file = path
        .split('/')
        .pop()!
        .replace(/(-[\w-]{8})?\.webp$/, '');
      const label = document.createElement('label');
      const title = document.createElement('span');
      const value = document.createElement('span');
      const track = document.createElement('progress');
      title.textContent =
        (verifying ? '校验中' : path.startsWith('update:') ? '更新中' : '下载中') +
        ' · ' +
        (names[file] || file);
      label.title = file + '.webp';
      value.textContent = size(received);
      if (total) {
        track.max = total;
        track.value = received;
        value.textContent +=
          ' / ' +
          size(total) +
          '　' +
          Math.min(received === total ? 100 : 99, Math.round((received * 100) / total)) +
          '%';
      }
      label.append(title, value, track);
      rows.push(label);
    }
    panel.replaceChildren(...rows);
  }
}

navigator.serviceWorker?.addEventListener('message', ({ data }) => {
  if (data?.type === 'ART_TRANSFER') transferStatus('update:' + data.path, data.state);
});
