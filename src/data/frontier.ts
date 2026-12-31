import { REALMS } from './realms';
import { MONSTERS } from './monsters';
import type { MonsterTemplate } from '../types/game';

// The sprite sheet has one row per region. Each lair favours its own species.
export const FRONTIERS = [
  {
    name: '沧溟洲', town: '潮生城', vein: '月汐泉', event: '沉舟古市', secret: '归墟海眼',
    land: '碧海群岛', tint: '#8cd9da', particle: '#baf9ff',
    boss: { id: 'boss_abyss_king', name: '归墟章皇', color: '#197da8', skills: ['潮眼连爆', '沧浪回旋'], hint: '海眼依次爆发，随后两圈水刃交错向外扩散。' },
    wildlife: [
      ['shark_guard', '破浪鲨卫', 'charger'],
      ['jade_turtle', '碧甲灵龟', 'chaser'],
      ['coral_giant', '珊瑚石灵', 'chaser'],
      ['pink_jelly', '绯霞水母', 'ranged'],
      ['silver_marlin', '银梭剑鱼', 'charger'],
      ['jade_lobster', '翡翠龙虾', 'chaser'],
      ['aqua_horse', '沧澜海马', 'ranged'],
      ['pearl_shell', '吞月珠蚌', 'ranged'],
      ['thorn_puffer', '玄刺河豚', 'ranged'],
      ['sea_lion', '怒涛海狮', 'charger'],
      ['ink_squid', '紫墨乌贼', 'ranged'],
      ['surf_croc', '裂浪海鳄', 'charger'],
      ['foam_sprite', '凝水灵', 'chaser'],
      ['tide_heron', '望潮鹭', 'ranged'],
      ['reef_stag', '珊瑚灵鹿', 'charger'],
    ],
    species: [
      ['tide_crab', '金钳潮蟹', '断潮礁', 'chaser'],
      ['reef_drake', '碧鳞海蛟', '锁蛟湾', 'charger'],
      ['mist_ray', '逐雾飞鳐', '浮光海', 'ranged'],
    ],
  },
  {
    name: '流沙洲', town: '鸣沙城', vein: '流金沙泉', event: '楼兰遗市', secret: '落日神殿',
    land: '赤沙古道', tint: '#efbb65', particle: '#ffe08c',
    boss: { id: 'boss_sun_lion', name: '曜沙狮皇', color: '#c25a12', skills: ['裂地金芒', '灼日坠星'], hint: '三道沙刃扇形劈落，随后金日坠地迸射火砂。' },
    wildlife: [
      ['sand_cobra', '金环沙蛇', 'ranged'],
      ['dune_fox', '逐沙耳狐', 'charger'],
      ['emerald_beetle', '翠甲圣虫', 'chaser'],
      ['twin_camel', '驼峰山妖', 'chaser'],
      ['rust_hyena', '赤鬃鬣狗', 'charger'],
      ['sand_vulture', '枯骨秃鹫', 'ranged'],
      ['ember_centi', '砂火蜈蚣', 'charger'],
      ['gold_golem', '黄岩灵卫', 'chaser'],
      ['dune_cat', '断齿沙虎', 'charger'],
      ['dust_lizard', '沙鳞巨蜥', 'chaser'],
      ['tomb_guard', '缠布尸将', 'ranged'],
      ['red_worm', '破土巨虫', 'charger'],
      ['black_jackal', '冥沙胡狼', 'charger'],
      ['thorn_cactus', '刺球妖', 'ranged'],
      ['wild_ibex', '踏岩羚', 'chaser'],
    ],
    species: [
      ['sun_scorpion', '赤尾金蝎', '毒砂窟', 'ranged'],
      ['dune_rhino', '铁甲沙犀', '裂岩峡', 'charger'],
      ['sun_falcon', '逐日金隼', '鹰啸崖', 'chaser'],
    ],
  },
  {
    name: '霜华洲', town: '雪照城', vein: '寒玉灵泉', event: '冰封渡口', secret: '长夜冰宫',
    land: '万年冰川', tint: '#b7dcff', particle: '#ffffff',
    boss: { id: 'boss_glacier_wyrm', name: '寒渊龙尊', color: '#286fca', skills: ['十字冰裂', '霜棱齐射'], hint: '交叉冰痕延迟碎裂，随后平行冰枪扫过战场。' },
    wildlife: [
      ['snow_cat', '雾斑雪豹', 'charger'],
      ['tusk_mammoth', '霜原巨象', 'chaser'],
      ['sky_fox', '苍蓝雪狐', 'ranged'],
      ['ice_giant', '寒晶石人', 'chaser'],
      ['snow_stag', '银角灵麋', 'charger'],
      ['moon_hare', '月华雪兔', 'ranged'],
      ['ice_guard', '极地羽卫', 'chaser'],
      ['pale_snake', '冰纹白蛇', 'ranged'],
      ['musk_ox', '寒原麝牛', 'charger'],
      ['river_walrus', '沧牙海象', 'chaser'],
      ['silver_crane', '银翎仙鹤', 'ranged'],
      ['frost_ape', '冰峰猿王', 'chaser'],
      ['white_ermine', '雪影灵貂', 'charger'],
      ['frost_spider', '寒丝冰蛛', 'ranged'],
      ['cold_sprite', '冰魄精魅', 'ranged'],
    ],
    species: [
      ['ice_wolf', '霜牙雪狼', '白牙岭', 'charger'],
      ['frost_bear', '玄冰巨熊', '寒石洞', 'chaser'],
      ['snow_owl', '暮雪灵枭', '飞雪谷', 'ranged'],
    ],
  },
  {
    name: '青萝洲', town: '栖霞城', vein: '万木灵井', event: '古树花市', secret: '幽篁幻境',
    land: '千年灵林', tint: '#81c88a', particle: '#d3ff71',
    boss: { id: 'boss_root_king', name: '万木灵君', color: '#287649', skills: ['荆棘围城', '飞花散种'], hint: '藤根在脚下及四周生长，随后花种从外圈向中心合拢。' },
    wildlife: [
      ['vine_jaw', '噬魂藤', 'chaser'],
      ['jade_frog', '碧玉灵蛙', 'ranged'],
      ['stag_beetle', '铁角锹甲', 'charger'],
      ['red_panda', '赤尾灵狸', 'charger'],
      ['leaf_drake', '翠叶飞龙', 'ranged'],
      ['hornet', '赤针毒蜂', 'charger'],
      ['snap_bloom', '紫牙妖花', 'chaser'],
      ['jade_pangolin', '青鳞穿山甲', 'charger'],
      ['moss_imp', '绿伞山精', 'chaser'],
      ['red_peacock', '丹羽孔雀', 'ranged'],
      ['forest_hog', '黑鬃林豕', 'charger'],
      ['bamboo_golem', '竹节傀儡', 'chaser'],
      ['violet_gecko', '紫斑壁虎', 'ranged'],
      ['gold_cicada', '流金灵蝉', 'ranged'],
      ['garden_turtle', '苔背山龟', 'chaser'],
    ],
    species: [
      ['jade_mantis', '碧刃灵螳', '翠刃林', 'charger'],
      ['red_spore', '赤伞菌妖', '红蕈泽', 'chaser'],
      ['dream_moth', '紫梦妖蛾', '迷蝶涧', 'ranged'],
    ],
  },
] as const;

export const frontierSprites = FRONTIERS.flatMap(f => f.species.map(s => s[0] as string));

// Each additional atlas begins with the regional boss and then its 15 lesser beasts.
export const wildSprites = FRONTIERS.flatMap(f => [f.boss.id, ...f.wildlife.map(s => s[0])] as string[]);

export function frontierBoss(region: number, realm: number): MonsterTemplate {
  const { name, secret, boss } = FRONTIERS[region];
  // Use the existing difficulty and reward curve, including breakthrough materials.
  const baseline = Object.values(MONSTERS).find(m => m.isBoss && m.realmLevel === realm)!;
  return {
    ...baseline, id: boss.id, name: boss.name, title: name + ' · ' + secret,
    behavior: 'frontier_lord', color: boss.color, accentColor: boss.color,
    radius: Math.max(41, baseline.radius),
    dropMaterialId: REALMS[realm].breakthroughCost?.materialId ?? baseline.dropMaterialId,
  };
}

// Reference ordinary monsters at each major realm. Fill missing tiers between
// the existing roaming enemies, independently of elite and difficulty bonuses.
const tiers = [
  // HP, attack, experience, gold
  [110,15,30,23], [270,31,85,60], [490,54,180,120], [1150,98,460,280],
  [2100,165,1150,620], [3500,250,2200,1050], [5800,390,4200,1800],
  [9200,590,8200,3100], [14500,880,16000,5200], [22500,1280,31000,8700],
];

export function frontierPool(region: number, realm: number, focus?: string): MonsterTemplate[] {
  const area = FRONTIERS[region];
  const [hp, atk, expReward, goldReward] = tiers[realm];
  const species = [...area.species.map(([id, name, , kind]) => [id, name, kind] as const), ...area.wildlife];
  const pool = species.map(([id, name, behavior], index): MonsterTemplate => {
    const size = [1, 0.89, 1.1, 0.95, 1.06][index % 5];
    const heavy = behavior === 'chaser';
    const ranged = behavior === 'ranged';
    return {
      id, name, behavior, isBoss: false, realmLevel: realm,
      hp: Math.round(hp * size * (heavy ? 1.18 : ranged ? 0.86 : 1)),
      atk: Math.round(atk * (ranged ? 0.92 : 1)),
      speed: (heavy ? 82 : ranged ? 95 : 106) + realm * 5 - Math.round((size - 1) * 80),
      radius: Math.round((heavy ? 22 : 19) * size), color: area.tint, accentColor: area.particle,
      expReward, goldReward,
      dropHerbId: realm < 2 ? 'herb_qingling' : realm < 4 ? 'herb_chiyan' : 'herb_xingchen',
    };
  });
  const local = pool.find(m => m.id === focus);
  return local ? [...Array<MonsterTemplate>(5).fill(local), ...pool] : pool;
}
