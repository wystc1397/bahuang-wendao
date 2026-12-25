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
  // 永宁州 (2)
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
    id: 'sect_cuiwei',
    name: '翠微木阁',
    region: '永宁州',
    schoolFocus: ['wood', 'sword'],
    nodeId: 'sect_node_cuiwei',
    desc: '隐于青翠灵谷的长生木灵宗门，擅御花妖灵偶与清心剑诀。',
    color: '#2d8659',
  },
  // 华封州 (2)
  {
    id: 'sect_lieyang',
    name: '烈阳刀门',
    region: '华封州',
    schoolFocus: ['blade', 'fire'],
    nodeId: 'sect_node_lieyang',
    desc: '华封州豪迈武修大宗，以霸烈血刀与烈焰战意威震八方。',
    color: '#a83226',
  },
  {
    id: 'sect_zidian',
    name: '紫电雷宗',
    region: '华封州',
    schoolFocus: ['thunder', 'wind'],
    nodeId: 'sect_node_zidian',
    desc: '立于华封雷峰之巅的法修圣地，门人皆修疾风紫雷之术。',
    color: '#5a3ec8',
  },
  // 云陌州 (2)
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
    id: 'sect_wanhua',
    name: '万花灵宗',
    region: '云陌州',
    schoolFocus: ['wood', 'thunder'],
    nodeId: 'sect_node_wanhua',
    desc: '云陌州灵秀仙门，兼具万木复苏生机与天雷诛邪之威。',
    color: '#348c6f',
  },
  // 慕仙洲 (2)
  {
    id: 'sect_jiuxiao',
    name: '九霄玄门',
    region: '慕仙洲',
    schoolFocus: ['thunder', 'wood'],
    nodeId: 'sect_node_jiuxiao',
    desc: '慕仙洲古老仙宗，掌九霄神雷与长生木灵秘术，底蕴深不可测。',
    color: '#6b4ce6',
  },
  {
    id: 'sect_qingfeng_pavilion',
    name: '太虚风岚阁',
    region: '慕仙洲',
    schoolFocus: ['wind', 'sword'],
    nodeId: 'sect_node_taixu',
    desc: '慕仙洲浮空仙阁，门人御风踏剑，身法出神入化。',
    color: '#257d78',
  },
  // 赤幽州 (2)
  {
    id: 'sect_zhanxian',
    name: '斩仙剑宫',
    region: '赤幽州',
    schoolFocus: ['sword', 'blade'],
    nodeId: 'sect_node_zhanxian',
    desc: '赤幽州至高剑道圣宫，门中大能辈出，专研一剑斩仙之无上杀伐。',
    color: '#8e281b',
  },
  {
    id: 'sect_chiyou_demon',
    name: '赤炎神教',
    region: '赤幽州',
    schoolFocus: ['fire', 'thunder'],
    nodeId: 'sect_node_chiyou_sect',
    desc: '赤幽州威震八荒的古老神教，焚天煮海，引动九霄神雷。',
    color: '#b03a2e',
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

const SURNAMES = [
  '林', '苏', '叶', '顾', '沈', '陆', '楚', '萧', '白', '墨',
  '凤', '云', '秦', '江', '谢', '温', '季', '唐', '韩', '柳',
  '裴', '燕', '纪', '凌', '穆', '许', '程', '宋', '周', '宁',
  '洛', '花', '夏', '安', '段', '慕容', '南宫', '司徒', '上官', '东方',
];
const MALE_NAMES = [
  '青玄', '无尘', '剑心', '长风', '沧澜', '天行', '墨羽', '赤霄', '寒松', '景渊',
  '子墨', '玄机', '扶摇', '归墟', '临川', '惊鸿', '清河', '孤鸿', '星河', '无涯',
  '问天', '北辰', '明远', '云深', '青衫', '太白', '流云', '听雪', '破军', '修远',
  '千帆', '尘渊', '玉衡', '玄夜', '寒江', '凌霄', '青冥', '断水', '惊蛰', '长庚',
];
const FEMALE_NAMES = [
  '清雪', '灵儿', '若曦', '凝霜', '月瑶', '青鸾', '绯烟', '素心', '紫菱', '绾绾',
  '芷若', '霓裳', '琉璃', '云舒', '梦璃', '洛神', '碧落', '秋水', '星月', '浅夏',
  '清浅', '红袖', '拂衣', '幽兰', '锦瑟', '冰心', '明月', '听雨', '采薇', '雪见',
  '青禾', '绛珠', '初雪', '婉清', '微澜', '霜华', '映雪', '寒梅', '画扇', '朝露',
];
const PERSONALITIES: NpcPersonality[] = ['仁善', '狂傲', '孤僻', '邪魅', '护短', '潇洒'];
const SCHOOLS: ElementSchool[] = ['sword', 'fire', 'thunder', 'blade', 'wind', 'wood'];

const TOWN_NODES = [
  'town_xinyue',
  'town_baiyuan',
  'town_huafeng',
  'town_zuihua',
  'town_yunmo',
  'town_lingxu',
  'town_muxian',
  'town_yaochi',
  'town_chiyou',
  'town_tiandu',
];

const SECT_BASE_REALM: Record<string, number> = {
  sect_qingyun: 0,
  sect_cuiwei: 0,
  sect_lieyang: 1,
  sect_zidian: 1,
  sect_fentian: 3,
  sect_wanhua: 3,
  sect_jiuxiao: 5,
  sect_qingfeng_pavilion: 5,
  sect_zhanxian: 6,
  sect_chiyou_demon: 6,
};

export const TARGET_NPC_COUNT = 360;
export const MEMBERS_PER_SECT = 32; // 1 宗主 + 3 长老 + 6 真传 + 10 内门 + 12 外门 = 32 人

const RANK_TEMPLATE: SectRank[] = [
  'master',
  'elder', 'elder', 'elder',
  'core', 'core', 'core', 'core', 'core', 'core',
  'inner', 'inner', 'inner', 'inner', 'inner', 'inner', 'inner', 'inner', 'inner', 'inner',
  'outer', 'outer', 'outer', 'outer', 'outer', 'outer', 'outer', 'outer', 'outer', 'outer', 'outer', 'outer',
];

export function generateInitialNpcs(existing: NpcEntity[] = []): NpcEntity[] {
  const npcs: NpcEntity[] = existing.map((n) => ({
    ...n,
    sectRank: n.sectRank || (n.sectId ? 'outer' : 'none'),
  }));
  const usedNames = new Set<string>(npcs.map((n) => n.name));
  let seq = npcs.length + 1;

  const pickUniqueName = (gender: '男' | '女', seed: number): string => {
    const pool = gender === '女' ? FEMALE_NAMES : MALE_NAMES;
    let tries = 0;
    let name = '';
    do {
      const s = SURNAMES[(seed * 7 + tries * 11 + Math.floor(Math.random() * SURNAMES.length)) % SURNAMES.length];
      const n = pool[(seed * 13 + tries * 5 + Math.floor(Math.random() * pool.length)) % pool.length];
      name = s + n;
      tries++;
    } while (usedNames.has(name) && tries < 120);
    if (usedNames.has(name)) name = `${name}${seq}`;
    usedNames.add(name);
    return name;
  };

  // 1. 确保 10 大宗门每宗至少 32 位门人（含 1 宗主、3 长老、6 真传、10 内门、12 外门）
  for (let sIdx = 0; sIdx < SECTS.length; sIdx++) {
    const sect = SECTS[sIdx];
    const baseRealm = SECT_BASE_REALM[sect.id] ?? 0;
    const sectMembers = npcs.filter((n) => n.sectId === sect.id && n.alive);

    // 若老存档已有同宗门人，先确保至少有一个宗主
    if (sectMembers.length > 0 && !sectMembers.some((m) => m.sectRank === 'master')) {
      sectMembers[0].sectRank = 'master';
      sectMembers[0].realmIndex = Math.min(9, Math.max(sectMembers[0].realmIndex, baseRealm + 3));
      sectMembers[0].title = `${sect.name}宗主`;
    }

    let rankCursor = sectMembers.length;
    while (npcs.filter((n) => n.sectId === sect.id).length < MEMBERS_PER_SECT) {
      const rank: SectRank =
        rankCursor < RANK_TEMPLATE.length
          ? RANK_TEMPLATE[rankCursor]
          : 'outer';
      rankCursor++;

      const idx = seq++;
      const gender: '男' | '女' = idx % 2 === 0 ? '女' : '男';
      const name = pickUniqueName(gender, idx);
      const rankRealmOffset =
        rank === 'master' ? 3 : rank === 'elder' ? 2 : rank === 'core' ? 1 : rank === 'inner' ? 1 : 0;
      const realmIndex = Math.min(9, baseRealm + rankRealmOffset);
      const subStage = idx % 3;
      const school = sect.schoolFocus[idx % 2];
      const rankTitleMap: Record<SectRank, string> = {
        none: '散修',
        outer: `${sect.name}外门`,
        inner: `${sect.name}内门`,
        core: `${sect.name}真传`,
        elder: `${sect.name}长老`,
        master: `${sect.name}宗主`,
      };
      // 65% 在本宗驻地，35% 在同州/邻州城镇游历
      const homeTown = TOWN_NODES[sIdx % TOWN_NODES.length];
      const nodeId = rank === 'master' || idx % 3 !== 0 ? sect.nodeId : homeTown;

      npcs.push({
        id: `npc_${idx}`,
        name,
        gender,
        personality: PERSONALITIES[idx % PERSONALITIES.length],
        school,
        realmIndex,
        subStage,
        sectId: sect.id,
        sectRank: rank,
        nodeId,
        affinity: Math.floor(Math.random() * 18),
        relation: '陌生',
        alive: true,
        gold: Math.round(180 * Math.pow(1.85, realmIndex)),
        title: rankTitleMap[rank],
      });
    }
  }

  // 2. 补充江湖散修与隐世散仙，直至总人数达到 360 位
  while (npcs.length < TARGET_NPC_COUNT) {
    const idx = seq++;
    const gender: '男' | '女' = idx % 2 === 0 ? '女' : '男';
    const name = pickUniqueName(gender, idx);
    const realmIndex = Math.min(9, idx % 10);
    npcs.push({
      id: `npc_${idx}`,
      name,
      gender,
      personality: PERSONALITIES[idx % PERSONALITIES.length],
      school: SCHOOLS[idx % SCHOOLS.length],
      realmIndex,
      subStage: idx % 3,
      sectId: null,
      sectRank: 'none',
      nodeId: TOWN_NODES[idx % TOWN_NODES.length],
      affinity: Math.floor(Math.random() * 20),
      relation: '陌生',
      alive: true,
      gold: Math.round(210 * Math.pow(1.85, realmIndex)),
      title: realmIndex >= 7 ? '隐世散仙' : realmIndex >= 4 ? '游方大能' : '江湖散修',
    });
  }

  // 3. 为部分 NPC 之间缔结初始道侣关系网（护短复仇联动）
  const singles = npcs.filter((n) => n.alive && !n.partnerNpcId);
  for (let i = 0; i + 1 < singles.length && i < 80; i += 4) {
    const a = singles[i];
    const b = singles[i + 1];
    a.partnerNpcId = b.id;
    b.partnerNpcId = a.id;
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
