import { DestinyTrait, InnateTrait } from '../types/game';

export const INNATE_TRAITS: InnateTrait[] = [
  {
    id: 'trait_wusheng',
    name: '武圣转世',
    rarity: 'red',
    desc: '攻击 +16%，防御 +12%，技能冷却 -12%，六武资质 +15。',
    effects: {
      atkPct: 0.16,
      defPct: 0.12,
      cdReducePct: 12,
      swordApt: 15,
      bladeApt: 15,
      spearApt: 15,
      fistApt: 15,
      palmApt: 15,
      fingerApt: 15,
    },
  },
  {
    id: 'trait_guigu',
    name: '鬼谷外门',
    rarity: 'red',
    desc: '全十二大道资质 +16，攻击 +12%，悟性 +22。',
    effects: {
      swordApt: 16,
      bladeApt: 16,
      spearApt: 16,
      fistApt: 16,
      palmApt: 16,
      fingerApt: 16,
      fireApt: 16,
      waterApt: 16,
      thunderApt: 16,
      windApt: 16,
      woodApt: 16,
      earthApt: 16,
      atkPct: 0.12,
      comprehension: 22,
    },
  },
  {
    id: 'trait_shengti',
    name: '人族圣体',
    rarity: 'red',
    desc: '体力上限 +22%，幸运 +25，攻击 +10%。',
    effects: { hpPct: 0.22, luck: 25, atkPct: 0.1 },
  },
  {
    id: 'trait_wuxing',
    name: '五行灵体',
    rarity: 'red',
    desc: '六灵资质 +18，灵力上限 +22%，技能冷却 -10%。',
    effects: {
      fireApt: 18,
      waterApt: 18,
      thunderApt: 18,
      windApt: 18,
      woodApt: 18,
      earthApt: 18,
      mpPct: 0.22,
      cdReducePct: 10,
    },
  },
  {
    id: 'trait_jianchi',
    name: '剑痴',
    rarity: 'purple',
    desc: '剑/枪资质 +24，会心 +8，攻击 +8%。',
    effects: { swordApt: 24, spearApt: 24, crit: 8, atkPct: 0.08 },
  },
  {
    id: 'trait_yanhuo',
    name: '冰火双脉',
    rarity: 'purple',
    desc: '火/水资质 +24，灵力上限 +18%，攻击 +8%。',
    effects: { fireApt: 24, waterApt: 24, mpPct: 0.18, atkPct: 0.08 },
  },
  {
    id: 'trait_jifeng',
    name: '疾风迅雷',
    rarity: 'purple',
    desc: '雷/风资质 +22，移速 +14%，技能冷却 -10%。',
    effects: { thunderApt: 22, windApt: 22, speedPct: 0.14, cdReducePct: 10 },
  },
  {
    id: 'trait_badao',
    name: '霸体拳刀',
    rarity: 'purple',
    desc: '刀/拳/掌资质 +22，体力上限 +16%，攻击 +10%。',
    effects: { bladeApt: 22, fistApt: 22, palmApt: 22, hpPct: 0.16, atkPct: 0.1 },
  },
  {
    id: 'trait_qingmu',
    name: '厚土青木',
    rarity: 'purple',
    desc: '木/土/指资质 +22，灵力上限 +16%，幸运 +15。',
    effects: { woodApt: 22, earthApt: 22, fingerApt: 22, mpPct: 0.16, luck: 15 },
  },
  {
    id: 'trait_tiandu',
    name: '天妒英才',
    rarity: 'purple',
    desc: '修为获取 +30%，悟性 +25，但体力上限 -12%。',
    effects: { expPct: 0.3, comprehension: 25, hpPct: -0.12 },
  },
  {
    id: 'trait_fujia',
    name: '商贾世家',
    rarity: 'blue',
    desc: '开局额外携带 350 灵石，幸运 +15。',
    effects: { startGold: 350, luck: 15 },
  },
  {
    id: 'trait_qingfeng',
    name: '身轻如燕',
    rarity: 'blue',
    desc: '移速 +12%，风法资质 +16，灵力上限 +10%。',
    effects: { speedPct: 0.12, windApt: 16, mpPct: 0.1 },
  },
  {
    id: 'trait_lingshi',
    name: '灵气亲和',
    rarity: 'blue',
    desc: '灵力上限 +22%，修为获取 +15%。',
    effects: { mpPct: 0.22, expPct: 0.15 },
  },
  {
    id: 'trait_xiongxin',
    name: '刀剑无眼',
    rarity: 'blue',
    desc: '会心 +12，刀/剑/指资质 +12，攻击 +6%。',
    effects: { crit: 12, bladeApt: 12, swordApt: 12, fingerApt: 12, atkPct: 0.06 },
  },
  {
    id: 'trait_tiangang',
    name: '体魄强健',
    rarity: 'green',
    desc: '体力上限 +14%，防御 +8%。',
    effects: { hpPct: 0.14, defPct: 0.08 },
  },
  {
    id: 'trait_congming',
    name: '过目不忘',
    rarity: 'green',
    desc: '悟性 +18，修为获取 +10%。',
    effects: { comprehension: 18, expPct: 0.1 },
  },
  {
    id: 'trait_xingyun',
    name: '福缘深厚',
    rarity: 'green',
    desc: '幸运 +20，开局携带 150 灵石。',
    effects: { luck: 20, startGold: 150 },
  },
  {
    id: 'trait_shanmin',
    name: '山野散修',
    rarity: 'white',
    desc: '移速 +6%，体力上限 +8%。',
    effects: { speedPct: 0.06, hpPct: 0.08 },
  },
];

// 24 个逆天改命（含多阶进化路线 & 黑科技流派）
export const DESTINY_TRAITS: DestinyTrait[] = [
  // 基础 12 个
  { id: 'destiny_xiaoli', name: '小李飞剑', tag: '自动灵剑', desc: '身边常驻通灵飞剑，每 1.1 秒自动飞刺最近妖兽，造成 85% 攻击力剑伤。' },
  { id: 'destiny_water_burst', name: '水力四射', tag: '高频爆发', desc: '任意攻击命中时有 22% 概率在目标脚下召唤水墨水柱，造成 95% 攻击力范围伤害。' },
  { id: 'destiny_blood_demon', name: '血魔大法', tag: '吸血续航', desc: '造成伤害时将 9% 伤害转化为自身体力回复，站桩利器。' },
  { id: 'destiny_wufa', name: '武法入门', tag: '攻速质变', desc: '武技/灵技冷却时间缩减 28%，倾泻弹幕如暴雨。' },
  { id: 'destiny_double_cast', name: '双灵共生', tag: '双重施法', desc: '释放绝技或神通时有 30% 概率不耗蓝追加释放一次！' },
  { id: 'destiny_mana_rain', name: '灵能之雨', tag: '无限续航', desc: '战斗中灵力低于 18% 时自动瞬间回复 65% 最大灵力（每场 1 次）。' },
  { id: 'destiny_thunder_step', name: '风雷擎天', tag: '身法反击', desc: '施展身法时在起点与终点各劈下天雷，造成 160% 攻击力范围雷伤。' },
  { id: 'destiny_swift_step', name: '脚底抹油', tag: '极致机动', desc: '移动速度 +20%，身法冷却 -20%，无敌时间延长 0.25 秒。' },
  { id: 'destiny_berserk', name: '肉搏之交', tag: '残血反杀', desc: '体力低于 45% 时攻击力提升 30%，受伤降低 20%。' },
  { id: 'destiny_mastery', name: '兵刃专精', tag: '无条件神通', desc: '释放神通不再需要叠满充能，冷却完毕即可直接释放！' },
  { id: 'destiny_sword_spirit', name: '剑灵入门', tag: '护身剑意', desc: '每 2.4 秒向四周发射 4 道穿透剑气，清杂兵如割草。' },
  { id: 'destiny_enlightenment', name: '灵光一现', tag: '气运发育', desc: '修为与灵石获取永久 +35%，会心 +10%。' },

  // 新增 12 个（多阶进化 + 黑科技流派）
  { id: 'destiny_triple_cast', name: '三灵共生', tag: '进阶·三连发', reqDestinyId: 'destiny_double_cast', desc: '【双灵进阶】释放绝技或神通触发连发概率飙升至 55%，且可再追发一轮！' },
  { id: 'destiny_quad_cast', name: '四灵共生', tag: '终极·四连发', reqDestinyId: 'destiny_triple_cast', desc: '【三灵终极】释放绝技或神通高达 75% 概率连环倾泻，弹幕毁天灭地！' },
  { id: 'destiny_wufa_adv', name: '武法进阶', tag: '进阶·极速', reqDestinyId: 'destiny_wufa', desc: '【武法进阶】武技/灵技冷却再缩减 22%，化身人形加特林！' },
  { id: 'destiny_sword_spirit_adv', name: '剑灵进阶', tag: '进阶·万剑环', reqDestinyId: 'destiny_sword_spirit', desc: '【剑灵进阶】护身剑意升级为每 1.6 秒 8 道追踪高伤飞剑！' },
  { id: 'destiny_blood_mana', name: '血灵入门', tag: '以血代蓝', desc: '灵力不足时自动消耗少量体力替代灵力释放绝技、身法与神通，彻底告别空蓝！' },
  { id: 'destiny_ghost_summon', name: '鬼修入门', tag: '亡灵大军', desc: '每斩杀 1 名妖兽，立即将其魂魄化作「幽魂灵体」为你自动索敌作战 12 秒！' },
  { id: 'destiny_killing_intent', name: '杀心骤起', tag: '必暴狂潮', desc: '每累计触发 8 次暴击，进入 5 秒「杀心狂潮」，期间所有攻击 100% 必暴且伤害 +25%！' },
  { id: 'destiny_star_array', name: '星耀尘寰', tag: '星阵灼烧', desc: '释放神通时在脚下展开旋转星阵，每秒对全场敌人造成 75% 攻击力星火伤害并减速！' },
  { id: 'destiny_shield_spirit', name: '盾灵入门', tag: '绝境铁盾', desc: '战斗中体力首次跌破 28% 时，瞬间获得 60% 最大体力的厚重护盾（每场 1 次）！' },
  { id: 'destiny_pierce_heaven', name: '穿云破甲', tag: '穿透质变', desc: '所有投射弹幕额外穿透 +2，且攻击力永久 +15%。' },
  { id: 'destiny_thunder_god', name: '雷神降世', tag: '暴击落雷', desc: '每次暴击有 20% 概率在敌人头顶劈下一道 135% 攻击力的紫霄天雷！' },
  { id: 'destiny_immortal_body', name: '长生仙体', tag: '不灭金身', desc: '最大体力 +30%，防御 +25%，每秒自然回复 1.2% 最大体力。' },
];

export function rollInnateTraits(): InnateTrait[] {
  const weights: Record<string, number> = {
    red: 9,
    purple: 20,
    blue: 30,
    green: 25,
    white: 16,
  };
  const pool = [...INNATE_TRAITS];
  const picked: InnateTrait[] = [];
  while (picked.length < 3 && pool.length > 0) {
    const total = pool.reduce((s, t) => s + (weights[t.rarity] || 10), 0);
    let r = Math.random() * total;
    let idx = 0;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[pool[i].rarity] || 10;
      if (r <= 0) {
        idx = i;
        break;
      }
    }
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}

export function rollDestinies(ownedIds: string[]): DestinyTrait[] {
  const pool = DESTINY_TRAITS.filter(
    (d) => !ownedIds.includes(d.id) && (!d.reqDestinyId || ownedIds.includes(d.reqDestinyId))
  );
  const shuffled = pool.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 3);
}
