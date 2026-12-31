import { artImage } from './Preloader';
import { frontierSprites, wildSprites } from '../data/frontier';
import type { ElementSchool, EquipSetId, EquipSlot, GemColor, MapNode } from '../types/game';

// Row-major order in the artwork, independent of the order of game data.
export const schools: Record<ElementSchool, number> = {
  sword: 0, blade: 1, spear: 2, fist: 3, palm: 4, finger: 5,
  fire: 6, water: 7, thunder: 8, wind: 9, wood: 10, earth: 11,
};
export const beasts = [
  'fox_demon', 'boar_demon', 'spider_demon', 'golem_demon', 'thunder_bat',
  'flame_tiger', 'ghost_sword', 'void_fiend', 'celestial_guard', 'boss_wuluo',
  'boss_shuyao', 'boss_dangkang', 'boss_kaiming', 'boss_shanhui', 'boss_mingshe',
  'boss_jiuwei', 'boss_heluo', 'boss_gouchen', 'boss_taotie', 'boss_luwu',
  'boss_xuangui', 'boss_chongming', 'boss_baize', 'boss_kunpeng', 'boss_yinglong',
  'boss_bifang', 'boss_zhuyin', 'boss_qiongqi', 'boss_hundun',
];
const sects = [
  'sect_qingyun', 'sect_cuiwei', 'sect_lieyang', 'sect_zidian', 'sect_fentian',
  'sect_wanhua', 'sect_jiuxiao', 'sect_qingfeng_pavilion', 'sect_zhanxian', 'sect_chiyou_demon',
];
const sheets = { wild: [4, 16], frontier: [3, 4], heroes: [6, 4], beasts: [5, 6], sects: [2, 5], items: [6, 6] };

function tile(sheet: keyof typeof sheets, index: number, size?: number): string {
  if (index < 0) return '';
  const [cols, rows] = sheets[sheet];
  const x = (index % cols) * 100 / (cols - 1);
  const y = Math.floor(index / cols) * 100 / (rows - 1);
  return `<span aria-hidden="true" class="art ${sheet}" style="--size:${size}px;background-size:${cols * 100}% ${rows * 100}%;background-position:${x}% ${y}%"></span>`;
}

export const portrait = (school: ElementSchool, gender: '男' | '女', size: number) =>
  tile('heroes', (schools[school] ?? 0) + (gender === '女' ? 12 : 0), size);
export const beastArt = (id: string, size = 56) =>
  wildSprites.includes(id) ? tile('wild', wildSprites.indexOf(id), size) :
  frontierSprites.includes(id) ? tile('frontier', frontierSprites.indexOf(id), size)
    : tile('beasts', beasts.indexOf(id), size);
export const sectArt = (id: string) => tile('sects', sects.indexOf(id), 0);
export const skillArt = (school: ElementSchool, size = 40) => tile('items', schools[school] ?? 34, size);

const slots: Record<EquipSlot, number> = { weapon: 12, armor: 13, boots: 14, helm: 15, amulet: 16, ring: 17, offhand: 12, shoulder: 13, wrist: 16, belt: 16, legs: 14, ring2: 17 };
const gems: Record<GemColor, number> = { ruby: 18, sapphire: 19, emerald: 20, amethyst: 21, diamond: 22 };
const sets: Record<string, number> = {
  set_sword: 24, set_fire: 25, set_blood: 26, set_summon: 27, set_frost: 28, set_treasure: 29,
};
for (const [index, school] of ['sword','fire','blade','wood','water','earth','wind','thunder','spear','fist','palm','finger'].entries()) {
  sets['path_'+school+'_1'] = 24 + index % 6;
  sets['path_'+school+'_2'] = 24 + (index+3) % 6;
}
export const gearArt = (slot: EquipSlot, size = 36) => tile('items', slots[slot], size);
export const gemArt = (color: GemColor, size = 22) => tile('items', gems[color], size);
export const setArt = (id: EquipSetId, size = 52) => tile('items', sets[id], size);

const images = { beasts: artImage('./beasts.webp'), sects: artImage('./sects.webp') };

// Clip to the caller's circular path. Keep the original drawing if the tile isn't available.
function paintTile(ctx: CanvasRenderingContext2D, key: keyof typeof images, i: number,
                   radius: number, x: number, y: number): boolean {
  const image = images[key];
  if (i < 0 || !image.naturalWidth) return false;
  const [cols, rows] = sheets[key];
  const w = image.naturalWidth / cols;
  const h = image.naturalHeight / rows;
  const side = Math.min(w, h);
  const sx = (i % cols) * w + (w - side) / 2;
  const sy = Math.floor(i / cols) * h + (h - side) / 2;
  ctx.save();
  ctx.clip();
  ctx.drawImage(image, sx, sy, side, side, x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
  return true;
}

export const paintBeast = (ctx: CanvasRenderingContext2D, id: string, radius: number) =>
  paintTile(ctx, 'beasts', beasts.indexOf(id), radius, 0, 0);

export const lairs: Record<string, string> = {
  lair_fox_valley: 'fox_demon', lair_spider_cave: 'spider_demon',
  lair_thunder_peak: 'thunder_bat', lair_flame_ridge: 'flame_tiger',
  lair_void_rift: 'void_fiend', lair_immortal_ruin: 'celestial_guard',
};
export function paintNode(ctx: CanvasRenderingContext2D, node: MapNode): boolean {
  if (node.sectId) return paintTile(ctx, 'sects', sects.indexOf(node.sectId), 16, node.x, node.y);
  const id = node.bossId || lairs[node.id];
  return !!id && paintTile(ctx, 'beasts', beasts.indexOf(id), 16, node.x, node.y);
}

export const materialArt = (id: string) =>
  tile('items', id.startsWith('pill_') ? 31 : id.startsWith('herb_') ? 32 : 35, 34);

// The six robes in vestments.webp follow the set icons in items.webp.
export const robeIndex = (id?: EquipSetId) => id ? sets[id] - sets.set_sword : 0;
