import {
  ArtifactGrade,
  ArtifactTemplate,
  GachaRecord,
  GachaState,
  OwnedArtifact,
  SaveData,
} from '../types/game';
import { addMaterial } from '../core/GameState';

export const PULL_COST_JADE = 160;

export const GACHA_ARTIFACTS: ArtifactTemplate[] = [
  // ===== 4 件 SSR 先天至宝 =====
  {
    id: 'ssr_xuanyuan',
    name: '轩辕仙剑',
    grade: 'SSR',
    rarity: 'red',
    desc: '人皇至宝！周期齐射 5 柄穿透金剑斩裂敌群，并常驻提升主角攻击力与会心！',
    effectType: 'xuanyuan_sword',
    baseCooldown: 2.3,
    baseAtkPct: 0.14,
    baseHpPct: 0.08,
    constellations: [
      '一命·剑魄：轩辕金剑齐射数量 +2（增至 7 柄）',
      '二命·人皇威：触发冷却大幅缩减 25%',
      '三命·剑意通天：金剑伤害倍率 +45%',
      '四命·御剑回灵：每次触发回复 12% 最大灵力',
      '五命·无双锋芒：全攻击力额外 +18%，会心 +10%',
      '六命·轩辕觉醒：金剑附带自动追踪与必暴金光，伤害翻倍！',
    ],
  },
  {
    id: 'ssr_donghuang',
    name: '东皇圣钟',
    grade: 'SSR',
    rarity: 'red',
    desc: '混沌至宝！周期敲响全屏镇魂金波减速敌人并生成厚重护盾，站撸神装！',
    effectType: 'donghuang_bell',
    baseCooldown: 5.2,
    baseAtkPct: 0.08,
    baseHpPct: 0.18,
    constellations: [
      '一命·混沌音：护盾生成量提升 40%',
      '二命·镇魂：钟波冷却缩减 25%，减速时间延长至 4 秒',
      '三命·金钟震荡：钟波范围伤害倍率 +50%',
      '四命·玄黄护体：触发时额外获得 0.8 秒无敌金身',
      '五命·圣钟不灭：最大体力 +22%，防御 +20%',
      '六命·东皇觉醒：钟波响彻全屏，同时清除周围敌方弹幕并造成双倍震伤！',
    ],
  },
  {
    id: 'ssr_lianyao',
    name: '太古炼妖壶',
    grade: 'SSR',
    rarity: 'red',
    desc: '炼化万物！周期喷吐追踪业火妖弹引爆灼烧，并随战斗不断叠加杀意增伤！',
    effectType: 'lianyao_pot',
    baseCooldown: 1.9,
    baseAtkPct: 0.13,
    baseHpPct: 0.1,
    constellations: [
      '一命·双焰：每次喷吐妖火弹数量 +1',
      '二命·炼魂：触发冷却缩减 25%',
      '三命·焚世：妖火爆炸范围与伤害 +45%',
      '四命·噬灵：每次触发回复 8% 最大灵力并缩减主角绝技冷却',
      '五命·妖祖真身：攻击力 +16%，体力 +14%',
      '六命·太古觉醒：喷吐 4 枚追踪爆裂业火球，命中附带 12% 吸血！',
    ],
  },
  {
    id: 'ssr_shennong',
    name: '神农长生鼎',
    grade: 'SSR',
    rarity: 'red',
    desc: '生生不息！周期回复巨额体力与灵力，并爆发翠绿生命震荡波重创周围妖兽！',
    effectType: 'shennong_cauldron',
    baseCooldown: 4.8,
    baseAtkPct: 0.09,
    baseHpPct: 0.18,
    constellations: [
      '一命·甘露：回血与回蓝比例提升至 15%',
      '二命·百草：触发冷却缩减 25%',
      '三命·生机爆裂：生命冲击波伤害倍率 +50%',
      '四命·长生盾：每次回血额外凝结 12% 体力护盾',
      '五命·神农庇佑：最大体力 +24%，全技能冷却 -10%',
      '六命·造化觉醒：额外召唤 1 只长生灵偶助战，生命波伤害翻倍！',
    ],
  },

  // ===== 4 件 SR 上古奇宝 =====
  {
    id: 'sr_haotian',
    name: '昊天宝眼',
    grade: 'SR',
    rarity: 'purple',
    desc: '周期锁定最强妖兽降下高暴击紫霄天罚雷柱，并常驻提升会心率！',
    effectType: 'haotian_eye',
    baseCooldown: 3.3,
    baseAtkPct: 0.09,
    baseHpPct: 0.05,
    constellations: [
      '一命·天威：天罚暴击率 +30%',
      '二命·洞察：冷却缩减 22%',
      '三命·神罚：天雷伤害倍率 +40%',
      '四命·聚灵：触发时回复 8% 灵力',
      '五命·破妄：攻击 +12%，会心 +10%',
      '六命·昊天觉醒：每次连劈 2 道紫霄天雷！',
    ],
  },
  {
    id: 'sr_huntian',
    name: '混天红绫',
    grade: 'SR',
    rarity: 'purple',
    desc: '周期在身周席卷赤焰红绫冲击环，近身灼烧清怪极爽！',
    effectType: 'huntian_silk',
    baseCooldown: 3.0,
    baseAtkPct: 0.08,
    baseHpPct: 0.07,
    constellations: [
      '一命·烈焰：冲击环范围 +30%',
      '二命·翻江：冷却缩减 22%',
      '三命·焚海：伤害倍率 +40%',
      '四命·护主：触发时获得 10% 护盾',
      '五命·赤霞：攻击 +12%，移速提升',
      '六命·红绫觉醒：双层烈焰爆裂环，附带 8% 吸血！',
    ],
  },
  {
    id: 'sr_fantian',
    name: '翻天巨印',
    grade: 'SR',
    rarity: 'purple',
    desc: '周期向敌群砸下太古巨印陨石，造成大范围破甲与减速！',
    effectType: 'fantian_seal',
    baseCooldown: 3.8,
    baseAtkPct: 0.09,
    baseHpPct: 0.06,
    constellations: [
      '一命·重压：陨石必附带 2 层破甲',
      '二命·崩山：冷却缩减 22%',
      '三命·镇岳：伤害倍率 +42%',
      '四命·岩甲：触发时生成 12% 护盾',
      '五命·厚土：攻击 +12%，体力 +12%',
      '六命·翻天觉醒：每次连砸 2 枚巨印陨石！',
    ],
  },
  {
    id: 'sr_dinghai',
    name: '定海神珠',
    grade: 'SR',
    rarity: 'purple',
    desc: '周期释放玄冰水幕护体，回复体力、生成护盾并冰冻减速周围妖兽！',
    effectType: 'dinghai_pearl',
    baseCooldown: 4.6,
    baseAtkPct: 0.06,
    baseHpPct: 0.11,
    constellations: [
      '一命·碧波：回血与护盾量 +35%',
      '二命·寒潮：冷却缩减 22%',
      '三命·玄冰：水幕冰爆伤害 +40%',
      '四命·清心：触发时回复 10% 灵力',
      '五命·沧海：最大体力 +16%，防御 +12%',
      '六命·定海觉醒：齐射 6 枚追踪玄冰锥并附带 0.6 秒无敌！',
    ],
  },

  // ===== 4 件 R 实用灵器 =====
  {
    id: 'r_qingfeng',
    name: '青锋剑匣',
    grade: 'R',
    rarity: 'blue',
    desc: '周期飞出 2 道灵剑自动追击敌人，前期过渡极佳。',
    effectType: 'qingfeng_box',
    baseCooldown: 2.8,
    baseAtkPct: 0.05,
    baseHpPct: 0.03,
    constellations: [
      '一命：飞剑数量 +1',
      '二命：冷却 -20%',
      '三命：剑伤 +30%',
      '四命：触发回蓝 6%',
      '五命：攻击 +8%',
      '六命·剑匣全开：一次齐射 4 柄追踪青锋剑！',
    ],
  },
  {
    id: 'r_juling',
    name: '聚灵葫芦',
    grade: 'R',
    rarity: 'blue',
    desc: '周期喷出灵气波回复 10% 灵力并震伤近身妖兽。',
    effectType: 'juling_gourd',
    baseCooldown: 4.2,
    baseAtkPct: 0.04,
    baseHpPct: 0.05,
    constellations: [
      '一命：回蓝提升至 15%',
      '二命：冷却 -20%',
      '三命：灵波伤害 +35%',
      '四命：同时回复 6% 体力',
      '五命：灵力上限 +12%',
      '六命·仙葫圆满：回复 22% 灵力并释放追踪灵弹！',
    ],
  },
  {
    id: 'r_xuantie',
    name: '玄铁护心镜',
    grade: 'R',
    rarity: 'blue',
    desc: '周期激发护心金盾吸收伤害，稳健保命。',
    effectType: 'xuantie_mirror',
    baseCooldown: 5.0,
    baseAtkPct: 0.03,
    baseHpPct: 0.08,
    constellations: [
      '一命：护盾值 +30%',
      '二命：冷却 -20%',
      '三命：反震伤害 +35%',
      '四命：触发回复 5% 体力',
      '五命：体力上限 +12%',
      '六命·玄铁金身：生成 25% 厚盾并震退周围妖兽！',
    ],
  },
  {
    id: 'r_yinlei',
    name: '引雷桃木符',
    grade: 'R',
    rarity: 'blue',
    desc: '周期引落一道桃木雷击轰击最近妖兽。',
    effectType: 'yinlei_talisman',
    baseCooldown: 3.4,
    baseAtkPct: 0.06,
    baseHpPct: 0.02,
    constellations: [
      '一命：雷击暴击率 +20%',
      '二命：冷却 -20%',
      '三命：雷伤 +35%',
      '四命：暴击回蓝 6%',
      '五命：攻击 +8%',
      '六命·五雷正法：额外劈落 2 道闪电！',
    ],
  },
];

export function getArtifactTemplate(id: string): ArtifactTemplate | undefined {
  return GACHA_ARTIFACTS.find((a) => a.id === id);
}

export function getArtifactMaxLevel(ascension: number): number {
  return (ascension + 1) * 20; // 20, 40, 60, 80
}

export function getUpgradeCost(art: OwnedArtifact): { sand: number; gold: number } {
  return {
    sand: 2 + Math.floor(art.level / 4),
    gold: 40 + art.level * 25,
  };
}

export function getAscendCost(art: OwnedArtifact): { spirit: number; crystal: number; gold: number } {
  const step = art.ascension + 1; // 1..3
  return {
    spirit: step * 3,
    crystal: step * 2,
    gold: step * 320,
  };
}

export function createDefaultGachaState(): GachaState {
  return {
    pitySSR: 0,
    pitySR: 0,
    guaranteedUp: false,
    upTargetId: 'ssr_xuanyuan',
    totalPulls: 0,
    history: [],
  };
}

export interface PullOutcome {
  template: ArtifactTemplate;
  isNew: boolean;
  isOverflow: boolean;
  refundJade: number;
  bonusSand: number;
  bonusCrystal: number;
}

// 米哈游核心单抽算法：0.6% SSR（74起每抽+6%软保底，90必出SSR，50/50大小保底）；5.1% SR（10必出SR+）
export function executeSinglePull(save: SaveData): PullOutcome {
  if (!save.gacha) save.gacha = createDefaultGachaState();
  if (!save.ownedArtifacts) save.ownedArtifacts = [];
  if (!save.artifactLoadout) save.artifactLoadout = [null, null, null];

  const g = save.gacha;
  g.pitySSR += 1;
  g.pitySR += 1;
  g.totalPulls += 1;

  // 计算当前 SSR 概率
  let ssrRate = 0.006;
  if (g.pitySSR >= 90) {
    ssrRate = 1.0;
  } else if (g.pitySSR >= 74) {
    ssrRate = 0.006 + (g.pitySSR - 73) * 0.06;
  }

  // 计算当前 SR 概率
  let srRate = g.pitySR >= 10 ? 1.0 : 0.051;

  const roll = Math.random();
  let grade: ArtifactGrade = 'R';
  if (roll < ssrRate) {
    grade = 'SSR';
    g.pitySSR = 0;
    g.pitySR = 0;
  } else if (roll < ssrRate + srRate) {
    grade = 'SR';
    g.pitySR = 0;
  }

  let picked: ArtifactTemplate;
  let isUp = false;
  if (grade === 'SSR') {
    const ssrPool = GACHA_ARTIFACTS.filter((a) => a.grade === 'SSR');
    const upTpl = ssrPool.find((a) => a.id === g.upTargetId) || ssrPool[0];
    if (g.guaranteedUp || Math.random() < 0.5) {
      picked = upTpl;
      g.guaranteedUp = false;
      isUp = true;
    } else {
      const others = ssrPool.filter((a) => a.id !== upTpl.id);
      picked = others[Math.floor(Math.random() * others.length)] || upTpl;
      g.guaranteedUp = true;
    }
  } else if (grade === 'SR') {
    const srPool = GACHA_ARTIFACTS.filter((a) => a.grade === 'SR');
    picked = srPool[Math.floor(Math.random() * srPool.length)];
  } else {
    const rPool = GACHA_ARTIFACTS.filter((a) => a.grade === 'R');
    picked = rPool[Math.floor(Math.random() * rPool.length)];
  }

  // 附赠养成材料
  let bonusSand = grade === 'R' ? 5 : grade === 'SR' ? 8 : 15;
  let bonusCrystal = grade === 'SSR' ? 10 : grade === 'SR' ? 2 : 0;
  let refundJade = 0;
  let isNew = false;
  let isOverflow = false;

  const existing = save.ownedArtifacts.find((o) => o.id === picked.id);
  if (!existing) {
    isNew = true;
    save.ownedArtifacts.push({
      id: picked.id,
      level: 1,
      ascension: 0,
      constellation: 0,
      shards: 0,
    });
    // 若出战槽有空位则自动装备上第一件
    if (!save.artifactLoadout[0]) {
      save.artifactLoadout[0] = picked.id;
      save.activeArtifactSlot = 0;
    }
  } else if (existing.constellation + existing.shards < 6) {
    existing.shards += 1;
  } else {
    // 满命溢出转化：返还仙缘玉 + 星辉玄晶
    isOverflow = true;
    refundJade = grade === 'SSR' ? 800 : grade === 'SR' ? 160 : 30;
    bonusCrystal += grade === 'SSR' ? 12 : grade === 'SR' ? 4 : 1;
    save.immortalJade = (save.immortalJade || 0) + refundJade;
  }

  if (bonusSand > 0) addMaterial(save, 'mat_artifact_sand', bonusSand);
  if (bonusCrystal > 0) addMaterial(save, 'mat_star_crystal', bonusCrystal);

  const rec: GachaRecord = {
    time: Date.now(),
    artifactId: picked.id,
    name: picked.name,
    grade: picked.grade,
    isUp,
  };
  g.history.unshift(rec);
  if (g.history.length > 50) g.history.length = 50;

  return {
    template: picked,
    isNew,
    isOverflow,
    refundJade,
    bonusSand,
    bonusCrystal,
  };
}
