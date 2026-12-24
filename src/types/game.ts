export type Rarity = 'white' | 'green' | 'blue' | 'purple' | 'orange' | 'red';

export type ElementSchool = 'sword' | 'fire' | 'thunder' | 'blade' | 'wind' | 'wood';

export type SkillSlot =
  | 'attack'
  | 'special'
  | 'motion'
  | 'ultimate'
  | 'mind_hp'
  | 'mind_mp'
  | 'mind_atk'
  | 'mind_def';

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
}

export interface SkillAffix {
  label: string;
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
}

export interface SkillItem {
  uid: string;
  templateId: string;
  name: string;
  school: ElementSchool;
  slot: SkillSlot;
  rarity: Rarity;
  realmReq: number; // 0=炼气 .. 9=登仙
  desc: string;
  baseDamage: number;
  cooldown: number;
  mpCost: number;
  affixes: SkillAffix[];
  price: number;
  refineCount?: number;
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
  index: number; // 0..9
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

export type MapNodeType = 'town' | 'spirit_vein' | 'beast_lair' | 'secret_realm' | 'adventure' | 'mountain';

export interface MapNode {
  id: string;
  name: string;
  type: MapNodeType;
  x: number;
  y: number;
  realmLevel: number; // 0..9
  discovered: boolean;
  cleared?: boolean;
  bossId?: string;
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

export interface PlayerStats {
  maxHp: number;
  hp: number;
  maxMp: number;
  mp: number;
  atk: number;
  def: number;
  crit: number;
  moveSpeed: number;
  comprehension: number;
  luck: number;
  aptitude: Record<ElementSchool, number>;
  cdReducePct: number;
  expPct: number;
}

export interface SaveData {
  version: number;
  slotId: number;
  updatedAt: number;
  name: string;
  year: number;
  month: number;
  day: number;
  realmIndex: number; // 0..9 全十境
  subStage: number; // 0..2
  exp: number;
  gold: number;
  daoEssence?: number; // 参悟道韵（分解功法或奇遇获得）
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
  materials: InventoryMaterial[];
  mapNodes: MapNode[];
  currentNodeId: string;
  shop: ShopStock;
  monthlyBuff?: { name: string; expPct?: number; goldPct?: number };
  logs: string[];
}
