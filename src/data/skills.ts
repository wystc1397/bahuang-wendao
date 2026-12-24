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
    desc: '【需 8 层流血充能】展开御剑领域，4 秒内暴雨般向全场倾泻无数飞剑！',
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
    desc: '以自身与目标为中心爆发烈焰冲击，引爆「灼烧」造成巨额范围伤害。',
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
    desc: '【需 8 次灼烧充能】召唤巨大水墨业火红莲，持续降下毁灭火雨焚尽妖魔！',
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
    desc: '【需 8 次暴击/雷涌充能】引动九霄乌云，持续降下狂暴紫霄神雷轰杀强敌！',
    baseDamage: 2.1,
    cooldown: 16,
    mpCost: 45,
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
    school: 'thunder',
    slot: 'mind_atk',
    desc: '凝练杀意灵气，显著提升攻击力。',
    baseDamage: 16,
    cooldown: 0,
    mpCost: 0,
  },
  {
    templateId: 'mind_def_dafa',
    name: '玄武护身大法',
    school: 'sword',
    slot: 'mind_def',
    desc: '灵气护体，提升防御力并缩减技能冷却。',
    baseDamage: 10,
    cooldown: 0,
    mpCost: 0,
  },
];

const RARITY_MULT: Record<Rarity, number> = {
  white: 1.0,
  green: 1.15,
  blue: 1.35,
  purple: 1.6,
  orange: 1.9,
  red: 2.25,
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

function rollAffix(slot: SkillSlot, realmReq: number): SkillAffix {
  const scale = 1 + realmReq * 0.65;
  if (slot.startsWith('mind_')) {
    const pool: SkillAffix[] = [
      { label: `体力 +${Math.round(35 * scale)}`, hpBonus: Math.round(35 * scale) },
      { label: `灵力 +${Math.round(18 * scale)}`, mpBonus: Math.round(18 * scale) },
      { label: `攻击 +${Math.round(6 * scale)}`, atkBonus: Math.round(6 * scale) },
      { label: `防御 +${Math.round(4 * scale)}`, defBonus: Math.round(4 * scale) },
      { label: `全技能冷却 -${4 + realmReq}%`, cdReducePct: 4 + realmReq },
      { label: `会心 +${4 + realmReq}`, critBonus: 4 + realmReq },
    ];
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const pool: SkillAffix[] = [
    { label: `威力 +${10 + realmReq * 4}%`, damagePct: (10 + realmReq * 4) / 100 },
    { label: `冷却 -${8 + realmReq * 2}%`, cdReducePct: 8 + realmReq * 2 },
    { label: `投射/段数 +1`, extraProj: 1 },
    { label: `穿透 +1`, pierce: 1 },
    { label: `命中回蓝 +${2 + realmReq}`, mpRestore: 2 + realmReq },
    { label: `会心 +${6 + realmReq * 2}`, critBonus: 6 + realmReq * 2 },
  ];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function createSkillItem(
  templateId: string,
  realmReq: number,
  rarity: Rarity
): SkillItem {
  const tpl = SKILL_TEMPLATES.find((t) => t.templateId === templateId) || SKILL_TEMPLATES[0];
  const realmScale = tpl.slot.startsWith('mind_')
    ? Math.pow(1.85, realmReq)
    : 1 + realmReq * 0.25;
  const rMult = RARITY_MULT[rarity];
  const affixCount = RARITY_AFFIX_COUNT[rarity];
  const affixes: SkillAffix[] = [];
  for (let i = 0; i < affixCount; i++) {
    affixes.push(rollAffix(tpl.slot, realmReq));
  }
  const basePrice = (tpl.slot === 'ultimate' ? 140 : tpl.slot.startsWith('mind_') ? 95 : 80) * (1 + realmReq * 1.4);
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
    mpCost: Math.round(tpl.mpCost * (1 + realmReq * 0.22)),
    affixes,
    price: Math.round(basePrice * RARITY_PRICE_MULT[rarity]),
  };
}

export function rollRandomSkill(realmReq: number, luck = 20, preferredSchool?: ElementSchool): SkillItem {
  const rarityWeights: [Rarity, number][] = [
    ['white', 18],
    ['green', 30],
    ['blue', 26 + luck * 0.15],
    ['purple', 16 + luck * 0.2],
    ['orange', 7 + luck * 0.15],
    ['red', 3 + luck * 0.1],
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
  if (school === 'fire') {
    return {
      attack: createSkillItem('fire_atk_huowan', 0, 'green'),
      special: createSkillItem('fire_sp_yanbao', 0, 'blue'),
      motion: createSkillItem('fire_mo_huohu', 0, 'green'),
      ultimate: createSkillItem('fire_ult_honglian', 0, 'blue'),
      mind_hp: createSkillItem('mind_hp_jing', 0, 'green'),
    };
  }
  if (school === 'thunder') {
    return {
      attack: createSkillItem('thunder_atk_leiguang', 0, 'green'),
      special: createSkillItem('thunder_sp_luolei', 0, 'blue'),
      motion: createSkillItem('thunder_mo_leidun', 0, 'green'),
      ultimate: createSkillItem('thunder_ult_tianjie', 0, 'blue'),
      mind_hp: createSkillItem('mind_hp_jing', 0, 'green'),
    };
  }
  return {
    attack: createSkillItem('sword_atk_qingfeng', 0, 'green'),
    special: createSkillItem('sword_sp_jueying', 0, 'blue'),
    motion: createSkillItem('sword_mo_jianying', 0, 'green'),
    ultimate: createSkillItem('sword_ult_wanjian', 0, 'blue'),
    mind_hp: createSkillItem('mind_hp_jing', 0, 'green'),
  };
}
