import { ElementSchool, Rarity, SkillAffix, SkillItem, SkillSlot } from '../types/game';

interface SkillTemplate {
  templateId: string;
  name: string;
  school: ElementSchool;
  slot: SkillSlot;
  desc: string;
  baseDamage: number;
  cooldown: number;
  mpCost: number;
}

export const SKILL_TEMPLATES: SkillTemplate[] = [
  // ===== 剑修 =====
  {
    templateId: 'sword_atk_qingfeng',
    name: '清风剑',
    school: 'sword',
    slot: 'attack',
    desc: '高速斩出穿透青色剑气，命中叠「流血」印记。',
    baseDamage: 1.05,
    cooldown: 0.34,
    mpCost: 0,
  },
  {
    templateId: 'sword_atk_yueying',
    name: '月影剑',
    school: 'sword',
    slot: 'attack',
    desc: '扇形齐发 3 道短剑气，近中距离极易叠满「流血」。',
    baseDamage: 0.62,
    cooldown: 0.44,
    mpCost: 0,
  },
  {
    templateId: 'sword_sp_jueying',
    name: '绝影剑',
    school: 'sword',
    slot: 'special',
    desc: '齐射 5 柄疾风飞剑，命中「流血」敌人引爆额外伤害并缩减自身冷却。',
    baseDamage: 1.1,
    cooldown: 3.6,
    mpCost: 22,
  },
  {
    templateId: 'sword_mo_jianying',
    name: '剑影步',
    school: 'sword',
    slot: 'motion',
    desc: '化作青虹瞬移并短暂无敌，沿途留下 3 柄延迟追击飞剑。',
    baseDamage: 0.85,
    cooldown: 4.5,
    mpCost: 18,
  },
  {
    templateId: 'sword_ult_wanjian',
    name: '万剑归宗',
    school: 'sword',
    slot: 'ultimate',
    desc: '【需 8 层充能】展开御剑领域，4 秒内暴雨般向全场倾泻无数飞剑！',
    baseDamage: 1.25,
    cooldown: 16,
    mpCost: 42,
  },

  // ===== 火修 =====
  {
    templateId: 'fire_atk_huowan',
    name: '火丸术',
    school: 'fire',
    slot: 'attack',
    desc: '发射赤焰火球，命中炸裂范围伤害并附加「灼烧」。',
    baseDamage: 1.15,
    cooldown: 0.46,
    mpCost: 0,
  },
  {
    templateId: 'fire_atk_haohuo',
    name: '豪火术',
    school: 'fire',
    slot: 'attack',
    desc: '向前方扇形喷吐 4 道烈焰火舌，迅速点燃群怪。',
    baseDamage: 0.72,
    cooldown: 0.5,
    mpCost: 0,
  },
  {
    templateId: 'fire_sp_yanbao',
    name: '炎爆环',
    school: 'fire',
    slot: 'special',
    desc: '爆发烈焰冲击，引爆全场「灼烧」造成巨额范围伤害。',
    baseDamage: 2.35,
    cooldown: 4.2,
    mpCost: 26,
  },
  {
    templateId: 'fire_mo_huohu',
    name: '烈焰身法',
    school: 'fire',
    slot: 'motion',
    desc: '化作炽焰高速突进并无敌，在路径上留下持续灼烧的火莲。',
    baseDamage: 0.95,
    cooldown: 4.8,
    mpCost: 20,
  },
  {
    templateId: 'fire_ult_honglian',
    name: '业火红莲',
    school: 'fire',
    slot: 'ultimate',
    desc: '【需 8 层充能】召唤巨大水墨业火红莲，持续降下毁灭火雨！',
    baseDamage: 1.85,
    cooldown: 17,
    mpCost: 46,
  },

  // ===== 雷修 =====
  {
    templateId: 'thunder_atk_leiguang',
    name: '雷光术',
    school: 'thunder',
    slot: 'attack',
    desc: '释放高频雷球，命中后自动弹射附近敌人并积累「雷涌」。',
    baseDamage: 0.95,
    cooldown: 0.36,
    mpCost: 0,
  },
  {
    templateId: 'thunder_atk_benlei',
    name: '奔雷指',
    school: 'thunder',
    slot: 'attack',
    desc: '极速穿透紫雷指芒，附带额外 15% 会心率。',
    baseDamage: 1.1,
    cooldown: 0.38,
    mpCost: 0,
  },
  {
    templateId: 'thunder_sp_luolei',
    name: '落雷阵',
    school: 'thunder',
    slot: 'special',
    desc: '锁定敌群降下 5 道高暴击天雷，暴击时回复少量灵力。',
    baseDamage: 1.55,
    cooldown: 3.8,
    mpCost: 24,
  },
  {
    templateId: 'thunder_mo_leidun',
    name: '雷遁身法',
    school: 'thunder',
    slot: 'motion',
    desc: '化雷闪烁位移并无敌，落地释放环形雷暴震伤周围妖兽。',
    baseDamage: 1.1,
    cooldown: 4.3,
    mpCost: 19,
  },
  {
    templateId: 'thunder_ult_tianjie',
    name: '九霄天雷劫',
    school: 'thunder',
    slot: 'ultimate',
    desc: '【需 8 层充能】引动九霄乌云，持续降下狂暴紫霄神雷！',
    baseDamage: 2.1,
    cooldown: 16,
    mpCost: 45,
  },

  // ===== 刀修（阶段 2 新增：吸血狂战 · 残血爆发） =====
  {
    templateId: 'blade_atk_xueren',
    name: '血刃斩',
    school: 'blade',
    slot: 'attack',
    desc: '挥出宽幅血色刀芒，自带 6% 吸血并叠「流血」，自身血量越低伤害越高！',
    baseDamage: 1.28,
    cooldown: 0.44,
    mpCost: 0,
  },
  {
    templateId: 'blade_sp_kuangzhan',
    name: '狂血旋风斩',
    school: 'blade',
    slot: 'special',
    desc: '360° 爆发血色刀环重创周围所有妖兽，每命中一名敌人回复 5% 最大体力！',
    baseDamage: 2.25,
    cooldown: 3.9,
    mpCost: 22,
  },
  {
    templateId: 'blade_mo_xuetu',
    name: '血影突袭',
    school: 'blade',
    slot: 'motion',
    desc: '血煞缠身猛烈突进并无敌，冲撞沿途敌人造成高额刀伤并吸血。',
    baseDamage: 1.35,
    cooldown: 4.4,
    mpCost: 18,
  },
  {
    templateId: 'blade_ult_badao',
    name: '霸刀斩天',
    school: 'blade',
    slot: 'ultimate',
    desc: '【需 8 层充能】连续劈出毁天灭地的巨型血月刀芒，吸血 15% 碾压全场！',
    baseDamage: 2.45,
    cooldown: 16,
    mpCost: 42,
  },

  // ===== 风修（阶段 2 新增：极速龙卷 · 长无敌风筝） =====
  {
    templateId: 'wind_atk_lingfeng',
    name: '灵风刃',
    school: 'wind',
    slot: 'attack',
    desc: '极速连射青色穿透风刃，攻速飞快，命中略微提升神通充能。',
    baseDamage: 0.88,
    cooldown: 0.25,
    mpCost: 0,
  },
  {
    templateId: 'wind_sp_longjuan',
    name: '青冥龙卷',
    school: 'wind',
    slot: 'special',
    desc: '向前放出 2 道缓慢推进的青色龙卷风，持续撕裂沿途妖兽！',
    baseDamage: 1.35,
    cooldown: 4.1,
    mpCost: 24,
  },
  {
    templateId: 'wind_mo_huafeng',
    name: '化风无影',
    school: 'wind',
    slot: 'motion',
    desc: '化作清风远距位移，获得长达 1.0 秒的无敌并向四周散射风刃！',
    baseDamage: 0.9,
    cooldown: 3.8,
    mpCost: 18,
  },
  {
    templateId: 'wind_ult_bahuang',
    name: '八荒飓风',
    school: 'wind',
    slot: 'ultimate',
    desc: '【需 8 层充能】召唤八方飓风持续席卷整个战场，弹幕与风刃漫天飞舞！',
    baseDamage: 1.55,
    cooldown: 15.5,
    mpCost: 42,
  },

  // ===== 木修（阶段 2 新增：召唤群殴 · 剧毒续航） =====
  {
    templateId: 'wood_atk_huaci',
    name: '青木毒刺',
    school: 'wood',
    slot: 'attack',
    desc: '发射追踪翠绿木刺，命中叠「剧毒」持续掉血。',
    baseDamage: 0.96,
    cooldown: 0.38,
    mpCost: 0,
  },
  {
    templateId: 'wood_sp_lingou',
    name: '唤灵花妖',
    school: 'wood',
    slot: 'special',
    desc: '召唤 2 只自动追踪并持续发射毒弹的「青木花妖」助战（存在 10 秒）！',
    baseDamage: 1.05,
    cooldown: 5.0,
    mpCost: 26,
  },
  {
    templateId: 'wood_mo_mudun',
    name: '青藤遁影',
    school: 'wood',
    slot: 'motion',
    desc: '木灵瞬移并回复 8% 最大体力，在原地留下 1 只青木花妖吸引火力。',
    baseDamage: 0.85,
    cooldown: 4.8,
    mpCost: 20,
  },
  {
    templateId: 'wood_ult_wanmu',
    name: '万木复苏',
    school: 'wood',
    slot: 'ultimate',
    desc: '【需 8 层充能】瞬间召唤 4 只强力青木灵偶大军，并持续回复自身大量体力！',
    baseDamage: 1.4,
    cooldown: 17,
    mpCost: 46,
  },

  // ===== 心法（四类） =====
  {
    templateId: 'mind_hp_jing',
    name: '太玄养气经',
    school: 'sword',
    slot: 'mind_hp',
    desc: '淬炼体魄，大幅提升最大体力上限。',
    baseDamage: 95,
    cooldown: 0,
    mpCost: 0,
  },
  {
    templateId: 'mind_mp_jue',
    name: '青莲聚灵诀',
    school: 'fire',
    slot: 'mind_mp',
    desc: '拓宽丹田气海，提升最大灵力上限与回蓝速度。',
    baseDamage: 55,
    cooldown: 0,
    mpCost: 0,
  },
  {
    templateId: 'mind_atk_lu',
    name: '破军杀伐录',
    school: 'blade',
    slot: 'mind_atk',
    desc: '凝练杀意灵气，显著提升攻击力。',
    baseDamage: 16,
    cooldown: 0,
    mpCost: 0,
  },
  {
    templateId: 'mind_def_dafa',
    name: '玄武护身大法',
    school: 'wood',
    slot: 'mind_def',
    desc: '灵气护体，提升防御力并缩减技能冷却。',
    baseDamage: 10,
    cooldown: 0,
    mpCost: 0,
  },
];

const RARITY_ORDER: Rarity[] = ['white', 'green', 'blue', 'purple', 'orange', 'red'];

const RARITY_MULT: Record<Rarity, number> = {
  white: 1.0,
  green: 1.15,
  blue: 1.35,
  purple: 1.6,
  orange: 1.9,
  red: 2.3,
};

const RARITY_AFFIX_COUNT: Record<Rarity, number> = {
  white: 0,
  green: 1,
  blue: 2,
  purple: 2,
  orange: 3,
  red: 4,
};

const RARITY_PRICE_MULT: Record<Rarity, number> = {
  white: 1,
  green: 1.5,
  blue: 2.3,
  purple: 3.6,
  orange: 5.2,
  red: 7.5,
};

let uidSeq = 1;

export function rollAffix(slot: SkillSlot, realmReq: number): SkillAffix {
  const scale = Math.pow(1.42, realmReq);
  if (slot.startsWith('mind_')) {
    const pool: SkillAffix[] = [
      { label: `体力 +${Math.round(35 * scale)}`, hpBonus: Math.round(35 * scale) },
      { label: `灵力 +${Math.round(18 * scale)}`, mpBonus: Math.round(18 * scale) },
      { label: `攻击 +${Math.round(6 * scale)}`, atkBonus: Math.round(6 * scale) },
      { label: `防御 +${Math.round(4 * scale)}`, defBonus: Math.round(4 * scale) },
      { label: `全技能冷却 -${Math.min(14, 4 + realmReq)}%`, cdReducePct: Math.min(14, 4 + realmReq) },
      { label: `会心 +${Math.min(18, 4 + realmReq)}`, critBonus: Math.min(18, 4 + realmReq) },
    ];
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const pool: SkillAffix[] = [
    { label: `威力 +${12 + realmReq * 3}%`, damagePct: (12 + realmReq * 3) / 100 },
    { label: `冷却 -${Math.min(22, 8 + realmReq * 2)}%`, cdReducePct: Math.min(22, 8 + realmReq * 2) },
    { label: `投射/段数 +1`, extraProj: 1 },
    { label: `穿透 +1`, pierce: 1 },
    { label: `命中回蓝 +${2 + realmReq}`, mpRestore: 2 + realmReq },
    { label: `会心 +${6 + realmReq * 2}`, critBonus: 6 + realmReq * 2 },
    { label: `吸血 +4%`, lifestealPct: 0.04 },
  ];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function createSkillItem(templateId: string, realmReq: number, rarity: Rarity): SkillItem {
  const tpl = SKILL_TEMPLATES.find((t) => t.templateId === templateId) || SKILL_TEMPLATES[0];
  const realmScale = tpl.slot.startsWith('mind_')
    ? Math.pow(1.78, realmReq)
    : 1 + realmReq * 0.24;
  const rMult = RARITY_MULT[rarity];
  const affixCount = RARITY_AFFIX_COUNT[rarity];
  const affixes: SkillAffix[] = [];
  for (let i = 0; i < affixCount; i++) {
    affixes.push(rollAffix(tpl.slot, realmReq));
  }
  const basePrice =
    (tpl.slot === 'ultimate' ? 140 : tpl.slot.startsWith('mind_') ? 95 : 80) *
    Math.pow(1.55, realmReq);
  return {
    uid: `sk_${Date.now().toString(36)}_${uidSeq++}`,
    templateId: tpl.templateId,
    name: tpl.name,
    school: tpl.school,
    slot: tpl.slot,
    rarity,
    realmReq,
    desc: tpl.desc,
    baseDamage: Number((tpl.baseDamage * realmScale * rMult).toFixed(2)),
    cooldown: tpl.cooldown,
    mpCost: Math.round(tpl.mpCost * (1 + realmReq * 0.2)),
    affixes,
    price: Math.round(basePrice * RARITY_PRICE_MULT[rarity]),
    refineCount: 0,
  };
}

// 功法参悟洗炼：重随词条，有概率升品！
export function refineSkillItem(sk: SkillItem, comprehension: number): { upgraded: boolean } {
  const curIdx = RARITY_ORDER.indexOf(sk.rarity);
  const upgradeChance = Math.min(0.45, 0.14 + comprehension * 0.0025);
  let upgraded = false;
  if (curIdx >= 0 && curIdx < RARITY_ORDER.length - 1 && Math.random() < upgradeChance) {
    const nextRarity = RARITY_ORDER[curIdx + 1];
    const ratio = RARITY_MULT[nextRarity] / RARITY_MULT[sk.rarity];
    sk.rarity = nextRarity;
    sk.baseDamage = Number((sk.baseDamage * ratio).toFixed(2));
    upgraded = true;
  }
  const count = Math.max(1, RARITY_AFFIX_COUNT[sk.rarity]);
  sk.affixes = [];
  for (let i = 0; i < count; i++) {
    sk.affixes.push(rollAffix(sk.slot, sk.realmReq));
  }
  sk.refineCount = (sk.refineCount || 0) + 1;
  return { upgraded };
}

export function rollRandomSkill(realmReq: number, luck = 20, preferredSchool?: ElementSchool): SkillItem {
  const rarityWeights: [Rarity, number][] = [
    ['white', 16],
    ['green', 28],
    ['blue', 26 + luck * 0.15],
    ['purple', 18 + luck * 0.2],
    ['orange', 8 + luck * 0.16],
    ['red', 4 + luck * 0.12],
  ];
  const total = rarityWeights.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  let rarity: Rarity = 'green';
  for (const [rar, w] of rarityWeights) {
    r -= w;
    if (r <= 0) {
      rarity = rar;
      break;
    }
  }
  const candidates = preferredSchool
    ? SKILL_TEMPLATES.filter((t) => t.school === preferredSchool || t.slot.startsWith('mind_'))
    : SKILL_TEMPLATES;
  const tpl = candidates[Math.floor(Math.random() * candidates.length)];
  return createSkillItem(tpl.templateId, realmReq, rarity);
}

export function createStarterLoadout(school: ElementSchool): Partial<Record<SkillSlot, SkillItem>> {
  const map: Record<ElementSchool, [string, string, string, string]> = {
    sword: ['sword_atk_qingfeng', 'sword_sp_jueying', 'sword_mo_jianying', 'sword_ult_wanjian'],
    fire: ['fire_atk_huowan', 'fire_sp_yanbao', 'fire_mo_huohu', 'fire_ult_honglian'],
    thunder: ['thunder_atk_leiguang', 'thunder_sp_luolei', 'thunder_mo_leidun', 'thunder_ult_tianjie'],
    blade: ['blade_atk_xueren', 'blade_sp_kuangzhan', 'blade_mo_xuetu', 'blade_ult_badao'],
    wind: ['wind_atk_lingfeng', 'wind_sp_longjuan', 'wind_mo_huafeng', 'wind_ult_bahuang'],
    wood: ['wood_atk_huaci', 'wood_sp_lingou', 'wood_mo_mudun', 'wood_ult_wanmu'],
  };
  const [a, s, m, u] = map[school] || map.sword;
  return {
    attack: createSkillItem(a, 0, 'green'),
    special: createSkillItem(s, 0, 'blue'),
    motion: createSkillItem(m, 0, 'green'),
    ultimate: createSkillItem(u, 0, 'blue'),
    mind_hp: createSkillItem('mind_hp_jing', 0, 'green'),
  };
}
