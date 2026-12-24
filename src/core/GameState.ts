import { MONTHLY_BUFFS } from '../data/events';
import { MATERIALS, REALMS } from '../data/realms';
import { createStarterLoadout, rollRandomSkill } from '../data/skills';
import {
  ElementSchool,
  InnateTrait,
  PlayerStats,
  SaveData,
  ShopStock,
  SkillItem,
  SkillSlot,
} from '../types/game';
import { generateYongningMap } from '../world/MapGenerator';
import { SaveManager } from './SaveManager';

export function createNewSave(
  slotId: number,
  name: string,
  school: ElementSchool,
  traits: InnateTrait[]
): SaveData {
  const baseAptitude: Record<ElementSchool, number> = {
    sword: 15 + Math.floor(Math.random() * 14) + (school === 'sword' ? 18 : 0),
    fire: 15 + Math.floor(Math.random() * 14) + (school === 'fire' ? 18 : 0),
    thunder: 15 + Math.floor(Math.random() * 14) + (school === 'thunder' ? 18 : 0),
  };

  let startGold = 180;
  traits.forEach((t) => {
    if (t.effects.startGold) startGold += t.effects.startGold;
  });

  const save: SaveData = {
    version: 1,
    slotId,
    updatedAt: Date.now(),
    name: name.trim() || '青云散人',
    year: 1,
    month: 1,
    day: 1,
    realmIndex: 0,
    subStage: 0,
    exp: 0,
    gold: startGold,
    breakthroughBonusPct: 0,
    innateTraits: traits,
    destinies: [],
    baseAptitude,
    baseComprehension: 35 + Math.floor(Math.random() * 25),
    baseLuck: 35 + Math.floor(Math.random() * 25),
    hpRatio: 1,
    mpRatio: 1,
    equipped: createStarterLoadout(school),
    skillBag: [],
    materials: [
      { id: 'pill_hp_1', count: 5 },
      { id: 'pill_mp_1', count: 4 },
      { id: 'pill_exp_1', count: 1 },
    ],
    mapNodes: generateYongningMap(),
    currentNodeId: 'town_xinyue',
    shop: generateShopStock(0, 1),
    monthlyBuff: MONTHLY_BUFFS[0],
    logs: ['你踏入永宁州新月城，正式开启逆天修仙之路。'],
  };
  SaveManager.save(save);
  return save;
}

export function generateShopStock(realmIndex: number, monthKey: number): ShopStock {
  const skills: SkillItem[] = [];
  for (let i = 0; i < 6; i++) {
    const req = Math.min(3, Math.max(0, realmIndex + (Math.random() < 0.25 ? 1 : 0)));
    skills.push(rollRandomSkill(req, 35));
  }
  const materials: { id: string; count: number; price: number }[] = [
    { id: 'pill_hp_1', count: 12, price: MATERIALS.pill_hp_1.price },
    { id: 'pill_mp_1', count: 12, price: MATERIALS.pill_mp_1.price },
    { id: 'pill_exp_1', count: 5, price: MATERIALS.pill_exp_1.price },
    { id: 'mat_foundation_qi', count: 2, price: MATERIALS.mat_foundation_qi.price },
  ];
  if (realmIndex >= 1) {
    materials.push({ id: 'mat_crystal_core', count: 2, price: MATERIALS.mat_crystal_core.price });
  }
  if (realmIndex >= 2) {
    materials.push({ id: 'mat_golden_lotus', count: 2, price: MATERIALS.mat_golden_lotus.price });
  }
  if (Math.random() < 0.65) {
    materials.push({ id: 'mat_heaven_dew', count: 1, price: MATERIALS.mat_heaven_dew.price });
  }
  return { monthRefreshed: monthKey, skills, materials };
}

export function computePlayerStats(save: SaveData): PlayerStats {
  const realm = REALMS[save.realmIndex] || REALMS[0];
  const subScale = 1 + save.subStage * 0.18;
  const btScale = 1 + save.breakthroughBonusPct;

  let hp = realm.baseHp * subScale * btScale;
  let mp = realm.baseMp * subScale * btScale;
  let atk = realm.baseAtk * subScale * btScale;
  let def = realm.baseDef * subScale * btScale;
  let crit = 10;
  let moveSpeed = 205;
  let comprehension = save.baseComprehension;
  let luck = save.baseLuck;
  let cdReducePct = 0;
  let expPct = 0;

  const aptitude: Record<ElementSchool, number> = { ...save.baseAptitude };

  let hpPct = 0;
  let mpPct = 0;
  let atkPct = 0;
  let defPct = 0;
  let speedPct = 0;

  for (const t of save.innateTraits) {
    const e = t.effects;
    if (e.hpPct) hpPct += e.hpPct;
    if (e.mpPct) mpPct += e.mpPct;
    if (e.atkPct) atkPct += e.atkPct;
    if (e.defPct) defPct += e.defPct;
    if (e.crit) crit += e.crit;
    if (e.speedPct) speedPct += e.speedPct;
    if (e.comprehension) comprehension += e.comprehension;
    if (e.luck) luck += e.luck;
    if (e.swordApt) aptitude.sword += e.swordApt;
    if (e.fireApt) aptitude.fire += e.fireApt;
    if (e.thunderApt) aptitude.thunder += e.thunderApt;
    if (e.cdReducePct) cdReducePct += e.cdReducePct;
    if (e.expPct) expPct += e.expPct;
  }

  // 心法加成
  const mindSlots: SkillSlot[] = ['mind_hp', 'mind_mp', 'mind_atk', 'mind_def'];
  for (const slot of mindSlots) {
    const sk = save.equipped[slot];
    if (!sk) continue;
    if (slot === 'mind_hp') hp += sk.baseDamage;
    if (slot === 'mind_mp') mp += sk.baseDamage;
    if (slot === 'mind_atk') atk += sk.baseDamage;
    if (slot === 'mind_def') {
      def += sk.baseDamage;
      cdReducePct += 5;
    }
    for (const af of sk.affixes) {
      if (af.hpBonus) hp += af.hpBonus;
      if (af.mpBonus) mp += af.mpBonus;
      if (af.atkBonus) atk += af.atkBonus;
      if (af.defBonus) def += af.defBonus;
      if (af.cdReducePct) cdReducePct += af.cdReducePct;
      if (af.critBonus) crit += af.critBonus;
    }
  }

  // 逆天改命静态加成
  if (save.destinies.includes('destiny_swift_step')) {
    speedPct += 0.2;
  }
  if (save.destinies.includes('destiny_enlightenment')) {
    expPct += 0.35;
    crit += 10;
  }

  // 月度灵气潮汐
  if (save.monthlyBuff?.expPct) {
    expPct += save.monthlyBuff.expPct;
  }

  // 主武器流派资质增伤（每 10 点资质 +3% 攻击）
  const mainSchool = save.equipped.attack?.school || 'sword';
  atkPct += (aptitude[mainSchool] || 0) * 0.003;

  const maxHp = Math.max(80, Math.round(hp * (1 + hpPct)));
  const maxMp = Math.max(50, Math.round(mp * (1 + mpPct)));

  return {
    maxHp,
    hp: Math.max(1, Math.round(maxHp * Math.max(0.05, Math.min(1, save.hpRatio)))),
    maxMp,
    mp: Math.max(0, Math.round(maxMp * Math.max(0, Math.min(1, save.mpRatio)))),
    atk: Math.max(10, Math.round(atk * (1 + atkPct))),
    def: Math.max(2, Math.round(def * (1 + defPct))),
    crit: Math.min(85, Math.round(crit)),
    moveSpeed: Math.round(moveSpeed * (1 + speedPct)),
    comprehension,
    luck,
    aptitude,
    cdReducePct: Math.min(55, cdReducePct),
    expPct,
  };
}

export function getRealmDisplayName(save: SaveData): string {
  const realm = REALMS[save.realmIndex] || REALMS[0];
  return realm.subNames[save.subStage] || realm.name;
}

export function getCurrentMaxExp(save: SaveData): number {
  const realm = REALMS[save.realmIndex] || REALMS[0];
  return realm.maxExp[save.subStage] || 9999;
}

export function getMaterialCount(save: SaveData, matId: string): number {
  return save.materials.find((m) => m.id === matId)?.count || 0;
}

export function addMaterial(save: SaveData, matId: string, delta: number): void {
  const existing = save.materials.find((m) => m.id === matId);
  if (existing) {
    existing.count = Math.max(0, existing.count + delta);
    if (existing.count === 0) {
      save.materials = save.materials.filter((m) => m.id !== matId);
    }
  } else if (delta > 0) {
    save.materials.push({ id: matId, count: delta });
  }
}

export function addLog(save: SaveData, text: string): void {
  save.logs.unshift(`【${save.year}年${save.month}月${save.day}日】${text}`);
  if (save.logs.length > 30) save.logs.length = 30;
}

export function advanceDays(save: SaveData, days: number): string | null {
  save.day += days;
  let monthMsg: string | null = null;
  while (save.day > 30) {
    save.day -= 30;
    save.month += 1;
    if (save.month > 12) {
      save.month = 1;
      save.year += 1;
    }
    const buff = MONTHLY_BUFFS[Math.floor(Math.random() * MONTHLY_BUFFS.length)];
    save.monthlyBuff = buff;
    const monthKey = save.year * 12 + save.month;
    save.shop = generateShopStock(save.realmIndex, monthKey);
    // 刷新奇遇点的已清除状态
    save.mapNodes.forEach((n) => {
      if (n.type === 'adventure') n.cleared = false;
    });
    // 每月自然恢复部分体力灵力
    save.hpRatio = Math.min(1, save.hpRatio + 0.25);
    save.mpRatio = Math.min(1, save.mpRatio + 0.35);
    monthMsg = `岁月流转，已至 ${save.year} 年 ${save.month} 月。天地异象：${buff.name}。城镇坊市与奇遇均已刷新！`;
    addLog(save, monthMsg);
  }
  SaveManager.save(save);
  return monthMsg;
}

export function gainExp(save: SaveData, rawAmount: number): number {
  const stats = computePlayerStats(save);
  const actual = Math.round(rawAmount * (1 + stats.expPct));
  const maxExp = getCurrentMaxExp(save);
  save.exp = Math.min(maxExp, save.exp + actual);
  return actual;
}

export function gainGold(save: SaveData, rawAmount: number): number {
  let mult = 1;
  if (save.destinies.includes('destiny_enlightenment')) mult += 0.35;
  if (save.monthlyBuff?.goldPct) mult += save.monthlyBuff.goldPct;
  const actual = Math.round(rawAmount * mult);
  save.gold += actual;
  return actual;
}
