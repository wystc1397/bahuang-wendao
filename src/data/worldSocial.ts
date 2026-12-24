import { ARTIFACT_TEMPLATES, MATERIALS, REALMS } from './realms';
import { rollRandomSkill } from './skills';
import {
  AuctionLot,
  ElementSchool,
  NpcEntity,
  NpcPersonality,
  SectDef,
  SectRank,
  SectTask,
} from '../types/game';

export const SECTS: SectDef[] = [
  {
    id: 'sect_qingyun',
    name: '青云剑宗',
    region: '永宁州',
    schoolFocus: ['sword', 'wind'],
    nodeId: 'sect_node_qingyun',
    desc: '永宁州正道剑修魁首，藏经阁盛产高品剑法与身法秘籍。',
    color: '#2e8b7d',
  },
  {
    id: 'sect_fentian',
    name: '焚天炎谷',
    region: '云陌州',
    schoolFocus: ['fire', 'blade'],
    nodeId: 'sect_node_fentian',
    desc: '云陌州霸道火刀圣地，门人行事张狂，崇尚极致爆发与嗜血战意。',
    color: '#c94c28',
  },
  {
    id: 'sect_jiuxiao',
    name: '九霄玄门',
    region: '慕仙洲',
    schoolFocus: ['thunder', 'wood'],
    nodeId: 'sect_node_jiuxiao',
    desc: '慕仙洲古老仙宗，掌九霄神雷与长生木灵秘术，底蕴深不可测。',
    color: '#6b4ce6',
  },
];

export const SECT_RANK_INFO: Record<
  SectRank,
  { name: string; next?: SectRank; reqContrib: number; reqRealm: number; salaryGold: number; salaryDao: number }
> = {
  none: { name: '散修', next: 'outer', reqContrib: 0, reqRealm: 0, salaryGold: 0, salaryDao: 0 },
  outer: { name: '外门弟子', next: 'inner', reqContrib: 120, reqRealm: 1, salaryGold: 80, salaryDao: 25 },
  inner: { name: '内门弟子', next: 'core', reqContrib: 320, reqRealm: 2, salaryGold: 220, salaryDao: 60 },
  core: { name: '真传弟子', next: 'elder', reqContrib: 680, reqRealm: 3, salaryGold: 520, salaryDao: 130 },
  elder: { name: '宗门长老', next: 'master', reqContrib: 1300, reqRealm: 5, salaryGold: 1300, salaryDao: 280 },
  master: { name: '一代宗主', reqContrib: 0, reqRealm: 5, salaryGold: 3200, salaryDao: 600 },
};

const SURNAMES = ['林', '苏', '叶', '顾', '沈', '陆', '楚', '萧', '慕容', '南宫', '司徒', '白', '墨', '凤', '云', '秦', '江', '谢'];
const MALE_NAMES = ['青玄', '无尘', '剑心', '长风', '沧澜', '天行', '墨羽', '赤霄', '寒松', '景渊'];
const FEMALE_NAMES = ['清雪', '灵儿', '若曦', '凝霜', '月瑶', '青鸾', '绯烟', '素心', '紫菱', '绾绾'];
const PERSONALITIES: NpcPersonality[] = ['仁善', '狂傲', '孤僻', '邪魅', '护短', '潇洒'];
const SCHOOLS: ElementSchool[] = ['sword', 'fire', 'thunder', 'blade', 'wind', 'wood'];
const HOME_NODES = [
  'town_xinyue',
  'town_baiyuan',
  'town_yunmo',
  'sect_node_qingyun',
  'sect_node_fentian',
  'sect_node_jiuxiao',
];

export function generateInitialNpcs(): NpcEntity[] {
  const npcs: NpcEntity[] = [];
  const usedNames = new Set<string>();
  for (let i = 0; i < 18; i++) {
    const gender: '男' | '女' = i % 2 === 0 ? '女' : '男';
    let name = '';
    do {
      const s = SURNAMES[Math.floor(Math.random() * SURNAMES.length)];
      const n =
        gender === '女'
          ? FEMALE_NAMES[Math.floor(Math.random() * FEMALE_NAMES.length)]
          : MALE_NAMES[Math.floor(Math.random() * MALE_NAMES.length)];
      name = s + n;
    } while (usedNames.has(name));
    usedNames.add(name);

    const sect = i < 15 ? SECTS[i % SECTS.length] : null;
    const realmIndex = Math.min(7, Math.floor(i / 3));
    const subStage = Math.floor(Math.random() * 3);
    const school = sect ? sect.schoolFocus[i % 2] : SCHOOLS[i % SCHOOLS.length];
    const title = sect
      ? realmIndex >= 5
        ? `${sect.name}长老`
        : realmIndex >= 2
        ? `${sect.name}真传`
        : `${sect.name}弟子`
      : '江湖散修';

    npcs.push({
      id: `npc_${i + 1}`,
      name,
      gender,
      personality: PERSONALITIES[i % PERSONALITIES.length],
      school,
      realmIndex,
      subStage,
      sectId: sect ? sect.id : null,
      nodeId: HOME_NODES[i % HOME_NODES.length],
      affinity: Math.floor(Math.random() * 20),
      relation: '陌生',
      alive: true,
      gold: Math.round(180 * Math.pow(1.9, realmIndex)),
      title,
    });
  }
  return npcs;
}

export function generateSectTasks(realmIndex: number): SectTask[] {
  const scale = Math.pow(1.5, realmIndex);
  const goldNeed = Math.round(120 * scale);
  const herbId = realmIndex >= 3 ? 'herb_xingchen' : realmIndex >= 1 ? 'herb_chiyan' : 'herb_qingling';
  const herbName = MATERIALS[herbId]?.name || '青灵草';

  return [
    {
      id: `task_hunt_${Date.now()}`,
      title: '宗门除魔令',
      desc: '前往任意妖兽巢穴或秘境斩妖凯旋 1 次，扬我宗门威名。',
      kind: 'hunt',
      needCount: 1,
      progress: 0,
      rewardContrib: Math.round(95 * (1 + realmIndex * 0.45)),
      rewardGold: Math.round(140 * scale),
      completed: false,
    },
    {
      id: `task_herb_${Date.now() + 1}`,
      title: `筹集炼丹灵草（${herbName}）`,
      desc: `向宗门丹房上交 2 株【${herbName}】以充库藏。`,
      kind: 'donate_herb',
      targetId: herbId,
      needCount: 2,
      progress: 0,
      rewardContrib: Math.round(110 * (1 + realmIndex * 0.45)),
      rewardGold: Math.round(110 * scale),
      completed: false,
    },
    {
      id: `task_gold_${Date.now() + 2}`,
      title: '捐献宗门建设资材',
      desc: `向宗门库房捐献 ${goldNeed} 灵石，换取大量宗门贡献。`,
      kind: 'donate_gold',
      needCount: goldNeed,
      progress: 0,
      rewardContrib: Math.round(135 * (1 + realmIndex * 0.45)),
      rewardGold: 0,
      completed: false,
    },
  ];
}

export function generateAuctionLots(realmIndex: number): AuctionLot[] {
  const lots: AuctionLot[] = [];
  // 拍品 1：高品功法
  const sk1 = rollRandomSkill(Math.min(9, realmIndex + 1), 85);
  lots.push({
    id: `lot_sk1_${Date.now()}`,
    kind: 'skill',
    name: `【珍品秘籍】${sk1.name}`,
    rarity: sk1.rarity,
    desc: `${REALMS[sk1.realmReq]?.name}期 · ${sk1.desc}`,
    basePrice: Math.round(sk1.price * 0.75),
    skill: sk1,
  });

  // 拍品 2：天道玄露
  lots.push({
    id: `lot_dew_${Date.now()}`,
    kind: 'material',
    name: '天道玄露 ×1',
    rarity: 'red',
    desc: MATERIALS.mat_heaven_dew.desc,
    basePrice: 680,
    materialId: 'mat_heaven_dew',
    materialCount: 1,
  });

  // 拍品 3：本命法宝
  const artPool = ARTIFACT_TEMPLATES.filter((a) => (realmIndex >= 3 ? true : a.rarity !== 'red'));
  const art = { ...artPool[Math.floor(Math.random() * artPool.length)] };
  lots.push({
    id: `lot_art_${Date.now()}`,
    kind: 'artifact',
    name: `【本命法宝】${art.name}`,
    rarity: art.rarity,
    desc: art.desc,
    basePrice: Math.round(art.price * 0.72),
    artifact: art,
  });

  // 拍品 4：高阶修为仙丹
  const pillId = realmIndex >= 4 ? 'pill_exp_3' : realmIndex >= 2 ? 'pill_exp_2' : 'pill_exp_1';
  const pillMat = MATERIALS[pillId];
  lots.push({
    id: `lot_pill_${Date.now()}`,
    kind: 'material',
    name: `${pillMat.name} ×2`,
    rarity: pillMat.rarity,
    desc: pillMat.desc,
    basePrice: Math.round(pillMat.price * 1.35),
    materialId: pillId,
    materialCount: 2,
  });

  return lots;
}
