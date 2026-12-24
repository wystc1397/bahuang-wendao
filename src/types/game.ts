export type Rarity = 'white' | 'green' | 'blue' | 'purple' | 'orange' | 'red';

export type ElementSchool = 'sword' | 'fire' | 'thunder';

export type SkillSlot = 'attack' | 'special' | 'motion' | 'ultimate' | 'mind_hp' | 'mind_mp' | 'mind_atk' | 'mind_def';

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
}

export interface SkillItem {
  uid: string;
  templateId: string;
  name: string;
  school: ElementSchool;
  slot: SkillSlot;
  rarity: Rarity;
  realmReq: number; // 0=炼气, 1=筑基, 2=结晶, 3=金丹
  desc: string;
  baseDamage: number; // 倍率或数值
  cooldown: number; // 秒
  mpCost: number;
  affixes: SkillAffix[];
  price: number;
}

export interface MaterialItem {
  id: string;
  name: string;
  rarity: Rarity;
  category: 'breakthrough' | 'pill' | 'treasure';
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
  maxExp: [number, number, number]; // 前/中/后期所需修为
  baseHp: number;
  baseMp: number;
  baseAtk: number;
  baseDef: number;
  breakthroughCost?: {
    materialId: string;
    count: number;
    altMaterialId?: string; // 天道额外材料
    bossId: string;
  };
  implemented: boolean;
}

export type MapNodeType = 'town' | 'spirit_vein' | 'beast_lair' | 'secret_realm' | 'adventure' | 'mountain';

export interface MapNode {
  id: string;
  name: string;
  type: MapNodeType;
  x: number; // 世界坐标 0..1600
  y: number; // 世界坐标 0..1000
  realmLevel: number; // 0..3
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
  behavior: 'chaser' | 'ranged' | 'charger' | 'boss_wuluo' | 'boss_dangkang' | 'boss_shanhui';
  expReward: number;
  goldReward: number;
  dropMaterialId?: string;
}

export interface AdventureChoice {
  text: string;
  requirement?: {
    minGold?: number;
    minLuck?: number;
    minComprehension?: number;
  };
  outcome: 'reward_good' | 'reward_skill' | 'reward_material' | 'combat' | 'heal' | 'risk';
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
}

export interface PlayerStats {
  maxHp: number;
  hp: number;
  maxMp: number;
  mp: number;
  atk: number;
  def: number;
  crit: number; // 0..100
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
  realmIndex: number; // 0=炼气, 1=筑基, 2=结晶, 3=金丹
  subStage: number; // 0=前期, 1=中期, 2=后期
  exp: number;
  gold: number; // 灵石
  breakthroughBonusPct: number; // 天道/地道/一品金丹累计加成
  innateTraits: InnateTrait[];
  destinies: string[]; // DestinyTrait id list
  baseAptitude: Record<ElementSchool, number>;
  baseComprehension: number;
  baseLuck: number;
  hpRatio: number;
  mpRatio: number;
  equipped: Partial<Record<SkillSlot, SkillItem>>;
  skillBag: SkillItem[];
  materials: InventoryMaterial[];
  mapNodes: MapNode[];
  currentNodeId: string;
  shop: ShopStock;
  monthlyBuff?: { name: string; expPct?: number; goldPct?: number };
  logs: string[];
}
