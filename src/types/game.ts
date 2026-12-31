export type Rarity = 'white' | 'green' | 'blue' | 'purple' | 'orange' | 'red';

export type ElementSchool =
  | 'sword'
  | 'fire'
  | 'thunder'
  | 'blade'
  | 'wind'
  | 'wood'
  | 'spear'
  | 'fist'
  | 'palm'
  | 'finger'
  | 'water'
  | 'earth';

export type DomainId = 'domain_sword' | 'domain_fire' | 'domain_thunder' | 'domain_water' | 'domain_wood';

export interface DomainDef {
  id: DomainId;
  name: string;
  color: string;
  desc: string;
}

export type SkillSlot =
  | 'attack'
  | 'special'
  | 'motion'
  | 'ultimate'
  | 'mind_hp'
  | 'mind_mp'
  | 'mind_atk'
  | 'mind_def';

export type SectRank = 'none' | 'outer' | 'inner' | 'core' | 'elder' | 'master';

export type NpcPersonality = '仁善' | '狂傲' | '孤僻' | '邪魅' | '护短' | '潇洒';

export type NpcRelation = '陌生' | '好友' | '结义' | '道侣' | '师父' | '仇敌';

export interface SectDef {
  id: string;
  name: string;
  region: string;
  schoolFocus: [ElementSchool, ElementSchool];
  nodeId: string;
  desc: string;
  color: string;
}

export interface SectTask {
  id: string;
  title: string;
  desc: string;
  kind: 'donate_gold' | 'donate_herb' | 'hunt';
  targetId?: string;
  needCount: number;
  progress: number;
  rewardContrib: number;
  rewardGold: number;
  completed: boolean;
}

export interface PlayerSectState {
  sectId: string | null;
  rank: SectRank;
  contribution: number;
  tasks: SectTask[];
  monthTasksRefreshed: number;
  masterDecreeUsedMonth?: number;
}

export interface NpcEntity {
  id: string;
  name: string;
  gender: '男' | '女';
  personality: NpcPersonality;
  school: ElementSchool;
  realmIndex: number;
  subStage: number;
  sectId: string | null;
  sectRank?: SectRank; // 宗门内真实职位：master/elder/core/inner/outer/none
  partnerNpcId?: string; // NPC 之间的道侣 ID（护短复仇联动）
  nodeId: string;
  affinity: number; // -100 .. 100
  relation: NpcRelation;
  alive: boolean;
  gold: number;
  title: string;
}

export interface AuctionLot {
  id: string;
  kind: 'skill' | 'material' | 'artifact';
  name: string;
  rarity: Rarity;
  desc: string;
  basePrice: number;
  skill?: SkillItem;
  materialId?: string;
  materialCount?: number;
  artifact?: ArtifactItem;
  sold?: boolean;
}

export interface InnateTrait {
  id: string;
  name: string;
  rarity: Rarity;
  desc: string;
  effects: {
    hpPct?: number;
    mpPct?: number;
    atkPct?: number;
    defPct?: number;
    crit?: number;
    speedPct?: number;
    comprehension?: number;
    luck?: number;
    swordApt?: number;
    fireApt?: number;
    thunderApt?: number;
    bladeApt?: number;
    windApt?: number;
    woodApt?: number;
    spearApt?: number;
    fistApt?: number;
    palmApt?: number;
    fingerApt?: number;
    waterApt?: number;
    earthApt?: number;
    expPct?: number;
    cdReducePct?: number;
    startGold?: number;
  };
}

export interface DestinyTrait {
  id: string;
  name: string;
  tag: string;
  desc: string;
  reqDestinyId?: string; // 多阶进化前置（如双灵→三灵→四灵）
}

export interface SkillAffix {
  label: string;
  locked?: boolean;
  cdReducePct?: number;
  damagePct?: number;
  extraProj?: number;
  pierce?: number;
  mpRestore?: number;
  critBonus?: number;
  hpBonus?: number;
  mpBonus?: number;
  atkBonus?: number;
  defBonus?: number;
  lifestealPct?: number;
  // 机制形态改变类红/橙词条
  homing?: boolean;
  splitCount?: number;
  freeSpecialChance?: number;
  motionCdOnSpecial?: number;
  summonDmgPct?: number;
  shieldCritBonus?: number;
}

export interface SkillItem {
  uid: string;
  templateId: string;
  name: string;
  school: ElementSchool;
  slot: SkillSlot;
  rarity: Rarity;
  realmReq: number;
  desc: string;
  baseDamage: number;
  cooldown: number;
  mpCost: number;
  affixes: SkillAffix[];
  price: number;
  refineCount?: number;
}

export type ArtifactGrade = 'R' | 'SR' | 'SSR';

export interface ArtifactTemplate {
  id: string;
  name: string;
  grade: ArtifactGrade;
  rarity: Rarity;
  desc: string;
  effectType:
    | 'xuanyuan_sword'
    | 'donghuang_bell'
    | 'lianyao_pot'
    | 'shennong_cauldron'
    | 'haotian_eye'
    | 'huntian_silk'
    | 'fantian_seal'
    | 'dinghai_pearl'
    | 'qingfeng_box'
    | 'juling_gourd'
    | 'xuantie_mirror'
    | 'yinlei_talisman';
  constellations: [string, string, string, string, string, string];
  baseCooldown: number;
  baseAtkPct: number;
  baseHpPct: number;
}

export interface OwnedArtifact {
  id: string;
  level: number; // 1..80
  ascension: number; // 0..3（每20级突破一次）
  constellation: number; // 0..6 命座
  shards: number; // 待点亮的本命器印数量
}

export interface GachaRecord {
  time: number;
  artifactId: string;
  name: string;
  grade: ArtifactGrade;
  isUp?: boolean;
}

export interface GachaState {
  pitySSR: number; // 0..89（74起软保底，90必出SSR）
  pitySR: number; // 0..9（10必出SR+）
  guaranteedUp: boolean; // 大保底标记
  upTargetId: string; // 自选/当期UP的SSR ID
  totalPulls: number;
  history: GachaRecord[];
}

export interface MinigameStats {
  snakeBest: number;
  sudokuCleared: number;
  matchBest: number;
  merge2048Best?: number;
  claimedMilestones: string[];
}

export interface ArtifactItem {
  id: string;
  name: string;
  rarity: Rarity;
  level: number;
  desc: string;
  effectType: 'shield' | 'turret' | 'crit_beam' | 'sword_halo';
  price: number;
}

export interface AlchemyRecipe {
  id: string;
  name: string;
  outputMaterialId: string;
  outputCount: number;
  goldCost: number;
  realmReq: number;
  ingredients: { id: string; count: number }[];
  desc: string;
}

export interface MaterialItem {
  id: string;
  name: string;
  rarity: Rarity;
  category: 'breakthrough' | 'pill' | 'herb' | 'treasure';
  desc: string;
  price: number;
  effect?: {
    hpRestorePct?: number;
    mpRestorePct?: number;
    expGain?: number;
  };
}

export interface InventoryMaterial {
  id: string;
  count: number;
}

export interface RealmDef {
  index: number;
  name: string;
  subNames: [string, string, string];
  maxExp: [number, number, number];
  baseHp: number;
  baseMp: number;
  baseAtk: number;
  baseDef: number;
  breakthroughCost?: {
    materialId: string;
    count: number;
    altMaterialId?: string;
    bossId: string;
  };
  implemented: boolean;
}

export type MapNodeType = 'town' | 'sect' | 'spirit_vein' | 'beast_lair' | 'secret_realm' | 'adventure' | 'mountain';

export interface MapNode {
  id: string;
  name: string;
  type: MapNodeType;
  x: number;
  y: number;
  realmLevel: number;
  discovered: boolean;
  frontier?: number;
  speciesId?: string;
  cleared?: boolean;
  bossId?: string;
  sectId?: string;
  desc: string;
  rewardHint?: string;
}

export interface MonsterTemplate {
  id: string;
  name: string;
  title?: string;
  isBoss: boolean;
  realmLevel: number;
  hp: number;
  atk: number;
  speed: number;
  radius: number;
  color: string;
  accentColor: string;
  behavior:
    | 'chaser'
    | 'ranged'
    | 'charger'
    | 'frontier_lord'
    | 'boss_wuluo'
    | 'boss_dangkang'
    | 'boss_shanhui'
    | 'boss_jiuwei'
    | 'boss_gouchen'
    | 'boss_luwu'
    | 'boss_kunpeng'
    | 'boss_yinglong';
  expReward: number;
  goldReward: number;
  dropMaterialId?: string;
  dropHerbId?: string;
}

export interface AdventureChoice {
  text: string;
  requirement?: {
    minGold?: number;
    minLuck?: number;
    minComprehension?: number;
  };
  outcome: 'reward_good' | 'reward_skill' | 'reward_material' | 'reward_artifact' | 'combat' | 'heal' | 'risk';
  resultText: string;
  goldDelta?: number;
  expDelta?: number;
  hpDeltaPct?: number;
  combatRealm?: number;
}

export interface AdventureEvent {
  id: string;
  title: string;
  desc: string;
  choices: AdventureChoice[];
}

export interface ShopStock {
  monthRefreshed: number;
  skills: SkillItem[];
  materials: { id: string; count: number; price: number }[];
  artifacts?: ArtifactItem[];
}

export type EquipSlot = 'weapon' | 'armor' | 'boots' | 'helm' | 'amulet' | 'ring' | 'offhand' | 'shoulder' | 'wrist' | 'belt' | 'legs' | 'ring2';

export type EquipQuality = 'white' | 'blue' | 'yellow' | 'orange' | 'set' | 'primal' | 'ancient' | 'chaos';

export type EquipSetId =
  | 'set_sword'
  | 'set_fire'
  | 'set_blood'
  | 'set_summon'
  | 'set_frost'
  | 'set_treasure'
  | `path_${ElementSchool}_${1 | 2}`;

export type GemColor = 'ruby' | 'sapphire' | 'emerald' | 'amethyst' | 'diamond';

export type DifficultyLevel = 0 | 1 | 2 | 3 | 4;

export interface GemStack {
  color: GemColor;
  tier: number; // 1..6
  count: number;
}

export interface SocketedGem {
  color: GemColor;
  tier: number; // 1..6
}

export interface EquipAffix {
  label: string;
  hp?: number;
  hpPct?: number;
  atk?: number;
  atkPct?: number;
  def?: number;
  crit?: number;
  critDmgPct?: number;
  speedPct?: number;
  cdReducePct?: number;
  lifestealPct?: number;
  mfPct?: number;
  eliteDmgPct?: number;
  dmgReducePct?: number;
}

export interface EquipItem {
  locked?: boolean;
  temper?: number;
  fixed?: number[];
  id: string;
  name: string;
  slot: EquipSlot;
  quality: EquipQuality;
  realmLevel: number;
  setId?: EquipSetId;
  legendaryKey?: string;
  legendaryDesc?: string;
  baseAtk?: number;
  baseHp?: number;
  baseDef?: number;
  affixes: EquipAffix[];
  maxSockets: number;
  gems: SocketedGem[];
}

export interface PlayerStats {
  maxHp: number;
  hp: number;
  maxMp: number;
  mp: number;
  atk: number;
  def: number;
  crit: number;
  critDmgPct: number;
  moveSpeed: number;
  comprehension: number;
  luck: number;
  aptitude: Record<ElementSchool, number>;
  cdReducePct: number;
  expPct: number;
  lifestealPct: number;
  mfPct: number;
  eliteDmgPct: number;
  dmgReducePct: number;
  chainLightningPct: number;
  thornsPct: number;
  executePct: number;
  dodgePct: number;
  activeSets: Partial<Record<EquipSetId, number>>;
  legendaryEffects: string[];
}

export interface BuildPreset {
  gear: string[];
  skills: string[];
  powers: string[];
  jewels: string[];
}

export interface SaveData {
  filters?: Partial<Record<EquipQuality, 'keep' | 'quiet' | 'salvage'>>;
  presets?: Record<number, BuildPreset>;
  powers?: string[];
  cube?: string[];
  seals?: number;
  riftFloor?: number;
  jewels?: Record<string, number>;
  socketed?: string[];
  dust?: number;
  fruit?: number[];
  fruitXp?: number;
  fruitPoints?: number;
  focusSet?: EquipSetId;
  version: number;
  slotId: number;
  updatedAt: number;
  name: string;
  year: number;
  month: number;
  day: number;
  realmIndex: number;
  subStage: number;
  exp: number;
  gold: number;
  daoEssence?: number;
  breakthroughBonusPct: number;
  innateTraits: InnateTrait[];
  destinies: string[];
  baseAptitude: Record<ElementSchool, number>;
  baseComprehension: number;
  baseLuck: number;
  hpRatio: number;
  mpRatio: number;
  equipped: Partial<Record<SkillSlot, SkillItem>>;
  skillBag: SkillItem[];
  equippedArtifact?: ArtifactItem;
  artifactBag?: ArtifactItem[];
  // 阶段 5 新增：仙缘玉抽卡本命法宝系统
  immortalJade?: number; // 仙缘玉（160玉=1抽，1600玉=十连）
  ownedArtifacts?: OwnedArtifact[];
  artifactLoadout?: (string | null)[]; // 3 个出战切换槽 [主战, 备用1, 备用2]
  activeArtifactSlot?: number; // 当前激活槽位 0..2
  gacha?: GachaState;
  minigames?: MinigameStats;
  equippedDomain?: DomainId;
  // 阶段 6 终局与图鉴扩展
  companionNpcId?: string | null; // 同行助战的道侣/师父/结义 NPC
  towerFloor?: number; // 镇妖仙塔已通关最高层数（0起）
  conqueredSects?: string[]; // 已一统臣服的其他宗门 ID
  defeatedBosses?: string[]; // 已击败的山海经 Boss 图鉴 ID
  claimedAchievements?: string[]; // 已领取的成就 ID
  // 阶段 7 暗黑刷宝流：12 部位仙装、绿装套装、5 色宝石、5 档苦难难度
  equippedGear?: Partial<Record<EquipSlot, EquipItem>>;
  gearBag?: EquipItem[];
  gemBag?: GemStack[];
  forgeIron?: number; // 淬炼玄铁（分解装备获取，用于洗炼词条与装备打孔）
  difficulty?: DifficultyLevel;
  materials: InventoryMaterial[];
  mapNodes: MapNode[];
  currentNodeId: string;
  shop: ShopStock;
  monthlyBuff?: { name: string; expPct?: number; goldPct?: number };
  // 阶段 3 新增：宗门、活 NPC 生态、季度拍卖会
  sect?: PlayerSectState;
  npcs?: NpcEntity[];
  auctionLots?: AuctionLot[];
  auctionMonth?: number;
  logs: string[];
}
