import { jewelPower, protectedGear } from './Progression';
import {
  EQUIP_QUALITY_META,
  EQUIP_SLOT_META,
  EQUIP_SLOTS,
  rerollGearAffixes,
  rollEquipmentDrop,
} from '../data/equipment';
import { MONTHLY_BUFFS } from '../data/events';
import { createDefaultGachaState, getArtifactTemplate } from '../data/gachaArtifacts';
import { ALL_SCHOOLS, ARTIFACT_TEMPLATES, MATERIALS, REALMS } from '../data/realms';
import { createStarterLoadout, rollRandomSkill } from '../data/skills';
import {
  generateAuctionLots,
  generateInitialNpcs,
  generateSectTasks,
  SECT_RANK_INFO,
  TARGET_NPC_COUNT,
} from '../data/worldSocial';
import {
  ArtifactItem,
  ElementSchool,
  EquipItem,
  EquipQuality,
  EquipSetId,
  GemColor,
  InnateTrait,
  NpcEntity,
  PlayerStats,
  SaveData,
  ShopStock,
  SkillItem,
  SkillSlot,
} from '../types/game';
import { generateYongningMap } from '../world/MapGenerator';
import { SaveManager } from './SaveManager';

export function migrateSave(save: SaveData): SaveData {
  save.version = 5;
  save.seals ??= 3;
  for (const sc of ALL_SCHOOLS) {
    if (typeof save.baseAptitude[sc] !== 'number') {
      save.baseAptitude[sc] = 16 + Math.floor(Math.random() * 14);
    }
  }
  if (typeof save.daoEssence !== 'number') save.daoEssence = 120;
  if (!save.artifactBag) save.artifactBag = [];

  const fullNodes = generateYongningMap(save.realmIndex);
  const existingMap = new Map(save.mapNodes.map((n) => [n.id, n]));
  save.mapNodes = fullNodes.map((fn) => {
    const old = existingMap.get(fn.id);
    return old ? { ...fn, cleared: old.cleared, discovered: old.discovered } : fn;
  });

  if (!save.shop.artifacts) {
    save.shop.artifacts = rollShopArtifacts(save.realmIndex);
  }
  if (!save.sect) {
    save.sect = {
      sectId: null,
      rank: 'none',
      contribution: 0,
      tasks: generateSectTasks(save.realmIndex),
      monthTasksRefreshed: save.year * 12 + save.month,
    };
  }
  if (!save.npcs || save.npcs.length < TARGET_NPC_COUNT) {
    save.npcs = generateInitialNpcs(save.npcs || []);
  }
  if (!save.auctionLots) {
    save.auctionLots = generateAuctionLots(save.realmIndex);
    save.auctionMonth = save.year * 12 + save.month;
  }
  // 阶段 5 抽卡法宝系统迁移（兼容老存档并无损迁移旧法宝）
  if (typeof save.immortalJade !== 'number') {
    save.immortalJade = 1600; // 赠送开局十连仙缘玉
  }
  if (!save.ownedArtifacts) {
    save.ownedArtifacts = [];
    const legacyMap: Record<string, string> = {
      art_huangji: 'ssr_xuanyuan',
      art_lianyaohu: 'ssr_lianyao',
      art_haotian: 'sr_haotian',
      art_bihai: 'sr_dinghai',
    };
    const oldList = [
      ...(save.equippedArtifact ? [save.equippedArtifact] : []),
      ...(save.artifactBag || []),
    ];
    for (const old of oldList) {
      const mappedId = legacyMap[old.id];
      if (mappedId && !save.ownedArtifacts.some((x) => x.id === mappedId)) {
        save.ownedArtifacts.push({
          id: mappedId,
          level: Math.min(80, Math.max(1, (old.level || 1) * 10)),
          ascension: Math.min(3, Math.floor((old.level || 1) / 2)),
          constellation: 0,
          shards: 0,
        });
      }
    }
  }
  if (!save.artifactLoadout) {
    save.artifactLoadout = [
      save.ownedArtifacts[0]?.id || null,
      save.ownedArtifacts[1]?.id || null,
      save.ownedArtifacts[2]?.id || null,
    ];
  }
  if (typeof save.activeArtifactSlot !== 'number') {
    save.activeArtifactSlot = 0;
  }
  if (!save.gacha) {
    save.gacha = createDefaultGachaState();
  }
  if (!save.minigames) {
    save.minigames = { snakeBest: 0, sudokuCleared: 0, matchBest: 0, merge2048Best: 0, claimedMilestones: [] };
  }
  if (typeof save.minigames.merge2048Best !== 'number') save.minigames.merge2048Best = 0;
  if (typeof save.towerFloor !== 'number') save.towerFloor = 0;
  if (!save.conqueredSects) save.conqueredSects = [];
  if (!save.defeatedBosses) save.defeatedBosses = [];
  if (!save.claimedAchievements) save.claimedAchievements = [];
  // 阶段 7 暗黑刷宝流数据迁移
  if (!save.equippedGear) save.equippedGear = {};
  if (!save.gearBag) save.gearBag = [];
  if (!save.gemBag) {
    save.gemBag = [
      { color: 'ruby', tier: 1, count: 2 },
      { color: 'emerald', tier: 1, count: 2 },
      { color: 'diamond', tier: 1, count: 1 },
    ];
  }
  if (typeof save.forgeIron !== 'number') save.forgeIron = 60;
  if (typeof save.difficulty !== 'number') save.difficulty = 0;
  return save;
}

export function createNewSave(
  slotId: number,
  name: string,
  school: ElementSchool,
  traits: InnateTrait[]
): SaveData {
  const baseAptitude = {} as Record<ElementSchool, number>;
  for (const sc of ALL_SCHOOLS) {
    baseAptitude[sc] = 15 + Math.floor(Math.random() * 14) + (school === sc ? 18 : 0);
  }

  let startGold = 200;
  traits.forEach((t) => {
    if (t.effects.startGold) startGold += t.effects.startGold;
  });

  const save: SaveData = {
    version: 5,
    seals: 3,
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
    daoEssence: 150,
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
    artifactBag: [],
    immortalJade: 1600,
    ownedArtifacts: [],
    artifactLoadout: [null, null, null],
    activeArtifactSlot: 0,
    gacha: createDefaultGachaState(),
    minigames: { snakeBest: 0, sudokuCleared: 0, matchBest: 0, merge2048Best: 0, claimedMilestones: [] },
    companionNpcId: null,
    towerFloor: 0,
    conqueredSects: [],
    defeatedBosses: [],
    claimedAchievements: [],
    equippedGear: {
      weapon: (() => {
        const w = rollEquipmentDrop(0, 0, 'blue');
        w.slot = 'weapon';
        w.name = '青锋试炼剑';
        w.baseAtk = 32;
        w.baseHp = undefined;
        w.baseDef = undefined;
        w.maxSockets = Math.max(1, w.maxSockets);
        return w;
      })(),
    },
    gearBag: [],
    gemBag: [
      { color: 'ruby', tier: 1, count: 2 },
      { color: 'emerald', tier: 1, count: 2 },
      { color: 'diamond', tier: 1, count: 1 },
    ],
    forgeIron: 60,
    difficulty: 0,
    materials: [
      { id: 'pill_hp_1', count: 5 },
      { id: 'pill_mp_1', count: 4 },
      { id: 'pill_exp_1', count: 1 },
      { id: 'herb_qingling', count: 4 },
    ],
    mapNodes: generateYongningMap(),
    currentNodeId: 'town_xinyue',
    shop: generateShopStock(0, 1),
    monthlyBuff: MONTHLY_BUFFS[0],
    sect: {
      sectId: null,
      rank: 'none',
      contribution: 0,
      tasks: generateSectTasks(0),
      monthTasksRefreshed: 13,
    },
    npcs: generateInitialNpcs(),
    auctionLots: generateAuctionLots(0),
    auctionMonth: 13,
    logs: ['你踏入永宁州新月城，正式开启逆天修仙之路。'],
  };
  SaveManager.save(save);
  return save;
}

function rollShopArtifacts(realmIndex: number): ArtifactItem[] {
  const pool = ARTIFACT_TEMPLATES.filter((a) => {
    if (a.rarity === 'red') return realmIndex >= 4;
    if (a.rarity === 'orange') return realmIndex >= 2;
    return true;
  });
  return pool.slice(0, 2).map((a) => ({ ...a }));
}

export function generateShopStock(realmIndex: number, monthKey: number): ShopStock {
  const skills: SkillItem[] = [];
  for (let i = 0; i < 6; i++) {
    const req = Math.min(9, Math.max(0, realmIndex + (Math.random() < 0.25 ? 1 : 0)));
    skills.push(rollRandomSkill(req, 35));
  }
  const materials: { id: string; count: number; price: number }[] = [
    { id: 'pill_hp_1', count: 15, price: MATERIALS.pill_hp_1.price },
    { id: 'pill_mp_1', count: 15, price: MATERIALS.pill_mp_1.price },
    { id: 'pill_exp_1', count: 6, price: MATERIALS.pill_exp_1.price },
    { id: 'herb_qingling', count: 10, price: MATERIALS.herb_qingling.price },
    { id: 'herb_chiyan', count: 6, price: MATERIALS.herb_chiyan.price },
    { id: 'mat_artifact_sand', count: 25, price: MATERIALS.mat_artifact_sand.price },
    { id: 'mat_beast_spirit', count: 6, price: MATERIALS.mat_beast_spirit.price },
    { id: 'mat_jade_bundle', count: 3, price: MATERIALS.mat_jade_bundle.price },
    { id: 'mat_foundation_qi', count: 2, price: MATERIALS.mat_foundation_qi.price },
  ];
  if (realmIndex >= 1) {
    materials.push({ id: 'mat_crystal_core', count: 2, price: MATERIALS.mat_crystal_core.price });
    materials.push({ id: 'herb_xingchen', count: 4, price: MATERIALS.herb_xingchen.price });
  }
  if (realmIndex >= 2) {
    materials.push({ id: 'mat_golden_lotus', count: 2, price: MATERIALS.mat_golden_lotus.price });
    materials.push({ id: 'pill_exp_2', count: 3, price: MATERIALS.pill_exp_2.price });
  }
  if (realmIndex >= 3) {
    materials.push({ id: 'mat_soul_crystal', count: 2, price: MATERIALS.mat_soul_crystal.price });
  }
  if (realmIndex >= 4) {
    materials.push({ id: 'mat_nascent_fruit', count: 2, price: MATERIALS.mat_nascent_fruit.price });
  }
  if (realmIndex >= 5) {
    materials.push({ id: 'mat_divine_soul', count: 2, price: MATERIALS.mat_divine_soul.price });
    materials.push({ id: 'pill_exp_3', count: 2, price: MATERIALS.pill_exp_3.price });
  }
  if (realmIndex >= 6) {
    materials.push({ id: 'mat_dao_tea', count: 2, price: MATERIALS.mat_dao_tea.price });
  }
  if (realmIndex >= 7) {
    materials.push({ id: 'mat_feather_jade', count: 2, price: MATERIALS.mat_feather_jade.price });
  }
  if (realmIndex >= 8) {
    materials.push({ id: 'mat_dragon_scale', count: 2, price: MATERIALS.mat_dragon_scale.price });
  }
  if (Math.random() < 0.7) {
    materials.push({ id: 'mat_heaven_dew', count: 1, price: MATERIALS.mat_heaven_dew.price });
  }
  return { monthRefreshed: monthKey, skills, materials, artifacts: rollShopArtifacts(realmIndex) };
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
  let critDmgPct = 175;
  let moveSpeed = 205;
  let comprehension = save.baseComprehension;
  let luck = save.baseLuck;
  let cdReducePct = 0;
  let expPct = 0;
  let lifestealPct = 0;
  let mfPct = 0;
  let eliteDmgPct = 0;
  let dmgReducePct = 0;
  let chainLightningPct = 0;
  let thornsPct = 0;
  let executePct = 0;
  let dodgePct = 0;
  const activeSets: Partial<Record<EquipSetId, number>> = {};
  const legendaryEffects: string[] = [];

  const aptitude = {} as Record<ElementSchool, number>;
  for (const sc of ALL_SCHOOLS) {
    aptitude[sc] = save.baseAptitude[sc] || 18;
  }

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
    if (e.bladeApt) aptitude.blade += e.bladeApt;
    if (e.windApt) aptitude.wind += e.windApt;
    if (e.woodApt) aptitude.wood += e.woodApt;
    if (e.spearApt) aptitude.spear += e.spearApt;
    if (e.fistApt) aptitude.fist += e.fistApt;
    if (e.palmApt) aptitude.palm += e.palmApt;
    if (e.fingerApt) aptitude.finger += e.fingerApt;
    if (e.waterApt) aptitude.water += e.waterApt;
    if (e.earthApt) aptitude.earth += e.earthApt;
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

  // 当前激活本命法宝（抽卡体系）等级 + 突破 + 命座被动加成
  const activeId = save.artifactLoadout?.[save.activeArtifactSlot || 0];
  const activeOwned = activeId ? save.ownedArtifacts?.find((a) => a.id === activeId) : undefined;
  const activeTpl = activeOwned ? getArtifactTemplate(activeOwned.id) : undefined;
  if (activeOwned && activeTpl) {
    const lvScale = 1 + (activeOwned.level - 1) * 0.025 + activeOwned.ascension * 0.15;
    atkPct += activeTpl.baseAtkPct * lvScale;
    hpPct += activeTpl.baseHpPct * lvScale;
    if (activeTpl.effectType === 'xuanyuan_sword' && activeOwned.constellation >= 5) {
      atkPct += 0.18;
      crit += 10;
    }
    if (activeTpl.effectType === 'donghuang_bell' && activeOwned.constellation >= 5) {
      hpPct += 0.22;
      defPct += 0.2;
    }
    if (activeTpl.effectType === 'lianyao_pot' && activeOwned.constellation >= 5) {
      atkPct += 0.16;
      hpPct += 0.14;
    }
    if (activeTpl.effectType === 'shennong_cauldron' && activeOwned.constellation >= 5) {
      hpPct += 0.24;
      cdReducePct += 10;
    }
    if (activeTpl.effectType === 'haotian_eye') {
      crit += 10 + (activeOwned.constellation >= 5 ? 10 : 0);
      if (activeOwned.constellation >= 5) atkPct += 0.12;
    }
    if (activeTpl.effectType === 'huntian_silk' && activeOwned.constellation >= 5) {
      atkPct += 0.12;
      speedPct += 0.12;
    }
    if (activeTpl.effectType === 'fantian_seal' && activeOwned.constellation >= 5) {
      atkPct += 0.12;
      hpPct += 0.12;
    }
    if (activeTpl.effectType === 'dinghai_pearl' && activeOwned.constellation >= 5) {
      hpPct += 0.16;
      defPct += 0.12;
    }
    if (activeTpl.grade === 'R' && activeOwned.constellation >= 5) {
      atkPct += 0.08;
      hpPct += 0.08;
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
  if (save.destinies.includes('destiny_pierce_heaven')) {
    atkPct += 0.15;
  }
  if (save.destinies.includes('destiny_immortal_body')) {
    hpPct += 0.3;
    defPct += 0.25;
  }

  if (save.monthlyBuff?.expPct) {
    expPct += save.monthlyBuff.expPct;
  }

  // 阶段 7：12 部位暗黑仙装 + 宝石镶嵌 + 套装 2/4/6 件加成 + 传奇特效
  if (save.equippedGear) {
    for (const slot of EQUIP_SLOTS) {
      const item = save.equippedGear[slot];
      if (!item) continue;
      if (item.quality === 'ancient') eliteDmgPct += 10;
      if (item.quality === 'chaos' && !legendaryEffects.includes('chaos_echo')) legendaryEffects.push('chaos_echo');
      const temper = 1 + (item.temper ?? 0) * 0.08;
      if (item.baseAtk) atk += item.baseAtk * temper;
      if (item.baseHp) hp += item.baseHp * temper;
      if (item.baseDef) def += item.baseDef * temper;
      if (item.setId) {
        activeSets[item.setId] = (activeSets[item.setId] || 0) + 1;
      }
      if (item.legendaryKey && !legendaryEffects.includes(item.legendaryKey)) {
        legendaryEffects.push(item.legendaryKey);
      }
      for (const af of item.affixes) {
        if (af.hp) hp += af.hp;
        if (af.hpPct) hpPct += af.hpPct;
        if (af.atk) atk += af.atk;
        if (af.atkPct) atkPct += af.atkPct;
        if (af.def) def += af.def;
        if (af.crit) crit += af.crit;
        if (af.critDmgPct) critDmgPct += af.critDmgPct;
        if (af.speedPct) speedPct += af.speedPct;
        if (af.cdReducePct) cdReducePct += af.cdReducePct;
        if (af.lifestealPct) lifestealPct += af.lifestealPct;
        if (af.mfPct) mfPct += af.mfPct;
        if (af.eliteDmgPct) eliteDmgPct += af.eliteDmgPct;
        if (af.dmgReducePct) dmgReducePct += af.dmgReducePct;
      }
      // 宝石按部位（武器/防具/饰品）生效
      const cat = EQUIP_SLOT_META[slot].category;
      for (const gem of item.gems) {
        const t = gem.tier;
        if (gem.color === 'ruby') {
          if (cat === 'weapon') atkPct += t * 0.09;
          else if (cat === 'armor') hpPct += t * 0.1;
          else critDmgPct += t * 18;
        } else if (gem.color === 'sapphire') {
          if (cat === 'weapon') cdReducePct += t * 4;
          else if (cat === 'armor') {
            mpPct += t * 0.12;
            defPct += t * 0.08;
          } else {
            cdReducePct += t * 3;
            lifestealPct += t * 2;
          }
        } else if (gem.color === 'emerald') {
          if (cat === 'weapon') crit += t * 4;
          else if (cat === 'armor') {
            speedPct += t * 0.04;
            dodgePct += t * 3;
          } else {
            for (const sc of ALL_SCHOOLS) aptitude[sc] += t * 10;
          }
        } else if (gem.color === 'amethyst') {
          if (cat === 'weapon') chainLightningPct += t * 8;
          else if (cat === 'armor') thornsPct += t * 25;
          else eliteDmgPct += t * 10;
        } else if (gem.color === 'diamond') {
          if (cat === 'weapon') executePct += t * 10;
          else if (cat === 'armor') dmgReducePct += t * 4;
          else mfPct += t * 22;
        }
      }
    }
  }

  // 套装静态属性汇总
  if ((activeSets.set_sword || 0) >= 2) crit += 10;
  if ((activeSets.set_fire || 0) >= 2) {
    atkPct += 0.2;
    critDmgPct += 35;
  }
  if ((activeSets.set_fire || 0) >= 6) cdReducePct += 20;
  if ((activeSets.set_blood || 0) >= 2) {
    lifestealPct += 12;
    atkPct += 0.18;
  }
  if ((activeSets.set_summon || 0) >= 2) hpPct += 0.25;
  if ((activeSets.set_treasure || 0) >= 2) {
    expPct += 0.8;
    speedPct += 0.15;
  }
  if ((activeSets.set_treasure || 0) >= 4) mfPct += 120;
  for (const key of save.cube ?? []) if (!legendaryEffects.includes(key)) legendaryEffects.push(key);
  for (const key of save.socketed ?? []) {
    const power = jewelPower(save,key);
    if (key === 'bolt') chainLightningPct += power;
    if (key === 'time') cdReducePct += power / 2;
    if (key === 'gold') { mfPct += power * 2; speedPct += power / 200; }
  }
  const [attack = 0, guard = 0, spirit = 0, fortune = 0] = save.fruit ?? [];
  atkPct += attack * 0.01;
  hpPct += guard * 0.015;
  mpPct += spirit * 0.01;
  cdReducePct += spirit * 0.2;
  mfPct += fortune * 2;
  if (attack >= 10) eliteDmgPct += 15;
  if (guard >= 10) dmgReducePct += 8;
  if (spirit >= 10) chainLightningPct += 12;
  if (fortune >= 10) expPct += 0.2;
  if (legendaryEffects.includes('leg_boss_slayer')) eliteDmgPct += 45;
  if (legendaryEffects.includes('leg_gold_nova')) mfPct += 60;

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
    crit: Math.min(95, Math.round(crit)),
    critDmgPct: Math.round(critDmgPct),
    moveSpeed: Math.round(moveSpeed * (1 + speedPct)),
    comprehension,
    luck,
    aptitude,
    cdReducePct: Math.min(65, cdReducePct),
    expPct,
    lifestealPct: Math.min(60, Math.round(lifestealPct)),
    mfPct: Math.round(mfPct),
    eliteDmgPct: Math.round(eliteDmgPct),
    dmgReducePct: Math.min(65, Math.round(dmgReducePct)),
    chainLightningPct: Math.min(85, Math.round(chainLightningPct)),
    thornsPct: Math.round(thornsPct),
    executePct: Math.round(executePct),
    dodgePct: Math.min(45, Math.round(dodgePct)),
    activeSets,
    legendaryEffects,
  };
}

export function getRealmDisplayName(save: SaveData): string {
  const realm = REALMS[save.realmIndex] || REALMS[0];
  return realm.subNames[save.subStage] || realm.name;
}

export function getCurrentMaxExp(save: SaveData): number {
  const realm = REALMS[save.realmIndex] || REALMS[0];
  return realm.maxExp[save.subStage] || 999999;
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
  if (save.logs.length > 35) save.logs.length = 35;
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
    save.mapNodes.forEach((n) => {
      if (n.type === 'adventure') n.cleared = false;
    });
    save.hpRatio = Math.min(1, save.hpRatio + 0.25);
    save.mpRatio = Math.min(1, save.mpRatio + 0.35);

    const extras: string[] = [];

    // 1. 宗门月俸与一统附属宗门进贡
    if (save.sect && save.sect.sectId) {
      const info = SECT_RANK_INFO[save.sect.rank];
      const vassalCnt = save.conqueredSects?.length || 0;
      const tributeGold = vassalCnt * 650;
      const tributeDao = vassalCnt * 120;
      if (info.salaryGold + tributeGold > 0) {
        save.gold += info.salaryGold + tributeGold;
        save.daoEssence = (save.daoEssence || 0) + info.salaryDao + tributeDao;
        extras.push(
          `领宗门俸禄${vassalCnt > 0 ? `(含${vassalCnt}附属宗门进贡)` : ''} +${info.salaryGold + tributeGold}灵石/+${
            info.salaryDao + tributeDao
          }道韵`
        );
      }
      save.sect.tasks = generateSectTasks(save.realmIndex);
      save.sect.monthTasksRefreshed = monthKey;
    }

    // 2. 季度拍卖会刷新（3/6/9/12 月）
    if (save.month % 3 === 0) {
      save.auctionLots = generateAuctionLots(save.realmIndex);
      save.auctionMonth = monthKey;
      extras.push('八荒季度拍卖会已于各大城镇盛大开启！');
    }

    // 3. 360 位活 NPC 独立演进 AI（游历、破境、NPC互结道侣、师父传功、道侣寄礼）
    if (save.npcs && save.npcs.length > 0) {
      const safeNodes = save.mapNodes.filter((n) => n.type === 'town' || n.type === 'sect');
      let gossipCount = 0;
      let giftCount = 0;
      for (const npc of save.npcs) {
        if (!npc.alive) continue;
        // 宗主常驻宗门，其余修士 22% 概率游历迁徙
        if (npc.sectRank !== 'master' && Math.random() < 0.22 && safeNodes.length > 0) {
          npc.nodeId = safeNodes[Math.floor(Math.random() * safeNodes.length)].id;
        }
        // 自主修炼突破
        if (Math.random() < 0.08 && npc.realmIndex < 9) {
          npc.subStage += 1;
          if (npc.subStage > 2) {
            npc.subStage = 0;
            npc.realmIndex += 1;
            if (gossipCount < 2 && (npc.realmIndex >= 4 || npc.relation !== '陌生')) {
              gossipCount++;
              addLog(save, `【八荒月报】${npc.title}「${npc.name}」破境成功，晋升【${REALMS[npc.realmIndex]?.name}境】！`);
            }
          }
        }
        // 师父每月传功指点（高额修为，小概率赠功法）
        if (npc.relation === '师父' && giftCount < 3) {
          giftCount++;
          const teachExp = gainExp(save, 160 * Math.pow(1.55, save.realmIndex));
          extras.push(`师父【${npc.name}】飞剑传功，修为 +${teachExp}`);
          if (Math.random() < 0.25) {
            const sk = rollRandomSkill(save.realmIndex, 75, npc.school);
            save.skillBag.unshift(sk);
            extras.push(`师父赐下秘籍【${sk.name}】`);
          }
        } else if ((npc.relation === '道侣' || npc.relation === '结义') && Math.random() < 0.45 && giftCount < 3) {
          giftCount++;
          const giftGold = Math.round(100 * Math.pow(1.45, Math.min(npc.realmIndex, save.realmIndex)));
          save.gold += giftGold;
          extras.push(`${npc.relation}【${npc.name}】飞剑传书赠你 ${giftGold} 灵石`);
        }
      }
      // 每月随机撮合一对同城未婚 NPC 结为道侣，登上八荒月报
      const singles = save.npcs.filter((n) => n.alive && !n.partnerNpcId && n.relation !== '道侣');
      if (singles.length >= 2 && Math.random() < 0.45) {
        const a = singles[Math.floor(Math.random() * singles.length)];
        const b = singles.find((x) => x.id !== a.id && x.gender !== a.gender && x.nodeId === a.nodeId);
        if (b) {
          a.partnerNpcId = b.id;
          b.partnerNpcId = a.id;
          addLog(save, `【八荒月报】${a.name}与${b.name}情投意合，结为仙途道侣！`);
        }
      }
    }

    monthMsg = `岁月流转，已至 ${save.year} 年 ${save.month} 月。${buff.name}。${
      extras.length > 0 ? extras.join('；') : ''
    }`;
    addLog(save, monthMsg);
  }
  SaveManager.save(save);
  return monthMsg;
}

export function checkEnemyAmbush(save: SaveData): NpcEntity | null {
  if (!save.npcs) return null;
  const enemies = save.npcs.filter((n) => n.alive && n.relation === '仇敌');
  if (enemies.length === 0) return null;
  if (Math.random() < 0.25) {
    return enemies[Math.floor(Math.random() * enemies.length)];
  }
  return null;
}

// 护短复仇联动：击杀某位 NPC 后，其道侣必结死仇，其同门长老/宗主震怒追杀！
export function triggerRevengeOnKill(save: SaveData, killed: NpcEntity): string[] {
  const avengers: string[] = [];
  if (!save.npcs) return avengers;
  // 1. 道侣必报血仇
  if (killed.partnerNpcId) {
    const partner = save.npcs.find((n) => n.id === killed.partnerNpcId && n.alive);
    if (partner) {
      partner.affinity = -100;
      partner.relation = '仇敌';
      avengers.push(`道侣【${partner.name}】`);
    }
  }
  // 2. 同门长老/护短弟子震怒记恨
  if (killed.sectId) {
    const elders = save.npcs.filter(
      (n) =>
        n.alive &&
        n.id !== killed.id &&
        n.sectId === killed.sectId &&
        (n.sectRank === 'elder' || n.sectRank === 'master' || n.personality === '护短')
    );
    if (elders.length > 0 && Math.random() < 0.7) {
      const av = elders[Math.floor(Math.random() * elders.length)];
      av.affinity = -80;
      av.relation = '仇敌';
      avengers.push(`同门【${av.title}·${av.name}】`);
    }
  }
  if (avengers.length > 0) {
    addLog(save, `【血仇联动】你斩杀${killed.name}的消息传开，${avengers.join('与')}震怒发誓取你性命！`);
  }
  return avengers;
}

export function progressSectHuntTasks(save: SaveData): number {
  if (!save.sect || !save.sect.sectId) return 0;
  let completedNow = 0;
  for (const t of save.sect.tasks) {
    if (!t.completed && t.kind === 'hunt') {
      t.progress += 1;
      if (t.progress >= t.needCount) {
        t.completed = true;
        save.sect.contribution += t.rewardContrib;
        save.gold += t.rewardGold;
        completedNow += 1;
        addLog(save, `完成宗门悬赏【${t.title}】，获得贡献 +${t.rewardContrib}、灵石 +${t.rewardGold}！`);
      }
    }
  }
  return completedNow;
}

export function gainExp(save: SaveData, rawAmount: number): number {
  const stats = computePlayerStats(save);
  const actual = Math.round(rawAmount * (1 + stats.expPct));
  const maxExp = getCurrentMaxExp(save);
  if (save.realmIndex === REALMS.length - 1 && save.subStage === 2) {
    const overflow = Math.max(0,save.exp + actual - maxExp);
    const total = (save.fruitXp ?? 0) + overflow;
    save.fruitPoints = (save.fruitPoints ?? 0) + Math.floor(total/maxExp);
    save.fruitXp = total % maxExp;
  }
  save.exp = Math.min(maxExp, save.exp + actual);
  return actual;
}

export function gainGold(save: SaveData, rawAmount: number): number {
  let mult = 1;
  if (save.destinies.includes('destiny_enlightenment')) mult += 0.35;
  if (save.monthlyBuff?.goldPct) mult += save.monthlyBuff.goldPct;
  const stats = computePlayerStats(save);
  if ((stats.activeSets.set_treasure || 0) >= 2) mult += 0.8;
  const actual = Math.round(rawAmount * mult);
  save.gold += actual;
  return actual;
}

// ==========================================
// 阶段 7：暗黑仙装与宝石镶嵌/合成/分解系统
// ==========================================
export function addGem(save: SaveData, color: GemColor, tier: number, delta: number): void {
  if (!save.gemBag) save.gemBag = [];
  const t = Math.max(1, Math.min(6, tier));
  const stack = save.gemBag.find((g) => g.color === color && g.tier === t);
  if (stack) {
    stack.count = Math.max(0, stack.count + delta);
    if (stack.count <= 0) {
      save.gemBag = save.gemBag.filter((g) => g.count > 0);
    }
  } else if (delta > 0) {
    save.gemBag.push({ color, tier: t, count: delta });
  }
}

export function equipGearItem(save: SaveData, itemId: string): boolean {
  if (!save.gearBag) save.gearBag = [];
  if (!save.equippedGear) save.equippedGear = {};
  const idx = save.gearBag.findIndex((g) => g.id === itemId);
  if (idx < 0) return false;
  const item = save.gearBag[idx];
  const prev = save.equippedGear[item.slot];
  save.gearBag.splice(idx, 1);
  if (prev) {
    save.gearBag.unshift(prev);
  }
  save.equippedGear[item.slot] = item;
  return true;
}

export function unequipGearSlot(save: SaveData, slot: EquipItem['slot']): boolean {
  if (!save.equippedGear?.[slot]) return false;
  if (!save.gearBag) save.gearBag = [];
  const prev = save.equippedGear[slot]!;
  delete save.equippedGear[slot];
  save.gearBag.unshift(prev);
  return true;
}

export function socketGem(save: SaveData, item: EquipItem, color: GemColor, tier: number): boolean {
  if (item.gems.length >= item.maxSockets) return false;
  const stack = save.gemBag?.find((g) => g.color === color && g.tier === tier);
  if (!stack || stack.count <= 0) return false;
  addGem(save, color, tier, -1);
  item.gems.push({ color, tier });
  return true;
}

export function unsocketGem(save: SaveData, item: EquipItem, socketIdx: number): boolean {
  const gem = item.gems[socketIdx];
  if (!gem) return false;
  item.gems.splice(socketIdx, 1);
  addGem(save, gem.color, gem.tier, 1);
  return true;
}

export function combineGems(save: SaveData, color: GemColor, tier: number): boolean {
  if (tier >= 6) return false;
  const stack = save.gemBag?.find((g) => g.color === color && g.tier === tier);
  if (!stack || stack.count < 3) return false;
  addGem(save, color, tier, -3);
  addGem(save, color, tier + 1, 1);
  return true;
}

export function combineAllGems(save: SaveData): number {
  let merges = 0;
  let changed = true;
  while (changed) {
    changed = false;
    const list = [...(save.gemBag || [])];
    for (const g of list) {
      if (g.tier < 6 && g.count >= 3) {
        const times = Math.floor(g.count / 3);
        addGem(save, g.color, g.tier, -times * 3);
        addGem(save, g.color, g.tier + 1, times);
        merges += times;
        changed = true;
      }
    }
  }
  return merges;
}

export function salvageGearItem(save: SaveData, itemId: string): number {
  if (!save.gearBag) return 0;
  const idx = save.gearBag.findIndex((g) => g.id === itemId);
  if (idx < 0) return 0;
  const item = save.gearBag[idx];
  if (protectedGear(save,item)) return 0;
  // 返还镶嵌中的宝石，防止误损
  for (const gem of item.gems) {
    addGem(save, gem.color, gem.tier, 1);
  }
  save.gearBag.splice(idx, 1);
  const iron = EQUIP_QUALITY_META[item.quality].salvageIron;
  save.forgeIron = (save.forgeIron || 0) + iron;
  return iron;
}

export function salvageGearByQualities(save: SaveData, qualities: EquipQuality[]): { count: number; iron: number } {
  if (!save.gearBag) return { count: 0, iron: 0 };
  const keep: EquipItem[] = [];
  let count = 0;
  let iron = 0;
  for (const item of save.gearBag) {
    if (qualities.includes(item.quality) && !protectedGear(save,item)) {
      for (const gem of item.gems) {
        addGem(save, gem.color, gem.tier, 1);
      }
      count += 1;
      iron += EQUIP_QUALITY_META[item.quality].salvageIron;
    } else {
      keep.push(item);
    }
  }
  save.gearBag = keep;
  save.forgeIron = (save.forgeIron || 0) + iron;
  return { count, iron };
}

export function addGearSocket(save: SaveData, item: EquipItem): boolean {
  if (item.maxSockets >= 3) return false;
  const cost = 40;
  if ((save.forgeIron || 0) < cost) return false;
  save.forgeIron = (save.forgeIron || 0) - cost;
  item.maxSockets += 1;
  return true;
}

export function rerollGearItem(save: SaveData, item: EquipItem): boolean {
  if (item.locked || item.affixes.every((_,i)=>item.fixed?.includes(i))) return false;
  const cost = 25;
  if ((save.forgeIron || 0) < cost) return false;
  save.forgeIron = (save.forgeIron || 0) - cost;
  rerollGearAffixes(item);
  return true;
}
