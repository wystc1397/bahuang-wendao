import { SCHOOL_LABEL } from './realms';
import type { ElementSchool } from '../types/game';
import {
  DifficultyLevel,
  EquipAffix,
  EquipItem,
  EquipQuality,
  EquipSetId,
  EquipSlot,
  GemColor,
} from '../types/game';

export interface DifficultyConfig {
  level: DifficultyLevel;
  name: string;
  tag: string;
  color: string;
  mobCountMult: number;
  hpMult: number;
  atkMult: number;
  mfBonus: number;
  expMult: number;
  goldMult: number;
  elitePacks: number;
  eliteAffixCount: number;
  maxGemTier: number;
  desc: string;
}

export const DIFFICULTY_TIERS: DifficultyConfig[] = [
  {
    level: 0,
    name: '凡尘',
    tag: '普通',
    color: '#2d6a5b',
    mobCountMult: 1.0,
    hpMult: 1.0,
    atkMult: 1.0,
    mfBonus: 0,
    expMult: 1.0,
    goldMult: 1.0,
    elitePacks: 1,
    eliteAffixCount: 1,
    maxGemTier: 2,
    desc: '怪群翻倍，1组精英，适合爽快割草入门',
  },
  {
    level: 1,
    name: '噩梦',
    tag: '苦难 I',
    color: '#2b6cb0',
    mobCountMult: 1.25,
    hpMult: 1.65,
    atkMult: 1.3,
    mfBonus: 80,
    expMult: 1.6,
    goldMult: 1.5,
    elitePacks: 2,
    eliteAffixCount: 1,
    maxGemTier: 3,
    desc: '2组精英怪群，掉宝率 +80%，经验灵石大幅提升',
  },
  {
    level: 2,
    name: '地狱',
    tag: '苦难 II',
    color: '#7c3aed',
    mobCountMult: 1.45,
    hpMult: 2.6,
    atkMult: 1.65,
    mfBonus: 180,
    expMult: 2.4,
    goldMult: 2.2,
    elitePacks: 2,
    eliteAffixCount: 2,
    maxGemTier: 4,
    desc: '双词缀精英群，掉宝率 +180%，高概率出绿装与橙装',
  },
  {
    level: 3,
    name: '炼狱',
    tag: '苦难 III',
    color: '#c9781b',
    mobCountMult: 1.65,
    hpMult: 4.0,
    atkMult: 2.1,
    mfBonus: 300,
    expMult: 3.5,
    goldMult: 3.2,
    elitePacks: 3,
    eliteAffixCount: 2,
    maxGemTier: 5,
    desc: '3组强力精英潮，掉宝率 +300%，直掉高阶宝石与套装',
  },
  {
    level: 4,
    name: '天谴',
    tag: '终极折磨',
    color: '#b83b2a',
    mobCountMult: 1.9,
    hpMult: 6.2,
    atkMult: 2.7,
    mfBonus: 450,
    expMult: 5.0,
    goldMult: 4.5,
    elitePacks: 3,
    eliteAffixCount: 3,
    maxGemTier: 6,
    desc: '三词缀天谴怪海，掉宝率 +450%，高概率爆红品太古洪荒装！',
  },
];

export const EQUIP_SLOTS: EquipSlot[] = ['weapon', 'armor', 'boots', 'helm', 'amulet', 'ring', 'offhand', 'shoulder', 'wrist', 'belt', 'legs', 'ring2'];

export const EQUIP_SLOT_META: Record<
  EquipSlot,
  { name: string; icon: string; category: 'weapon' | 'armor' | 'jewelry' }
> = {
  weapon: { name: '兵刃', icon: '⚔', category: 'weapon' },
  armor: { name: '道袍', icon: '👘', category: 'armor' },
  boots: { name: '法靴', icon: '👢', category: 'armor' },
  helm: { name: '冠冕', icon: '👑', category: 'armor' },
  amulet: { name: '玉佩', icon: '🧿', category: 'jewelry' },
  offhand: { name: '副手', icon: '◇', category: 'weapon' },
  shoulder: { name: '护肩', icon: '◇', category: 'armor' },
  wrist: { name: '护腕', icon: '◇', category: 'armor' },
  belt: { name: '腰带', icon: '◇', category: 'armor' },
  legs: { name: '护腿', icon: '◇', category: 'armor' },
  ring2: { name: '副戒', icon: '◇', category: 'jewelry' },
  ring: { name: '纳戒', icon: '💍', category: 'jewelry' },
};

export const EQUIP_QUALITY_META: Record<
  EquipQuality,
  { name: string; color: string; beamColor: string; salvageIron: number; affixCount: number }
> = {
  white: { name: '凡品', color: '#6c665c', beamColor: '#c9c2b2', salvageIron: 4, affixCount: 1 },
  blue: { name: '灵纹', color: '#2b6cb0', beamColor: '#5aa9ff', salvageIron: 10, affixCount: 2 },
  yellow: { name: '玄稀', color: '#b7791f', beamColor: '#ffd35c', salvageIron: 22, affixCount: 3 },
  orange: { name: '暗金传奇', color: '#d95f18', beamColor: '#ff8a2b', salvageIron: 55, affixCount: 4 },
  set: { name: '仙宗套装', color: '#1b8a4b', beamColor: '#2de37e', salvageIron: 65, affixCount: 4 },
  ancient: { name: '远古仙器', color: '#8441af', beamColor: '#db91ff', salvageIron: 220, affixCount: 6 },
  chaos: { name: '混沌神器', color: '#a23273', beamColor: '#ffc1e1', salvageIron: 360, affixCount: 7 },
  primal: { name: '太古洪荒', color: '#c82333', beamColor: '#ff334b', salvageIron: 140, affixCount: 5 },
};

export interface EquipSetDef {
  id: EquipSetId;
  name: string;
  schoolHint: string;
  color: string;
  bonus2: string;
  bonus4: string;
  bonus6: string;
  pieceNames: Partial<Record<EquipSlot, string>>;
  school?: ElementSchool;
  path?: 1 | 2;
}

const classics: Record<string, EquipSetDef> = {
  set_sword: {
    id: 'set_sword',
    name: '太虚剑仙套',
    schoolHint: '剑 / 风',
    color: '#2d8a7b',
    bonus2: '所有弹道额外穿透 +2，暴击率 +10%',
    bonus4: '每次施放身法立即召唤 6 柄自动追踪飞剑',
    bonus6: '暴击时触发「万剑归宗」全屏剑雨，造成 180% 攻击范围伤害',
    pieceNames: {
      weapon: '太虚青霜剑',
      armor: '太虚流云袍',
      boots: '太虚踏风履',
      helm: '太虚剑意冠',
      amulet: '太虚清心佩',
      ring: '太虚御剑戒',
    },
  },
  set_fire: {
    id: 'set_fire',
    name: '焚天炎帝套',
    schoolHint: '火 / 雷',
    color: '#d95326',
    bonus2: '攻击力 +20%，暴击伤害 +35%',
    bonus4: '击杀敌人引发「焚天尸爆」，炸伤周围敌人造成目标 35% 最大生命伤害',
    bonus6: '绝技冷却缩减 35%，且释放绝技时额外召唤 3 颗焚天陨星轰炸全场',
    pieceNames: {
      weapon: '焚天赤霄刃',
      armor: '焚天火凤袍',
      boots: '焚天踏炎靴',
      helm: '焚天炎帝冠',
      amulet: '焚天烈阳佩',
      ring: '焚天熔核戒',
    },
  },
  set_blood: {
    id: 'set_blood',
    name: '修罗血魔套',
    schoolHint: '刀 / 枪 / 拳',
    color: '#b82424',
    bonus2: '全局吸血 +12%，攻击力 +18%',
    bonus4: '血量越低伤害与暴击越高（最高 +100% 增伤与 +25% 暴击）',
    bonus6: '击杀敌人回复 4% 护盾，且每 3 次攻击释放大范围血魔震荡波',
    pieceNames: {
      weapon: '修罗嗜血戟',
      armor: '修罗玄煞铠',
      boots: '修罗疾影靴',
      helm: '修罗战魔盔',
      amulet: '修罗血玉佩',
      ring: '修罗杀伐戒',
    },
  },
  set_summon: {
    id: 'set_summon',
    name: '九幽万灵套',
    schoolHint: '木 / 土',
    color: '#2e8b57',
    bonus2: '生命上限 +25%，每秒自动召唤 1 只灵傀协助作战（上限 +3）',
    bonus4: '召唤物与助战友军伤害翻倍（+100%）',
    bonus6: '每存在 1 只召唤物提供 8% 减伤与 +22% 全局伤害',
    pieceNames: {
      weapon: '九幽招魂幡',
      armor: '九幽万木衣',
      boots: '九幽灵步履',
      helm: '九幽青冥冠',
      amulet: '九幽聚灵佩',
      ring: '九幽御兽戒',
    },
  },
  set_frost: {
    id: 'set_frost',
    name: '玄冥冰魄套',
    schoolHint: '水 / 掌 / 指',
    color: '#2980b9',
    bonus2: '攻击附带寒霜减速（-30% 移速）与 +20% 易伤',
    bonus4: '对减速敌人暴击时触发「冰魄碎裂」，附加 15% 目标当前生命真伤',
    bonus6: '每 4 秒自动释放全屏「玄冥冰环」冻结并重创周围所有敌人',
    pieceNames: {
      weapon: '玄冥寒玉杖',
      armor: '玄冥冰蚕袍',
      boots: '玄冥踏雪靴',
      helm: '玄冥凝霜冠',
      amulet: '玄冥寒髓佩',
      ring: '玄冥冰魄戒',
    },
  },
  set_treasure: {
    id: 'set_treasure',
    name: '天命聚宝套',
    schoolHint: '全流派刷宝',
    color: '#c9922b',
    bonus2: '灵石与修为获取 +80%，移速 +15%',
    bonus4: '掉宝率 (MF) +120%，精英怪必定额外多掉 1 件装备或宝石',
    bonus6: '拾取战场灵石/战利品触发 3 秒「聚宝神威」：移速 +30%、暴击 +30% 且释放金光冲击波',
    pieceNames: {
      weapon: '天命如意尺',
      armor: '天命金丝袍',
      boots: '天命追财履',
      helm: '天命聚宝冠',
      amulet: '天命乾坤佩',
      ring: '天命贪婪戒',
    },
  },
};

const paths: Record<ElementSchool, [string,string]> = {
  sword: ['万剑归宗','无影剑仙'], blade: ['血海魔尊','破天狂刀'],
  spear: ['龙胆战神','百鸟朝凤'], fist: ['金刚不灭','震山撼岳'],
  palm: ['如来神掌','排山倒海'], finger: ['六脉神通','封天绝脉'],
  fire: ['九阳焚世','凤凰涅槃'], water: ['冰封万里','沧海潮生'],
  thunder: ['九霄雷帝','万雷天牢'], wind: ['风神降世','虚空行者'],
  wood: ['万灵召唤','万毒噬心'], earth: ['不动明王','大地之怒'],
};
export const schoolProcs: Record<ElementSchool,string> = {
  sword:'召来三柄追踪飞剑', blade:'施加流血并恢复 6% 生命', spear:'破甲三层并追加 120% 攻击',
  fist:'获得 15% 生命护盾并积累内劲', palm:'震退周围小怪并施加寒霜', finger:'破甲并减少绝技冷却 1 秒',
  fire:'引燃附近敌人并叠加三层灼烧', water:'寒霜减速周围敌人，恢复 15% 灵力',
  thunder:'雷击附近三敌，各造成 150% 攻击伤害', wind:'身法冷却减少 1 秒，回复 2 点神通',
  wood:'召唤两只灵傀助战 6 秒', earth:'获得 20% 生命护盾并唤出石傀',
};
export const EQUIP_SETS = classics as Record<EquipSetId, EquipSetDef>;
for (const school of Object.keys(paths) as ElementSchool[]) {
  for (const path of [1,2] as const) {
    const id: EquipSetId = `path_${school}_${path}`;
    const name = paths[school][path-1], label = SCHOOL_LABEL[school];
    EQUIP_SETS[id] = { id, name, school, path, color: path === 1 ? '#14705c' : '#aa5822',
      schoolHint: label, pieceNames: {},
      bonus2: label + '伤害 +30%',
      bonus4: path === 1 ? label + '命中每 2 秒' + schoolProcs[school] : '身法冷却减少 35%，施放获得 12% 生命护盾',
      bonus6: path === 1 ? label + '每 8 次命中引发 300% 攻击的范围爆发' : '施放身法后 4 秒，' + label + '伤害翻倍，暴击率 +20%，首次命中' + schoolProcs[school],
    };
  }
}
export const EQUIP_SET_IDS = Object.keys(EQUIP_SETS) as EquipSetId[];
export const pieceName = (id: EquipSetId, slot: EquipSlot) =>
  EQUIP_SETS[id].pieceNames[slot] ?? EQUIP_SETS[id].name + EQUIP_SLOT_META[slot].name;

export interface LegendaryPowerDef {
  key: string;
  namePrefix: string;
  desc: string;
}

export const LEGENDARY_POWERS: LegendaryPowerDef[] = [
  { key: 'leg_reap', namePrefix: '断魂', desc: '传奇特效：对生命低于 30% 的目标命中伤害 +50%' },
  { key: 'leg_swarm', namePrefix: '御灵', desc: '传奇特效：主动施放绝技时在身旁召来一只幽魂，持续 8 秒' },
  { key: 'leg_barrier', namePrefix: '镇岳', desc: '传奇特效：每次入战获得最大生命 30% 的护盾' },
  { key: 'leg_escape', namePrefix: '踏虚', desc: '传奇特效：施放身法时至少获得 1.2 秒无敌' },
  { key: 'leg_spring', namePrefix: '归元', desc: '传奇特效：每次击杀回复最大灵力的 5%' },
  { key: 'leg_haste', namePrefix: '流光', desc: '传奇特效：身法后 4 秒内普攻间隔缩短 30%' },
  { key: 'leg_multishot', namePrefix: '千机', desc: '传奇特效：普攻与绝技额外发射 +2 道弹道' },
  { key: 'leg_kill_cd', namePrefix: '无影', desc: '传奇特效：每击杀 1 名敌人，全技能冷却立即缩减 0.35 秒' },
  { key: 'leg_crit_shield', namePrefix: '玄武', desc: '传奇特效：每次暴击立即获得 3% 最大生命值护盾' },
  { key: 'leg_meteor_walk', namePrefix: '星陨', desc: '传奇特效：战斗中每 2.2 秒在随机敌人头顶召唤一颗陨星轰炸' },
  { key: 'leg_boss_slayer', namePrefix: '诛仙', desc: '传奇特效：对蓝名精英、金名首领与 Boss 伤害额外 +45%' },
  { key: 'leg_chain_burst', namePrefix: '九霄', desc: '传奇特效：攻击命中时有 28% 概率迸发 3 连跳紫霄雷链' },
  { key: 'leg_vamp_frenzy', namePrefix: '嗜血', desc: '传奇特效：血量高于 75% 时暴击率 +20%、攻击力 +20%' },
  { key: 'leg_gold_nova', namePrefix: '聚财', desc: '传奇特效：掉宝率 (MF) +60%，拾取战利品对周围敌人释放冲击波' },
];

export const GEM_TIER_NAMES = ['', '凡石', '灵晶', '宝玉', '仙髓', '圣钻', '洪荒神石'];

export interface GemColorDef {
  color: GemColor;
  name: string;
  hex: string;
  weaponLabel: (tier: number) => string;
  armorLabel: (tier: number) => string;
  jewelryLabel: (tier: number) => string;
}

export const GEM_COLORS: GemColor[] = ['ruby', 'sapphire', 'emerald', 'amethyst', 'diamond'];

export const GEM_DEFS: Record<GemColor, GemColorDef> = {
  ruby: {
    color: 'ruby',
    name: '赤炎红宝石',
    hex: '#d93829',
    weaponLabel: (t) => `攻击力 +${t * 9}%`,
    armorLabel: (t) => `生命上限 +${t * 10}%`,
    jewelryLabel: (t) => `暴击伤害 +${t * 18}%`,
  },
  sapphire: {
    color: 'sapphire',
    name: '沧溟蓝宝石',
    hex: '#2b7de9',
    weaponLabel: (t) => `冷却缩减 +${t * 4}%`,
    armorLabel: (t) => `灵力上限 +${t * 12}% & 防御 +${t * 8}%`,
    jewelryLabel: (t) => `冷却缩减 +${t * 3}% & 吸血 +${t * 2}%`,
  },
  emerald: {
    color: 'emerald',
    name: '翠微绿宝石',
    hex: '#22a06b',
    weaponLabel: (t) => `暴击率 +${t * 4}%`,
    armorLabel: (t) => `移速 +${t * 4}% & 闪避 +${t * 3}%`,
    jewelryLabel: (t) => `全流派资质 +${t * 10}`,
  },
  amethyst: {
    color: 'amethyst',
    name: '紫霄雷晶石',
    hex: '#8247e5',
    weaponLabel: (t) => `攻击触发连锁闪电 (${t * 8}%概率)`,
    armorLabel: (t) => `受击反弹雷伤 (${t * 25}%攻击)`,
    jewelryLabel: (t) => `对精英/Boss增伤 +${t * 10}%`,
  },
  diamond: {
    color: 'diamond',
    name: '太初金钻',
    hex: '#d4a017',
    weaponLabel: (t) => `对半血以下目标斩杀增伤 +${t * 10}%`,
    armorLabel: (t) => `全局伤害减免 +${t * 4}%`,
    jewelryLabel: (t) => `掉宝率 (MF) +${t * 22}%`,
  },
};

export function getGemEffectText(color: GemColor, tier: number, slot: EquipSlot): string {
  const def = GEM_DEFS[color];
  const cat = EQUIP_SLOT_META[slot].category;
  if (cat === 'weapon') return def.weaponLabel(tier);
  if (cat === 'armor') return def.armorLabel(tier);
  return def.jewelryLabel(tier);
}

const GENERIC_PREFIXES = ['玄铁', '青罡', '紫霄', '赤焰', '寒霜', '星辰', '混元', '沧澜', '镇岳', '流光'];
const GENERIC_SLOT_NOUNS: Record<EquipSlot, string[]> = {
  weapon: ['灵剑', '战刀', '长枪', '法杖', '古尺'],
  armor: ['道袍', '玄甲', '法衣', '云裳'],
  boots: ['法靴', '云履', '疾步靴'],
  helm: ['道冠', '玉冕', '战盔'],
  amulet: ['玉佩', '护符', '灵坠'],
  offhand: ['副手'],
  shoulder: ['护肩'],
  wrist: ['护腕'],
  belt: ['腰带'],
  legs: ['护腿'],
  ring2: ['副戒'],
  ring: ['纳戒', '指环', '道戒'],
};

let equipSeq = 1;

export function rollSingleAffix(realmLevel: number, isPrimal: boolean): EquipAffix {
  const scale = Math.pow(1.42, realmLevel);
  const mult = isPrimal ? 1.45 : 0.75 + Math.random() * 0.5;
  const pick = Math.floor(Math.random() * 10);
  switch (pick) {
    case 0: {
      const v = Math.max(8, Math.round(16 * scale * mult));
      return { label: `攻击 +${v}`, atk: v };
    }
    case 1: {
      const v = Math.max(5, Math.round((8 + realmLevel * 1.4) * (isPrimal ? 1.35 : 0.8 + Math.random() * 0.4)));
      return { label: `攻击 +${v}%`, atkPct: v / 100 };
    }
    case 2: {
      const v = Math.max(45, Math.round(95 * scale * mult));
      return { label: `生命 +${v}`, hp: v };
    }
    case 3: {
      const v = Math.max(6, Math.round((9 + realmLevel * 1.5) * (isPrimal ? 1.35 : 0.8 + Math.random() * 0.4)));
      return { label: `生命 +${v}%`, hpPct: v / 100 };
    }
    case 4: {
      const v = Math.max(3, Math.round((5 + realmLevel * 0.8) * (isPrimal ? 1.35 : 0.75 + Math.random() * 0.45)));
      return { label: `暴击率 +${v}%`, crit: v };
    }
    case 5: {
      const v = Math.max(12, Math.round((18 + realmLevel * 3) * (isPrimal ? 1.4 : 0.75 + Math.random() * 0.45)));
      return { label: `暴击伤害 +${v}%`, critDmgPct: v };
    }
    case 6: {
      const v = Math.max(4, Math.round((5 + realmLevel * 0.7) * (isPrimal ? 1.35 : 0.75 + Math.random() * 0.45)));
      return { label: `冷却缩减 +${v}%`, cdReducePct: v };
    }
    case 7: {
      const v = Math.max(3, Math.round((4 + realmLevel * 0.5) * (isPrimal ? 1.35 : 0.75 + Math.random() * 0.45)));
      return { label: `吸血 +${v}%`, lifestealPct: v };
    }
    case 8: {
      const v = Math.max(10, Math.round((18 + realmLevel * 4) * (isPrimal ? 1.45 : 0.75 + Math.random() * 0.5)));
      return { label: `掉宝率 (MF) +${v}%`, mfPct: v };
    }
    default: {
      const v = Math.max(8, Math.round((12 + realmLevel * 2) * (isPrimal ? 1.4 : 0.75 + Math.random() * 0.45)));
      return { label: `对精英/Boss 增伤 +${v}%`, eliteDmgPct: v };
    }
  }
}

export function gearBase(slot: EquipSlot, realm: number, quality: EquipQuality) {
  const power = {white:0.75,blue:1,yellow:1.25,orange:1.55,set:1.65,primal:2.1,ancient:2.4,chaos:2.8};
  const scale = Math.pow(1.48,realm)*power[quality];
  const cat = EQUIP_SLOT_META[slot].category;
  return {
    baseAtk:cat==='armor'?undefined:Math.round((cat==='weapon'?28:14)*scale),
    baseHp:cat==='weapon'?undefined:Math.round((cat==='armor'?160:85)*scale),
    baseDef:cat==='armor'?Math.round(12*scale):undefined,
  };
}

export function rollEquipmentDrop(
  realmLevel: number,
  mfPct: number,
  forcedQuality?: EquipQuality, focus?: EquipSetId
): EquipItem {
  const slot = EQUIP_SLOTS[Math.floor(Math.random() * EQUIP_SLOTS.length)];
  const mfFactor = 1 + Math.max(0, mfPct) / 100;

  let quality: EquipQuality = forcedQuality || 'white';
  if (!forcedQuality) {
    const r = Math.random();
    const primalRate = Math.min(0.1, 0.008 * mfFactor);
    const setRate = Math.min(0.26, 0.055 * mfFactor);
    const orangeRate = Math.min(0.28, 0.075 * mfFactor);
    const yellowRate = 0.25;
    const blueRate = 0.24;
    if (r < primalRate) quality = 'primal';
    else if (r < primalRate + setRate) quality = 'set';
    else if (r < primalRate + setRate + orangeRate) quality = 'orange';
    else if (r < primalRate + setRate + orangeRate + yellowRate) quality = 'yellow';
    else if (r < primalRate + setRate + orangeRate + yellowRate + blueRate) quality = 'blue';
    else quality = 'white';
  }

  const isPrimal = ['primal','ancient','chaos'].includes(quality);
  const base = gearBase(slot,realmLevel,quality);

  let name = '';
  let setId: EquipSetId | undefined;
  let legendaryKey: string | undefined;
  let legendaryDesc: string | undefined;

  if (quality === 'set' || (quality === 'primal' && Math.random() < 0.55)) {
    setId = focus && Math.random() < 0.6 ? focus : EQUIP_SET_IDS[Math.floor(Math.random() * EQUIP_SET_IDS.length)];
    name = `${isPrimal ? '太古·' : ''}${pieceName(setId, slot)}`;
  } else if (quality === 'orange' || isPrimal) {
    const leg = LEGENDARY_POWERS[Math.floor(Math.random() * LEGENDARY_POWERS.length)];
    legendaryKey = leg.key;
    legendaryDesc = leg.desc;
    const noun = GENERIC_SLOT_NOUNS[slot][Math.floor(Math.random() * GENERIC_SLOT_NOUNS[slot].length)];
    name = `${isPrimal ? EQUIP_QUALITY_META[quality].name+'·' : ''}${leg.namePrefix}${noun}`;
  } else {
    const pre = GENERIC_PREFIXES[Math.floor(Math.random() * GENERIC_PREFIXES.length)];
    const noun = GENERIC_SLOT_NOUNS[slot][Math.floor(Math.random() * GENERIC_SLOT_NOUNS[slot].length)];
    name = `${pre}${noun}`;
  }

  const affixCount = EQUIP_QUALITY_META[quality].affixCount;
  const affixes: EquipAffix[] = [];
  for (let i = 0; i < affixCount; i++) {
    affixes.push(rollSingleAffix(realmLevel, isPrimal));
  }

  let maxSockets = 0;
  if (isPrimal) maxSockets = 3;
  else if (quality === 'set' || quality === 'orange') maxSockets = Math.random() < 0.55 ? 2 : 3;
  else if (quality === 'yellow') maxSockets = Math.random() < 0.6 ? 1 : 2;
  else if (quality === 'blue') maxSockets = Math.random() < 0.5 ? 1 : 0;

  return {
    id: `eq_${Date.now()}_${equipSeq++}_${Math.floor(Math.random() * 999)}`,
    name,
    slot,
    quality,
    realmLevel,
    setId,
    legendaryKey,
    legendaryDesc,
    ...base,
    affixes,
    maxSockets,
    gems: [],
  };
}

export const highGrade = (item: EquipItem) => ['primal','ancient','chaos'].includes(item.quality);

export function rerollGearAffixes(item: EquipItem): void {
  const isPrimal = highGrade(item);
  const old = item.affixes;
  const count = item.affixes.length || EQUIP_QUALITY_META[item.quality].affixCount;
  item.affixes = [];
  for (let i = 0; i < count; i++) {
    item.affixes.push(item.fixed?.includes(i) ? old[i] : rollSingleAffix(item.realmLevel, isPrimal));
  }
}

export function rollGemDrop(diffLevel: DifficultyLevel): { color: GemColor; tier: number } {
  const color = GEM_COLORS[Math.floor(Math.random() * GEM_COLORS.length)];
  const maxTier = DIFFICULTY_TIERS[diffLevel]?.maxGemTier || 2;
  const tier = Math.max(1, Math.min(maxTier, 1 + Math.floor(Math.random() * Math.min(maxTier, diffLevel + 2))));
  return { color, tier };
}
