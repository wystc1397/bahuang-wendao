import { DestinyTrait, InnateTrait } from '../types/game';

export const INNATE_TRAITS: InnateTrait[] = [
  // 红色传说
  {
    id: 'trait_wusheng',
    name: '武圣转世',
    rarity: 'red',
    desc: '攻击 +16%，防御 +12%，技能冷却 -12%。',
    effects: { atkPct: 0.16, defPct: 0.12, cdReducePct: 12 },
  },
  {
    id: 'trait_guigu',
    name: '鬼谷外门',
    rarity: 'red',
    desc: '全六大流派资质 +15，攻击 +12%，悟性 +20。',
    effects: {
      swordApt: 15,
      fireApt: 15,
      thunderApt: 15,
      bladeApt: 15,
      windApt: 15,
      woodApt: 15,
      atkPct: 0.12,
      comprehension: 20,
    },
  },
  {
    id: 'trait_shengti',
    name: '人族圣体',
    rarity: 'red',
    desc: '体力上限 +22%，幸运 +25，攻击 +10%。',
    effects: { hpPct: 0.22, luck: 25, atkPct: 0.1 },
  },
  // 紫色史诗
  {
    id: 'trait_jianchi',
    name: '剑痴',
    rarity: 'purple',
    desc: '剑法资质 +26，会心 +8，攻击 +8%。',
    effects: { swordApt: 26, crit: 8, atkPct: 0.08 },
  },
  {
    id: 'trait_yanhuo',
    name: '赤炎灵脉',
    rarity: 'purple',
    desc: '火法资质 +26，灵力上限 +18%，攻击 +8%。',
    effects: { fireApt: 26, mpPct: 0.18, atkPct: 0.08 },
  },
  {
    id: 'trait_jifeng',
    name: '疾风迅雷',
    rarity: 'purple',
    desc: '雷法/风法资质 +22，移速 +14%，技能冷却 -10%。',
    effects: { thunderApt: 22, windApt: 22, speedPct: 0.14, cdReducePct: 10 },
  },
  {
    id: 'trait_badao',
    name: '霸刀血脉',
    rarity: 'purple',
    desc: '刀法资质 +26，体力上限 +16%，攻击 +10%。',
    effects: { bladeApt: 26, hpPct: 0.16, atkPct: 0.1 },
  },
  {
    id: 'trait_qingmu',
    name: '青木圣灵',
    rarity: 'purple',
    desc: '木法资质 +26，灵力上限 +16%，幸运 +15。',
    effects: { woodApt: 26, mpPct: 0.16, luck: 15 },
  },
  {
    id: 'trait_tiandu',
    name: '天妒英才',
    rarity: 'purple',
    desc: '修为获取 +30%，悟性 +25，但体力上限 -12%。',
    effects: { expPct: 0.3, comprehension: 25, hpPct: -0.12 },
  },
  // 蓝色稀有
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
    desc: '会心 +12，刀/剑资质 +12，攻击 +6%。',
    effects: { crit: 12, bladeApt: 12, swordApt: 12, atkPct: 0.06 },
  },
  // 绿色/白色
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
  {
    id: 'trait_shusheng',
    name: '落魄书生',
    rarity: 'white',
    desc: '悟性 +12，灵力上限 +8%。',
    effects: { comprehension: 12, mpPct: 0.08 },
  },
];

export const DESTINY_TRAITS: DestinyTrait[] = [
  {
    id: 'destiny_xiaoli',
    name: '小李飞剑',
    tag: '自动灵剑',
    desc: '身边常驻一柄通灵飞剑，每 1.1 秒自动飞刺最近妖兽，造成 85% 攻击力剑系伤害。',
  },
  {
    id: 'destiny_water_burst',
    name: '水力四射',
    tag: '高频爆发',
    desc: '任意攻击命中时有 22% 概率在目标脚下召唤水墨水柱，造成 95% 攻击力范围伤害。',
  },
  {
    id: 'destiny_blood_demon',
    name: '血魔大法',
    tag: '吸血续航',
    desc: '造成伤害时将 9% 伤害转化为自身体力回复，站桩与持久战利器。',
  },
  {
    id: 'destiny_wufa',
    name: '武法入门',
    tag: '攻速质变',
    desc: '武技/灵技冷却时间大幅缩减 28%，倾泻弹幕如暴雨。',
  },
  {
    id: 'destiny_double_cast',
    name: '双灵共生',
    tag: '双重施法',
    desc: '释放绝技或神通时有 30% 概率不消耗灵力立即追加释放一次！',
  },
  {
    id: 'destiny_mana_rain',
    name: '灵能之雨',
    tag: '无限续航',
    desc: '战斗中灵力低于 18% 时自动瞬间回复 65% 最大灵力（每场战斗触发 1 次）。',
  },
  {
    id: 'destiny_thunder_step',
    name: '风雷擎天',
    tag: '身法反击',
    desc: '施展身法时在起点与终点各劈下天雷，对周围敌人造成 160% 攻击力雷系范围伤害。',
  },
  {
    id: 'destiny_swift_step',
    name: '脚底抹油',
    tag: '极致机动',
    desc: '移动速度 +20%，身法冷却 -20%，且无敌时间延长 0.25 秒。',
  },
  {
    id: 'destiny_berserk',
    name: '肉搏之交',
    tag: '残血反杀',
    desc: '体力低于 45% 时自动激发护体灵气，攻击力提升 30%，受伤降低 20%。',
  },
  {
    id: 'destiny_mastery',
    name: '兵刃专精',
    tag: '无条件神通',
    desc: '释放神通不再需要叠满流派印记层数，冷却完毕即可直接毁天灭地！',
  },
  {
    id: 'destiny_sword_spirit',
    name: '剑灵入门',
    tag: '护身剑意',
    desc: '每 2.4 秒向四周发射 4 道穿透剑气，清杂兵如割草。',
  },
  {
    id: 'destiny_enlightenment',
    name: '灵光一现',
    tag: '气运发育',
    desc: '修为与灵石获取永久 +35%，会心 +10。',
  },
];

export function rollInnateTraits(): InnateTrait[] {
  const weights: Record<string, number> = {
    red: 8,
    purple: 18,
    blue: 30,
    green: 26,
    white: 18,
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
  const pool = DESTINY_TRAITS.filter((d) => !ownedIds.includes(d.id));
  const shuffled = pool.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 3);
}
