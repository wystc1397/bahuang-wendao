import type { EquipItem, EquipQuality, SaveData } from '../types/game';
import { EQUIP_QUALITY_META, rollEquipmentDrop } from '../data/equipment';

export const jewelDefs: Record<string, [string, string]> = {
  kill: ['杀戮之心', '每次连杀增伤，最多计 30 连'],
  ice: ['困兽之魂', '对寒霜或破甲目标增伤'],
  army: ['万灵之眼', '提高召唤物攻击'],
  gold: ['贪婪之石', '增加寻宝率和移速'],
  life: ['不灭金丹', '每战抵挡一次致命伤，恢复生命'],
  lone: ['孤狼之魂', '敌人不超过 3 个时增伤'],
  bolt: ['天雷灵晶', '提高连锁闪电概率'],
  time: ['时间之沙', '提高全技能冷却缩减'],
};
export function jewelPower(save: SaveData, id: string) {
  const level = save.jewels?.[id] ?? 0;
  return level ? 10 + level * 0.2 + [25, 50, 100].filter((n) => level >= n).length * 5 : 0;
}
export const powerType = (key: string) =>
  ['leg_crit_shield', 'leg_vamp_frenzy', 'leg_escape', 'leg_barrier'].includes(key)
    ? '御守'
    : ['leg_gold_nova', 'leg_kill_cd', 'leg_spring', 'leg_haste'].includes(key)
      ? '辅助'
      : '攻伐';

export function protectedGear(save: SaveData, item: EquipItem) {
  return item.locked || Object.values(save.presets ?? {}).some((p) => p.gear.includes(item.id));
}
export function lootRule(save: SaveData, item: EquipItem) {
  if (
    protectedGear(save, item) ||
    item.setId ||
    item.legendaryKey ||
    item.gems.length ||
    !['white', 'blue', 'yellow'].includes(item.quality)
  )
    return 'keep';
  return save.filters?.[item.quality] ?? 'keep';
}
export function collectGear(save: SaveData, drops: EquipItem[]) {
  let iron = 0,
    count = 0;
  const kept = drops.filter((item) => {
    if (lootRule(save, item) !== 'salvage') return true;
    count++;
    iron += EQUIP_QUALITY_META[item.quality].salvageIron;
    return false;
  });
  save.forgeIron = (save.forgeIron || 0) + iron;
  (save.gearBag ??= []).unshift(...kept);
  return { kept, count, iron };
}
export function saveBuild(s: SaveData, index: number) {
  (s.presets ??= {})[index] = {
    gear: Object.values(s.equippedGear ?? {}).map((i) => i.id),
    skills: Object.values(s.equipped).map((i) => i.uid),
    powers: [...(s.cube ?? [])],
    jewels: [...(s.socketed ?? [])],
  };
}
export function restoreBuild(s: SaveData, index: number) {
  const p = s.presets?.[index];
  if (!p) return false;
  const gear = [...(s.gearBag ?? []), ...Object.values(s.equippedGear ?? {})];
  const skills = [...s.skillBag, ...Object.values(s.equipped)];
  const selected = gear.filter((i) => p.gear.includes(i.id));
  const equipped = skills.filter((i) => p.skills.includes(i.uid));
  if (
    selected.length !== p.gear.length ||
    equipped.length !== p.skills.length ||
    new Set(selected.map((i) => i.slot)).size !== selected.length ||
    new Set(equipped.map((i) => i.slot)).size !== equipped.length
  )
    return false;
  s.equippedGear = Object.fromEntries(selected.map((i) => [i.slot, i]));
  s.gearBag = gear.filter((i) => !p.gear.includes(i.id));
  s.equipped = Object.fromEntries(equipped.map((i) => [i.slot, i]));
  s.skillBag = skills.filter((i) => !p.skills.includes(i.uid));
  s.cube = [...p.powers];
  s.socketed = [...p.jewels];
  return true;
}

export const realms = [
  ['万剑遗冢', '剑雨追击', 'woods'],
  ['赤炎魔窟', '地火连爆', 'abyss'],
  ['极寒冰狱', '寒潮减速', 'court'],
  ['万妖深渊', '妖潮增援', 'woods'],
  ['灵石宝库', '灵石翻倍', 'court'],
  ['混沌虚空', '精英增援与落雷', 'abyss'],
] as const;
export interface Rift {
  floor: number;
  limit: number;
  theme: number;
  hidden: boolean;
  event: number;
}
export const events = ['灵泉 · 过关回复三成生命', '宝窟 · 额外玄铁', '星辉 · 额外星砂'];
export function rollRift(floor: number, timed: boolean): Rift {
  return {
    floor,
    limit: timed ? 180 : 0,
    theme: Math.floor(Math.random() * realms.length),
    hidden: Math.random() < 0.18,
    event: Math.floor(Math.random() * events.length),
  };
}

export function rewardRift(s: SaveData, r: Rift, drops: EquipItem[]) {
  const first = (s.riftFloor ?? 0) < r.floor;
  s.riftFloor = Math.max(s.riftFloor ?? 0, r.floor);
  const keys = Object.keys(jewelDefs);
  const missing = keys.filter((k) => !s.jewels?.[k]);
  const key = missing[Math.floor(Math.random() * missing.length)];
  const dust = 3 + Math.floor(r.floor / 2) + (r.limit ? 3 : 0) + (r.event === 2 ? 4 : 0) + (key ? 0 : 3);
  if (key) (s.jewels ??= {})[key] = 1;
  s.dust = (s.dust ?? 0) + dust;
  const iron = r.event === 1 ? 65 : 25;
  s.forgeIron = (s.forgeIron ?? 0) + iron;
  if (first) s.fruitPoints = (s.fruitPoints ?? 0) + 1;
  const grade: EquipQuality =
    r.hidden && r.floor >= 5
      ? 'chaos'
      : r.floor >= 3 && (r.hidden || Math.random() < 0.25)
        ? 'ancient'
        : 'primal';
  drops.push(rollEquipmentDrop(s.realmIndex, 0, grade, s.focusSet));
  return [
    key && jewelDefs[key][0],
    '星砂 +' + dust,
    '玄铁 +' + iron,
    first && '首通道果 +1',
    EQUIP_QUALITY_META[grade].name,
  ]
    .filter(Boolean)
    .join(' · ');
}
