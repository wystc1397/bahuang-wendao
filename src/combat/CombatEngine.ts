import { jewelPower, lootRule, realms, Rift } from '../core/Progression';
import { drawMandala, drawSpell, SpellEffects } from '../art/Spells';
import { Actor, Cultivator, DEATH_TIME, drawActor, Motion } from '../art/Actors';
import { paintArena } from '../art/Scenery';
import { drawHeroSprite, drawMonsterSprite, monsterSize } from '../art/Sprites';
import { AudioEngine } from '../core/AudioEngine';
import { computePlayerStats, getMaterialCount } from '../core/GameState';
import {
  DIFFICULTY_TIERS,
  EQUIP_QUALITY_META,
  GEM_DEFS,
  GEM_TIER_NAMES,
  rollEquipmentDrop,
  rollGemDrop,
} from '../data/equipment';
import { getArtifactTemplate } from '../data/gachaArtifacts';
import { FRONTIERS, frontierBoss, frontierPool } from '../data/frontier';
import { getMonstersForRealm, MONSTERS } from '../data/monsters';
import { DOMAINS, REALMS, SCHOOL_LABEL } from '../data/realms';
import { rollRandomSkill } from '../data/skills';
import {
  DifficultyLevel,
  DomainId,
  ElementSchool,
  EquipItem,
  GemColor,
  MonsterTemplate,
  PlayerStats,
  SaveData,
  SkillItem,
} from '../types/game';

export interface CombatConfig {
  rift?: Rift;
  frontier?: number;
  speciesId?: string;
  realmLevel: number;
  bossId?: string;
  finalBossId?: string;
  totalStages?: number;
  waveCount?: number;
  title: string;
  duelNpc?: Cultivator & {
    id: string;
    name: string;
    title: string;
    realmIndex: number;
    lethal: boolean;
    seizeRank?: 'elder' | 'master';
  };
  sectWar?: {
    targetSectId: string;
    targetSectName: string;
    enemies: (Cultivator & { name: string; title: string; realmIndex: number; isMaster: boolean })[];
    allies: (Cultivator & { name: string; realmIndex: number })[];
  };
  towerFloor?: number;
  difficulty?: DifficultyLevel;
  tribulation?: {
    nextRealmName: string;
    qualityLabel: string;
    bonusPct: number;
  };
}

export interface CombatResult {
  damage: number;
  duration: number;
  kills: number;
  seals: number;
  peak: number;
  victory: boolean;
  hpRatio: number;
  mpRatio: number;
  expGained: number;
  goldGained: number;
  droppedMaterials: { id: string; count: number }[];
  droppedSkill?: SkillItem;
  droppedGear: EquipItem[];
  droppedGems: { color: GemColor; tier: number }[];
  maxCombo: number;
  difficultyLevel: DifficultyLevel;
  defeatedBossIds: string[];
  usedHpPills: number;
  usedMpPills: number;
}

export interface CombatHudSnapshot {
  hp: number;
  maxHp: number;
  shield: number;
  mp: number;
  maxMp: number;
  cdAttack: number;
  cdSpecial: number;
  cdMotion: number;
  cdUltimate: number;
  cdDomain: number;
  domainActive: boolean;
  domainName?: string;
  activeArtifactName?: string;
  canSwitchArtifact: boolean;
  ultCharge: number;
  ultNeed: number;
  ultReady: boolean;
  hpPills: number;
  mpPills: number;
  autoAttack: boolean;
  bossName?: string;
  bossTitle?: string;
  bossHp?: number;
  bossMaxHp?: number;
  waveText: string;
  portalReady: boolean;
  portalLabel?: string;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  fromPlayer: boolean;
  color: string;
  life: number;
  pierce: number;
  hitIds: Set<number>;
  school?: ElementSchool;
  homing?: boolean;
  explodeRadius?: number;
  chainCount?: number;
  critBonus?: number;
  mpRestore?: number;
  lifestealPct?: number;
  splitCount?: number;
  applyStatus?: 'bleed' | 'burn' | 'shock' | 'poison' | 'armor_break' | 'chill' | 'internal';
  isSword?: boolean;
  isBlade?: boolean;
  isTornado?: boolean;
  isSpecialDetonate?: boolean;
}

interface MinionEntity {
  motion: Motion;
  x: number;
  y: number;
  life: number;
  fireCd: number;
  damage: number;
  radius: number;
  kind?: 'wood' | 'earth' | 'ghost';
}

type EliteAffix = 'swift' | 'molten' | 'arcane' | 'shield' | 'split' | 'vamp';

const ELITE_AFFIX_LABEL: Record<EliteAffix, string> = {
  swift: '迅捷',
  molten: '熔火',
  arcane: '奥术',
  shield: '护盾',
  split: '分身',
  vamp: '吸血',
};

interface GroundDrop {
  id: number;
  kind: 'gear' | 'gem' | 'gold';
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  color: string;
  beamHeight: number;
  label: string;
  gear?: EquipItem;
  gem?: { color: GemColor; tier: number };
  goldAmount?: number;
  age: number;
}

interface EnemyEntity {
  actor: Actor;
  motion: Motion;
  id: number;
  tpl: MonsterTemplate;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  eliteTier?: 'normal' | 'blue' | 'gold';
  eliteAffixes?: EliteAffix[];
  shieldActiveTimer?: number;
  shieldCooldown?: number;
  moltenTick?: number;
  didSplit?: boolean;
  bleedStacks: number;
  bleedTimer: number;
  burnStacks: number;
  burnTimer: number;
  burnTick: number;
  poisonStacks: number;
  poisonTimer: number;
  poisonTick: number;
  armorBreakStacks: number;
  armorBreakTimer: number;
  chillTimer: number;
  internalStacks: number;
  hitFlash: number;
  aiTimer: number;
  aiPhase: number;
  charging?: { tx: number; ty: number; timer: number };
}

interface Telegraph {
  color?: string;
  owner?: number;
  kind: 'circle' | 'line';
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  radius: number;
  duration: number;
  elapsed: number;
  onTrigger: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  size: number;
  life: number;
}

interface DelayedBlade {
  x: number;
  y: number;
  delay: number;
  damage: number;
  color: string;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface LightningBolt {
  points: { x: number; y: number }[];
  color: string;
  width: number;
  life: number;
  maxLife: number;
}

interface ArtifactVfx {
  kind: string;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

interface AllyEntity extends Cultivator {
  name: string;
  motion: Motion;
  x: number;
  y: number;
  atk: number;
  fireCd: number;
  healCd: number;
}

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

const ARENA_W = 2400;
const ARENA_H = 1560;

export class CombatEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private save: SaveData;
  private stats: PlayerStats;
  private config: CombatConfig;
  private onHudUpdate: (hud: CombatHudSnapshot) => void;
  private onFinish: (result: CombatResult) => void;

  private px = ARENA_W / 2;
  private py = ARENA_H / 2 + 160;
  private aimAngle = -Math.PI / 2;
  private hp: number;
  private shield = 0;
  private mp: number;
  private invulnTimer = 0;
  private hitFlash = 0;
  private shakeTimer = 0;
  private shakeAmp = 0;

  private cdAttack = 0;
  private cdSpecial = 0;
  private cdMotion = 0;
  private cdUltimate = 0;
  private cdDomain = 0;
  private domainActiveTimer = 0;
  private domainTickTimer = 0;
  private ultCharge = 0;
  private readonly ultNeed = 8;
  private ultActiveTimer = 0;
  private ultTickTimer = 0;
  private ultSchool: ElementSchool = 'sword';

  private hpPills: number;
  private mpPills: number;
  private usedHpPills = 0;
  private usedMpPills = 0;
  private pillCd = 0;

  private manaRainUsed = false;
  private shieldSpiritUsed = false;
  private critCounter = 0;
  private killingIntentTimer = 0;
  private starArrayTimer = 0;
  private starArrayTick = 0;
  private xiaoliTimer = 0.8;
  private swordSpiritTimer = 1.6;
  private artifactTimer = 1.8;
  private activeSlotIdx = 0;
  private switchArtCd = 0;

  private enemies: EnemyEntity[] = [];
  private allies: AllyEntity[] = [];
  private minions: MinionEntity[] = [];
  private projectiles: Projectile[] = [];
  private telegraphs: Telegraph[] = [];
  private particles: Particle[] = [];
  private ambientParticles: AmbientParticle[] = [];
  private texts: FloatingText[] = [];
  private delayedBlades: DelayedBlade[] = [];
  private trailPoints: { x: number; y: number; life: number }[] = [];
  private shockwaves: Shockwave[] = [];
  private lightningBolts: LightningBolt[] = [];
  private artifactVfx: ArtifactVfx[] = [];
  private ultBanner: { text: string; color: string; life: number; maxLife: number } | null = null;
  private tribulationLightningTimer = 1.4;
  private defeatedBossIds: string[] = [];

  // 阶段 7：暗黑刷宝流状态（地面爆装光柱、连杀、套装与传奇触发计时器）
  private groundDrops: GroundDrop[] = [];
  private collectedGear: EquipItem[] = [];
  private collectedGems: { color: GemColor; tier: number }[] = [];
  private nextDropId = 1;
  private massacreCombo = 0;
  private massacreTimer = 0;
  private maxCombo = 0;
  private goldenFrenzyTimer = 0;
  private bloodWaveCounter = 0;
  private frostNovaTimer = 3.5;
  private summonSetTimer = 2.2;
  private meteorWalkTimer = 2.2;
  private swordRainCd = 0;

  private nextEnemyId = 1;
  private currentWave = 1;
  private totalWaves: number;
  private stageIndex = 1;
  private totalStages = 1;
  private nextStagePortal: { x: number; y: number; radius: number } | null = null;
  private expEarned = 0;
  private goldEarned = 0;
  private droppedMaterials: { id: string; count: number }[] = [];
  private finished = false;
  private readonly motion = new Motion();
  private readonly spellEffects = new SpellEffects();
  private elapsed = 0;
  private damage = 0;
  private peak = 0;
  private kills = 0;
  private seals = 0;
  private lastStep = -10;
  private nextProc: Partial<Record<ElementSchool,number>> = {};
  private stepProcs = new Set<ElementSchool>();
  private pathHits: Partial<Record<ElementSchool, number>> = {};
  private revived = false;
  private hazard = 2;
  private waveSize = 0;
  private riftZones: {x:number;y:number;spring:boolean}[]=[];
  private zoneTick = 0;
  private gems: Record<string, number> = {};
  private recordHit(target: EnemyEntity, amount: number) {
    const hit = Math.min(Math.max(target.hp,0),amount);
    this.damage += hit;
    this.peak = Math.max(this.peak,hit);
    target.hp -= amount;
  }
  private fallen: { enemy: EnemyEntity; age: number }[] = [];
  private ending?: { result: CombatResult; age: number };
  private paused = false;
  private destroyed = false;
  private rafId = 0;
  private lastTs = 0;
  private hudSyncTimer = 0;

  private keys = new Set<string>();
  private mouseWorldX = ARENA_W / 2;
  private mouseWorldY = ARENA_H / 2;
  private useMouseAim = false;
  private holdingAttack = false;
  public autoAttack = false;

  private joyPointerId: number | null = null;
  private joyOriginX = 0;
  private joyOriginY = 0;
  private joyCurX = 0;
  private joyCurY = 0;
  private joyVx = 0;
  private joyVy = 0;

  constructor(
    canvas: HTMLCanvasElement,
    save: SaveData,
    config: CombatConfig,
    onHudUpdate: (hud: CombatHudSnapshot) => void,
    onFinish: (result: CombatResult) => void
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.save = save;
    this.stats = computePlayerStats(save);
    this.config = config;
    for (const key of save.socketed ?? []) this.gems[key] = jewelPower(save,key);
    this.onHudUpdate = onHudUpdate;
    this.onFinish = onFinish;

    this.hp = this.stats.hp;
    this.mp = this.stats.mp;
    if (this.stats.legendaryEffects.includes('leg_barrier')) this.addShield(this.stats.maxHp*0.3);
    this.hpPills = getMaterialCount(save, 'pill_hp_1');
    this.mpPills = getMaterialCount(save, 'pill_mp_1');
    this.activeSlotIdx = save.activeArtifactSlot || 0;
    this.totalStages =
      config.duelNpc || config.sectWar || config.towerFloor || config.tribulation
        ? 1
        : Math.max(1, config.totalStages || 1);
    this.stageIndex = 1;
    this.totalWaves =
      config.duelNpc || config.sectWar || config.towerFloor || config.tribulation
        ? 1
        : this.totalStages > 1
        ? 2
        : config.bossId
        ? 1
        : config.waveCount || 2;

    this.initAmbientParticles();
    this.spawnAllies();
    this.resize();
    this.bindInputs();
    this.spawnWave();
    AudioEngine.setBgmMode('combat');
    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  private getRegionTheme() {
    if (this.config.tribulation) {
      return { outer: '#221d2b', floor: '#2f283b', border: 'rgba(184,148,255,0.45)', particle: '#c7b8ff', vy: 32 };
    }
    if (this.config.frontier !== undefined) {
      const { tint, particle } = FRONTIERS[this.config.frontier];
      return { outer: '#252a34', floor: tint, border: '#61513a', particle, vy: 18 };
    }
    const r = this.config.realmLevel;
    if (r <= 1) {
      // 永宁州：青林竹叶
      return { outer: '#e7e2d1', floor: '#f5efe1', border: 'rgba(46,139,125,0.35)', particle: '#3e997a', vy: 22 };
    }
    if (r <= 2) {
      // 华封州：赤炎火星
      return { outer: '#e8d7c5', floor: '#f6ead9', border: 'rgba(201,76,40,0.38)', particle: '#e86833', vy: -26 };
    }
    if (r <= 4) {
      // 云陌州：紫霄雷泽
      return { outer: '#dfdce8', floor: '#efecf7', border: 'rgba(107,76,230,0.35)', particle: '#8c6ef5', vy: -14 };
    }
    if (r <= 6) {
      // 慕仙洲：云端仙宫
      return { outer: '#e3e8eb', floor: '#f4f7f9', border: 'rgba(45,111,168,0.35)', particle: '#d4a63f', vy: -10 };
    }
    // 赤幽州：赤幽血渊
    return { outer: '#d6c7c4', floor: '#ece0dd', border: 'rgba(158,31,31,0.45)', particle: '#c9922b', vy: -18 };
  }

  private initAmbientParticles(): void {
    this.ambientParticles = Array.from({ length: 76 }, () => ({
      x: Math.random() * ARENA_W,
      y: Math.random() * ARENA_H,
      vx: (Math.random() - 0.5) * 26,
      vy: 0,
      size: 2 + Math.random() * 3.5,
      alpha: 0.25 + Math.random() * 0.45,
    }));
  }

  public enterNextStage(): void {
    if (!this.nextStagePortal || this.finished) return;
    this.nextStagePortal = null;
    this.stageIndex++;
    if (this.config.rift?.event === 0) this.hp = Math.min(this.stats.maxHp,this.hp+this.stats.maxHp*0.3);
    this.fallen = [];
    this.currentWave = 1;
    const isFinalBossStage = this.stageIndex === this.totalStages;
    this.totalWaves = isFinalBossStage ? 1 : 2;
    this.projectiles = [];
    this.telegraphs = [];
    this.px = ARENA_W / 2;
    this.py = ARENA_H / 2 + 180;
    this.spawnShockwave(this.px, this.py, 220, '#2de37e', 0.45);
    AudioEngine.playBreakthrough();
    this.ultBanner = {
      text: isFinalBossStage
        ? `第 ${this.stageIndex}/${this.totalStages} 关 · 终极妖王 Boss 降临！`
        : `第 ${this.stageIndex}/${this.totalStages} 关 · 妖潮深处！`,
      color: isFinalBossStage ? '#b83b2a' : '#2d6a5b',
      life: 1.6,
      maxLife: 1.6,
    };
    this.spawnWave();
    this.pushHud();
  }

  private spawnAllies(): void {
    // 1. 同行助战道侣/师父（渡劫战单人渡劫不带队友）
    if (!this.config.tribulation && this.save.companionNpcId) {
      const comp = this.save.npcs?.find((n) => n.id === this.save.companionNpcId && n.alive);
      if (comp) {
        const r = REALMS[comp.realmIndex] || REALMS[0];
        this.allies.push({
          name: `${comp.relation}·${comp.name}`,
          school: comp.school,
          gender: comp.gender,
          motion: new Motion(),
          x: this.px - 65,
          y: this.py + 10,
          atk: Math.max(this.stats.atk * 0.55, r.baseAtk * 0.9),
          fireCd: 0.6,
          healCd: 6.5,
        });
      }
    }
    // 2. 宗门大战同门精英 AI（3位）
    if (this.config.sectWar) {
      this.config.sectWar.allies.forEach((al, idx) => {
        const r = REALMS[al.realmIndex] || REALMS[0];
        this.allies.push({
          name: al.name,
          school: al.school,
          gender: al.gender,
          motion: new Motion(),
          x: this.px + (idx - 1) * 95,
          y: this.py + 45,
          atk: Math.max(this.stats.atk * 0.45, r.baseAtk * 0.8),
          fireCd: 0.5 + idx * 0.25,
          healCd: 999,
        });
      });
    }
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public setHoldingAttack(holding: boolean): void {
    this.holdingAttack = holding;
  }

  public toggleAutoAttack(): boolean {
    this.autoAttack = !this.autoAttack;
    this.pushHud();
    return this.autoAttack;
  }

  public retreat(): void {
    if (this.finished) return;
    this.finishCombat(false);
  }

  private consumeResource(mpCost: number): boolean {
    if (this.mp >= mpCost) {
      this.mp -= mpCost;
      return true;
    }
    // 血灵入门：灵力不足时以血代蓝
    if (this.hasDestiny('destiny_blood_mana') && this.hp > this.stats.maxHp * 0.12) {
      const hpCost = Math.max(8, Math.round(this.stats.maxHp * 0.04));
      this.hp = Math.max(1, this.hp - hpCost);
      this.mp = 0;
      this.spawnText(this.px, this.py - 32, `血灵 -${hpCost}`, '#b83b2a', 12);
      return true;
    }
    this.spawnText(this.px, this.py - 28, '灵力不足', '#2d6fa8', 13);
    return false;
  }

  public switchArtifact(): void {
    if (this.paused || this.finished || this.switchArtCd > 0) return;
    const loadout = this.save.artifactLoadout || [];
    const filled = loadout
      .map((id, idx) => ({ id, idx }))
      .filter((x) => Boolean(x.id));
    if (filled.length <= 1) return;
    const curPos = filled.findIndex((x) => x.idx === this.activeSlotIdx);
    const next = filled[(curPos + 1) % filled.length];
    this.activeSlotIdx = next.idx;
    this.save.activeArtifactSlot = next.idx;
    this.switchArtCd = 1.5;
    this.artifactTimer = Math.min(this.artifactTimer, 0.4);
    const tpl = next.id ? getArtifactTemplate(next.id) : undefined;
    AudioEngine.playClick();
    this.spawnShockwave(this.px, this.py, 75, '#c9922b', 0.25);
    this.spawnText(this.px, this.py - 38, `切宝 · ${tpl?.name || '法宝'}!`, '#c9922b', 15);
    this.pushHud();
  }

  public triggerDomain(): void {
    if (this.paused || this.finished) return;
    const domId = this.save.equippedDomain;
    if (!domId || this.cdDomain > 0) return;
    const def = DOMAINS.find((d) => d.id === domId);
    if (!def) return;
    this.cdDomain = 24;
    this.domainActiveTimer = 10;
    this.domainTickTimer = 0.2;
    AudioEngine.playUltimate();
    this.shake(0.3, 6);
    this.spawnShockwave(this.px, this.py, 260, '#c9922b', 0.5);
    this.ultBanner = { text: `法则领域 · ${def.name}`, color: '#c9922b', life: 1.5, maxLife: 1.5 };
    if (domId === 'domain_wood') {
      for (let i = 0; i < 3; i++) {
        const a = (Math.PI * 2 * i) / 3;
        this.spawnMinion(this.px + Math.cos(a) * 55, this.py + Math.sin(a) * 55, this.stats.atk * 1.1, 12, 'wood');
      }
    }
  }

  private getMindSpecialEffects() {
    let summonDmgPct = 0;
    let shieldCritBonus = 0;
    let motionCdOnSpecial = 0;
    const mindSlots = ['mind_hp', 'mind_mp', 'mind_atk', 'mind_def'] as const;
    for (const s of mindSlots) {
      const sk = this.save.equipped[s];
      if (!sk) continue;
      for (const a of sk.affixes) {
        if (a.summonDmgPct) summonDmgPct += a.summonDmgPct;
        if (a.shieldCritBonus) shieldCritBonus += a.shieldCritBonus;
        if (a.motionCdOnSpecial) motionCdOnSpecial += a.motionCdOnSpecial;
      }
    }
    return { summonDmgPct, shieldCritBonus, motionCdOnSpecial };
  }

  public triggerSpecial(): void {
    if (this.paused || this.finished) return;
    const sk = this.save.equipped.special;
    if (!sk || this.cdSpecial > 0) return;
    if (!this.consumeResource(sk.mpCost)) return;
    this.cdSpecial = this.calcCooldown(sk);
    this.castSpecial(sk);
    if (this.stats.legendaryEffects.includes('leg_swarm')) this.spawnMinion(this.px,this.py,this.stats.atk,8,'ghost');

    // 【焚天炎帝套】6件：释放绝技额外召唤 3 颗焚天陨星轰炸全场
    if ((this.stats.activeSets.set_fire || 0) >= 6 && this.enemies.length > 0) {
      for (let k = 0; k < 3; k++) {
        const target = this.enemies[Math.floor(Math.random() * this.enemies.length)];
        if (!target) continue;
        const tx = target.x + (Math.random() - 0.5) * 50;
        const ty = target.y + (Math.random() - 0.5) * 50;
        this.spawnBurst(tx, ty, '#ff6a2b', 20);
        this.spawnShockwave(tx, ty, 115, '#ff8a2b', 0.36);
        for (const e of [...this.enemies]) {
          if (Math.hypot(e.x - tx, e.y - ty) <= 115) {
            this.damageEnemy(e, this.stats.atk * 1.65, 'fire', 18);
          }
        }
      }
      this.spawnText(this.px, this.py - 46, '焚天陨星 ×3!', '#ff6a2b', 15);
    }

    // 心法词条：释放绝技缩减身法冷却
    const mindEff = this.getMindSpecialEffects();
    if (mindEff.motionCdOnSpecial > 0 && this.cdMotion > 0) {
      this.cdMotion = Math.max(0, this.cdMotion * (1 - mindEff.motionCdOnSpecial));
    }

    // 双灵/三灵/四灵共生阶梯连发
    const multiChance = this.hasDestiny('destiny_quad_cast')
      ? 0.75
      : this.hasDestiny('destiny_triple_cast')
      ? 0.55
      : this.hasDestiny('destiny_double_cast')
      ? 0.3
      : 0;
    if (multiChance > 0 && Math.random() < multiChance) {
      const extraTimes = this.hasDestiny('destiny_quad_cast') ? 3 : this.hasDestiny('destiny_triple_cast') ? 2 : 1;
      const label = extraTimes === 3 ? '四灵共生!' : extraTimes === 2 ? '三灵共生!' : '双灵共生!';
      this.spawnText(this.px, this.py - 46, label, '#c9922b', 15);
      for (let t = 1; t <= extraTimes; t++) {
        setTimeout(() => {
          if (!this.destroyed && !this.finished) this.castSpecial(sk);
        }, t * 180);
      }
    }
  }

  public triggerMotion(): void {
    if (this.paused || this.finished) return;
    const sk = this.save.equipped.motion;
    if (!sk || this.cdMotion > 0) return;
    if (!this.consumeResource(sk.mpCost)) return;
    let cd = this.calcCooldown(sk);
    if (this.hasDestiny('destiny_swift_step')) cd *= 0.8;
    if (Object.entries(this.stats.activeSets).some(([id,n])=>id.endsWith('_2') && n >= 4)) {
      cd *= 0.65;
      this.addShield(this.stats.maxHp * 0.12);
    }
    this.lastStep = this.elapsed;
    this.stepProcs.clear();
    this.cdMotion = cd;
    this.castMotion(sk);
    if (this.stats.legendaryEffects.includes('leg_escape')) this.invulnTimer=Math.max(this.invulnTimer,1.2);

    // 【太虚剑仙套】4件：施放身法立即召唤 6 柄巡航追踪飞剑
    if ((this.stats.activeSets.set_sword || 0) >= 4) {
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        this.projectiles.push({
          x: this.px + Math.cos(a) * 24,
          y: this.py + Math.sin(a) * 24,
          vx: Math.cos(a) * 560,
          vy: Math.sin(a) * 560,
          radius: 9,
          damage: this.stats.atk * 1.15,
          fromPlayer: true,
          color: '#2de37e',
          life: 1.5,
          pierce: 2,
          hitIds: new Set(),
          school: 'sword',
          homing: true,
          isSword: true,
        });
      }
      this.spawnText(this.px, this.py - 40, '太虚剑阵 ×6!', '#2de37e', 14);
    }
  }

  public triggerUltimate(): void {
    if (this.paused || this.finished) return;
    const sk = this.save.equipped.ultimate;
    if (!sk || this.cdUltimate > 0) return;
    const mastery = this.hasDestiny('destiny_mastery');
    if (!mastery && this.ultCharge < this.ultNeed) {
      this.spawnText(this.px, this.py - 30, `神通充能 ${this.ultCharge}/${this.ultNeed}`, '#c9922b', 13);
      return;
    }
    if (!this.consumeResource(sk.mpCost)) return;
    this.motion.attack(this.aimAngle);
    this.ultCharge = 0;
    this.cdUltimate = this.calcCooldown(sk);
    this.ultSchool = sk.school;
    this.ultActiveTimer = 4.0;
    this.ultTickTimer = 0.05;
    this.invulnTimer = Math.max(this.invulnTimer, 0.75);
    AudioEngine.playUltimate();
    this.shake(0.35, 7);
    this.spawnShockwave(this.px, this.py, 220, '#c9922b', 0.45);
    this.ultBanner = { text: `神通 · ${sk.name}`, color: '#b83b2a', life: 1.35, maxLife: 1.35 };
    this.spawnText(this.px, this.py - 45, `神通 · ${sk.name}!`, '#b83b2a', 20);

    if (sk.school === 'wood') {
      const m = this.calcSkillMetrics(sk);
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI / 2) * i;
        this.spawnMinion(this.px + Math.cos(a) * 55, this.py + Math.sin(a) * 55, m.damage * 0.75, 12, 'wood');
      }
    } else if (sk.school === 'fist' || sk.school === 'earth') {
      this.addShield(Math.round(this.stats.maxHp * 0.35));
    }

    if (this.hasDestiny('destiny_star_array')) {
      this.starArrayTimer = 6.5;
      this.starArrayTick = 0.2;
      this.spawnText(this.px, this.py - 68, '星耀尘寰 · 星阵展开!', '#c9922b', 15);
    }

    const multiChance = this.hasDestiny('destiny_quad_cast')
      ? 0.7
      : this.hasDestiny('destiny_triple_cast')
      ? 0.5
      : this.hasDestiny('destiny_double_cast')
      ? 0.3
      : 0;
    if (multiChance > 0 && Math.random() < multiChance) {
      this.ultActiveTimer += this.hasDestiny('destiny_quad_cast') ? 4.0 : 2.2;
      this.spawnText(this.px, this.py - 84, '灵光共生 · 神通延展!', '#c9922b', 15);
    }
  }

  private addShield(amount: number): void {
    this.shield = Math.min(this.stats.maxHp, this.shield + Math.max(0, Math.round(amount)));
  }

  public useHpPill(): void {
    if (this.paused || this.finished || this.pillCd > 0 || this.hpPills <= 0) return;
    if (this.hp >= this.stats.maxHp) return;
    this.hpPills--;
    this.usedHpPills++;
    this.pillCd = 1.5;
    const heal = Math.round(this.stats.maxHp * 0.4);
    this.hp = Math.min(this.stats.maxHp, this.hp + heal);
    AudioEngine.playClick();
    this.spawnText(this.px, this.py - 30, `+${heal} 体力`, '#2d8659', 15);
    this.spawnBurst(this.px, this.py, '#2d8659', 12);
    this.pushHud();
  }

  public useMpPill(): void {
    if (this.paused || this.finished || this.pillCd > 0 || this.mpPills <= 0) return;
    if (this.mp >= this.stats.maxMp) return;
    this.mpPills--;
    this.usedMpPills++;
    this.pillCd = 1.5;
    const rec = Math.round(this.stats.maxMp * 0.5);
    this.mp = Math.min(this.stats.maxMp, this.mp + rec);
    AudioEngine.playClick();
    this.spawnText(this.px, this.py - 30, `+${rec} 灵力`, '#2d6fa8', 15);
    this.spawnBurst(this.px, this.py, '#2d6fa8', 12);
    this.pushHud();
  }

  private hasDestiny(id: string): boolean {
    return this.save.destinies.includes(id);
  }

  private calcCooldown(sk: SkillItem): number {
    let reduce = this.stats.cdReducePct;
    sk.affixes.forEach((a) => {
      if (a.cdReducePct) reduce += a.cdReducePct;
    });
    if (sk.slot === 'attack' && this.hasDestiny('destiny_wufa')) {
      reduce += 28;
      if (this.hasDestiny('destiny_wufa_adv')) reduce += 22;
    }
    if (this.domainActiveTimer > 0 && this.save.equippedDomain === 'domain_sword') {
      reduce += 45;
    }
    return Math.max(0.11, sk.cooldown * (1 - Math.min(76, reduce) / 100));
  }

  private calcSkillMetrics(sk: SkillItem) {
    let dmgPct = 0;
    let extraProj = 0;
    let pierce = this.hasDestiny('destiny_pierce_heaven') ? 2 : 0;
    if ((this.stats.activeSets.set_sword || 0) >= 2) pierce += 2;
    if (
      (sk.slot === 'attack' || sk.slot === 'special') &&
      this.stats.legendaryEffects.includes('leg_multishot')
    ) {
      extraProj += 2;
    }
    let mpRestore = 0;
    let critBonus = 0;
    let lifestealPct = 0;
    let homing = false;
    let splitCount = 0;
    let freeSpecialChance = 0;
    for (const a of sk.affixes) {
      if (a.damagePct) dmgPct += a.damagePct;
      if (a.extraProj) extraProj += a.extraProj;
      if (a.pierce) pierce += a.pierce;
      if (a.mpRestore) mpRestore += a.mpRestore;
      if (a.critBonus) critBonus += a.critBonus;
      if (a.lifestealPct) lifestealPct += a.lifestealPct;
      if (a.homing) homing = true;
      if (a.splitCount) splitCount += a.splitCount;
      if (a.freeSpecialChance) freeSpecialChance += a.freeSpecialChance;
    }
    const mindEff = this.getMindSpecialEffects();
    if (mindEff.summonDmgPct > 0 && this.minions.length > 0) {
      dmgPct += mindEff.summonDmgPct * this.minions.length;
    }
    if (mindEff.shieldCritBonus > 0 && this.shield > 0) {
      critBonus += mindEff.shieldCritBonus;
    }
    let atk = this.stats.atk;
    if (this.hasDestiny('destiny_berserk') && this.hp < this.stats.maxHp * 0.45) {
      atk *= 1.3;
    }
    if (this.domainActiveTimer > 0 && this.save.equippedDomain === 'domain_fire') {
      atk *= 1.45;
    }
    if (this.killingIntentTimer > 0) {
      atk *= 1.25;
      critBonus += 100;
    }
    if (sk.school === 'blade') {
      const missingRatio = 1 - this.hp / this.stats.maxHp;
      atk *= 1 + missingRatio * 0.65;
    }
    // 【修罗血魔套】4件：血越低增伤与暴击越高（最高 +100% 伤害 / +25% 暴击）
    if ((this.stats.activeSets.set_blood || 0) >= 4) {
      const miss = Math.max(0, 1 - this.hp / this.stats.maxHp);
      atk *= 1 + miss * 1.0;
      critBonus += Math.round(miss * 25);
    }
    // 【九幽万灵套】6件：每存在 1 只召唤物全队伤害 +22%
    if ((this.stats.activeSets.set_summon || 0) >= 6 && this.minions.length > 0) {
      atk *= 1 + Math.min(8, this.minions.length) * 0.22;
    }
    // 传奇特效【嗜血】：血量高于 75% 攻击+20%、暴击+20%
    if (
      this.stats.legendaryEffects.includes('leg_vamp_frenzy') &&
      this.hp >= this.stats.maxHp * 0.75
    ) {
      atk *= 1.2;
      critBonus += 20;
    }
    // 【天命聚宝套】6件：聚宝神威暴击+30%
    if (this.goldenFrenzyTimer > 0) {
      critBonus += 30;
    }
    // 连杀狂潮暴击加成
    if (this.massacreCombo >= 60) critBonus += 25;
    else if (this.massacreCombo >= 30) critBonus += 15;
    else if (this.massacreCombo >= 15) critBonus += 8;
    return {
      damage: atk * sk.baseDamage * (1 + dmgPct),
      extraProj,
      pierce,
      mpRestore,
      critBonus,
      lifestealPct,
      homing,
      splitCount,
      freeSpecialChance,
    };
  }

  private getNearestEnemy(x = this.px, y = this.py): EnemyEntity | null {
    let best: EnemyEntity | null = null;
    let bestD = Infinity;
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  private spawnMinion(
    x: number,
    y: number,
    damage: number,
    life = 10,
    kind: 'wood' | 'earth' | 'ghost' = 'wood'
  ): void {
    if (this.minions.length >= 10) this.minions.shift();
    damage *= 1 + (this.gems.army || 0)/100;
    this.minions.push({ motion: new Motion(), x, y, life, fireCd: 0.4, damage, radius: kind === 'earth' ? 16 : 13, kind });
    this.spawnBurst(x, y, kind === 'ghost' ? '#9b6ad6' : kind === 'earth' ? '#b88b4a' : '#2d8659', 10);
  }

  private updateAim(): void {
    const nearest = this.getNearestEnemy();
    if (this.useMouseAim) {
      this.aimAngle = Math.atan2(this.mouseWorldY - this.py, this.mouseWorldX - this.px);
    } else if (nearest) {
      this.aimAngle = Math.atan2(nearest.y - this.py, nearest.x - this.px);
    } else if (Math.hypot(this.joyVx, this.joyVy) > 0.15) {
      this.aimAngle = Math.atan2(this.joyVy, this.joyVx);
    }
  }

  private castAttack(sk: SkillItem): void {
    this.motion.attack(this.aimAngle);
    const m = this.calcSkillMetrics(sk);
    const angle = this.aimAngle;

    // 【修罗血魔套】6件：每 3 次普攻释放大范围血魔震荡波
    if ((this.stats.activeSets.set_blood || 0) >= 6) {
      this.bloodWaveCounter++;
      if (this.bloodWaveCounter >= 3) {
        this.bloodWaveCounter = 0;
        this.spawnShockwave(this.px, this.py, 175, '#b82424', 0.34);
        for (const e of [...this.enemies]) {
          if (Math.hypot(e.x - this.px, e.y - this.py) <= 175) {
            this.damageEnemy(e, this.stats.atk * 1.45, 'blade', 15, 0.12);
          }
        }
      }
    }

    if (sk.school === 'sword') {
      AudioEngine.playSword();
      const isFan = sk.templateId === 'sword_atk_yueying';
      const count = (isFan ? 3 : 1) + m.extraProj;
      const spread = isFan ? 0.24 : 0.12;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * spread;
        this.projectiles.push({
          x: this.px + Math.cos(a) * 18,
          y: this.py + Math.sin(a) * 18,
          vx: Math.cos(a) * 560,
          vy: Math.sin(a) * 560,
          radius: 9,
          damage: m.damage,
          fromPlayer: true,
          color: '#2e8b7d',
          life: 1.0,
          pierce: 1 + m.pierce,
          hitIds: new Set(),
          school: 'sword',
          critBonus: m.critBonus,
          mpRestore: m.mpRestore + 2,
          lifestealPct: m.lifestealPct,
          applyStatus: 'bleed',
          isSword: true,
        });
      }
    } else if (sk.school === 'fire') {
      AudioEngine.playFire();
      const isFan = sk.templateId === 'fire_atk_haohuo';
      const count = (isFan ? 4 : 1) + m.extraProj;
      const spread = isFan ? 0.22 : 0.14;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * spread;
        this.projectiles.push({
          x: this.px + Math.cos(a) * 18,
          y: this.py + Math.sin(a) * 18,
          vx: Math.cos(a) * (isFan ? 420 : 470),
          vy: Math.sin(a) * (isFan ? 420 : 470),
          radius: isFan ? 11 : 13,
          damage: m.damage,
          fromPlayer: true,
          color: '#d94e28',
          life: isFan ? 0.65 : 1.15,
          pierce: m.pierce,
          hitIds: new Set(),
          school: 'fire',
          explodeRadius: isFan ? 40 : 62,
          critBonus: m.critBonus,
          mpRestore: m.mpRestore + 2,
          lifestealPct: m.lifestealPct,
          applyStatus: 'burn',
        });
      }
    } else if (sk.school === 'thunder') {
      AudioEngine.playThunder();
      const isBeam = sk.templateId === 'thunder_atk_benlei';
      const count = 1 + m.extraProj;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * 0.14;
        this.projectiles.push({
          x: this.px + Math.cos(a) * 18,
          y: this.py + Math.sin(a) * 18,
          vx: Math.cos(a) * (isBeam ? 680 : 520),
          vy: Math.sin(a) * (isBeam ? 680 : 520),
          radius: 9,
          damage: m.damage,
          fromPlayer: true,
          color: '#6b4ce6',
          life: 1.0,
          pierce: (isBeam ? 2 : 0) + m.pierce,
          hitIds: new Set(),
          school: 'thunder',
          chainCount: isBeam ? 0 : 2,
          critBonus: m.critBonus + (isBeam ? 15 : 6),
          mpRestore: m.mpRestore + 2,
          lifestealPct: m.lifestealPct,
          applyStatus: 'shock',
        });
      }
    } else if (sk.school === 'blade') {
      // 刀修：宽幅血刃半月斩 + 吸血
      AudioEngine.playSword();
      const count = 1 + m.extraProj;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * 0.22;
        this.projectiles.push({
          x: this.px + Math.cos(a) * 22,
          y: this.py + Math.sin(a) * 22,
          vx: Math.cos(a) * 430,
          vy: Math.sin(a) * 430,
          radius: 22,
          damage: m.damage,
          fromPlayer: true,
          color: '#9e1f1f',
          life: 0.42,
          pierce: 3 + m.pierce,
          hitIds: new Set(),
          school: 'blade',
          critBonus: m.critBonus + 6,
          mpRestore: m.mpRestore + 3,
          lifestealPct: m.lifestealPct + 0.06,
          applyStatus: 'bleed',
          isBlade: true,
        });
      }
    } else if (sk.school === 'wind') {
      // 风修：极速风刃
      AudioEngine.playDash();
      const count = 1 + m.extraProj;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * 0.14;
        this.projectiles.push({
          x: this.px + Math.cos(a) * 18,
          y: this.py + Math.sin(a) * 18,
          vx: Math.cos(a) * 660,
          vy: Math.sin(a) * 660,
          radius: 9,
          damage: m.damage,
          fromPlayer: true,
          color: '#3ba68c',
          life: 0.9,
          pierce: 2 + m.pierce,
          hitIds: new Set(),
          school: 'wind',
          critBonus: m.critBonus + 5,
          mpRestore: m.mpRestore + 2,
          lifestealPct: m.lifestealPct,
          applyStatus: 'shock',
          isSword: true,
        });
      }
    } else if (sk.school === 'wood') {
      // 木修：追踪青木毒刺
      AudioEngine.playClick();
      const count = (sk.templateId === 'wood_atk_feiye' ? 3 : 1) + m.extraProj;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * 0.18;
        this.projectiles.push({
          x: this.px + Math.cos(a) * 18,
          y: this.py + Math.sin(a) * 18,
          vx: Math.cos(a) * 460,
          vy: Math.sin(a) * 460,
          radius: 8,
          damage: m.damage,
          fromPlayer: true,
          color: '#2d8659',
          life: 1.35,
          pierce: m.pierce,
          hitIds: new Set(),
          school: 'wood',
          homing: true,
          splitCount: m.splitCount,
          critBonus: m.critBonus,
          mpRestore: m.mpRestore + 2,
          lifestealPct: m.lifestealPct,
          applyStatus: 'poison',
        });
      }
    } else if (sk.school === 'spear') {
      // 枪修：超长穿透破甲枪芒
      AudioEngine.playSword();
      const count = (sk.templateId === 'spear_atk_baihua' ? 3 : 1) + m.extraProj;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * 0.14;
        this.projectiles.push({
          x: this.px + Math.cos(a) * 20,
          y: this.py + Math.sin(a) * 20,
          vx: Math.cos(a) * 690,
          vy: Math.sin(a) * 690,
          radius: 10,
          damage: m.damage,
          fromPlayer: true,
          color: '#c9922b',
          life: 0.95,
          pierce: 4 + m.pierce,
          hitIds: new Set(),
          school: 'spear',
          homing: m.homing,
          splitCount: m.splitCount,
          critBonus: m.critBonus + 6,
          mpRestore: m.mpRestore + 2,
          lifestealPct: m.lifestealPct,
          applyStatus: 'armor_break',
          isSword: true,
        });
      }
    } else if (sk.school === 'fist') {
      // 拳修：崩山重拳 + 叠护盾
      AudioEngine.playHit(true);
      this.addShield(this.stats.maxHp * 0.03);
      const count = (sk.templateId === 'fist_atk_dinghai' ? 2 : 1) + m.extraProj;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * 0.2;
        this.projectiles.push({
          x: this.px + Math.cos(a) * 20,
          y: this.py + Math.sin(a) * 20,
          vx: Math.cos(a) * 440,
          vy: Math.sin(a) * 440,
          radius: 17,
          damage: m.damage,
          fromPlayer: true,
          color: '#c97822',
          life: 0.52,
          pierce: 2 + m.pierce,
          hitIds: new Set(),
          school: 'fist',
          homing: m.homing,
          splitCount: m.splitCount,
          critBonus: m.critBonus + 8,
          mpRestore: m.mpRestore + 2,
          lifestealPct: m.lifestealPct,
          applyStatus: 'armor_break',
        });
      }
    } else if (sk.school === 'palm') {
      // 掌修：绵密掌气波叠内伤
      AudioEngine.playDash();
      const count = (sk.templateId === 'palm_atk_paiyun' ? 3 : 1) + m.extraProj;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * 0.22;
        this.projectiles.push({
          x: this.px + Math.cos(a) * 18,
          y: this.py + Math.sin(a) * 18,
          vx: Math.cos(a) * 450,
          vy: Math.sin(a) * 450,
          radius: 14,
          damage: m.damage,
          fromPlayer: true,
          color: '#b8922b',
          life: 0.9,
          pierce: 2 + m.pierce,
          hitIds: new Set(),
          school: 'palm',
          homing: m.homing || sk.templateId === 'palm_atk_hanbing',
          splitCount: m.splitCount,
          critBonus: m.critBonus,
          mpRestore: m.mpRestore + 2,
          lifestealPct: m.lifestealPct,
          applyStatus: 'internal',
        });
      }
    } else if (sk.school === 'finger') {
      // 指修：超远极速高会心穿透指芒
      AudioEngine.playThunder();
      const count = 1 + m.extraProj;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * 0.1;
        this.projectiles.push({
          x: this.px + Math.cos(a) * 18,
          y: this.py + Math.sin(a) * 18,
          vx: Math.cos(a) * 760,
          vy: Math.sin(a) * 760,
          radius: 7,
          damage: m.damage,
          fromPlayer: true,
          color: '#b83b6e',
          life: 1.0,
          pierce: 3 + m.pierce,
          hitIds: new Set(),
          school: 'finger',
          homing: m.homing || sk.templateId === 'finger_atk_kaimai',
          splitCount: m.splitCount,
          critBonus: m.critBonus + 22,
          mpRestore: m.mpRestore + 2,
          lifestealPct: m.lifestealPct,
          applyStatus: 'shock',
          isSword: true,
        });
      }
    } else if (sk.school === 'water') {
      // 水修：灵冰锥 / 玄水弹叠寒霜减速
      AudioEngine.playClick();
      const isCone = sk.templateId === 'water_atk_bingzhui';
      const count = (isCone ? 3 : 1) + m.extraProj;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * 0.18;
        this.projectiles.push({
          x: this.px + Math.cos(a) * 18,
          y: this.py + Math.sin(a) * 18,
          vx: Math.cos(a) * 530,
          vy: Math.sin(a) * 530,
          radius: isCone ? 8 : 13,
          damage: m.damage,
          fromPlayer: true,
          color: '#2d6fa8',
          life: 1.1,
          pierce: (isCone ? 1 : 0) + m.pierce,
          hitIds: new Set(),
          school: 'water',
          homing: m.homing,
          splitCount: m.splitCount,
          explodeRadius: isCone ? undefined : 65,
          critBonus: m.critBonus,
          mpRestore: m.mpRestore + 2,
          lifestealPct: m.lifestealPct,
          applyStatus: 'chill',
          isSword: isCone,
        });
      }
    } else {
      // 土修：陨石飞岩 / 裂地岩刺
      AudioEngine.playFire();
      const isSpike = sk.templateId === 'earth_atk_dici';
      if (isSpike) this.addShield(this.stats.maxHp * 0.02);
      const count = (isSpike ? 3 : 1) + m.extraProj;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * 0.2;
        this.projectiles.push({
          x: this.px + Math.cos(a) * 18,
          y: this.py + Math.sin(a) * 18,
          vx: Math.cos(a) * 440,
          vy: Math.sin(a) * 440,
          radius: isSpike ? 9 : 14,
          damage: m.damage,
          fromPlayer: true,
          color: '#8f6b32',
          life: 1.0,
          pierce: (isSpike ? 2 : 0) + m.pierce,
          hitIds: new Set(),
          school: 'earth',
          homing: m.homing,
          splitCount: m.splitCount,
          explodeRadius: isSpike ? undefined : 65,
          critBonus: m.critBonus,
          mpRestore: m.mpRestore + 2,
          lifestealPct: m.lifestealPct,
          applyStatus: 'chill',
        });
      }
    }

    // 神词条：普攻概率免费触发一次绝技！
    if (m.freeSpecialChance > 0 && this.save.equipped.special && Math.random() < m.freeSpecialChance) {
      this.spawnText(this.px, this.py - 42, '灵犀触发绝技!', '#c9922b', 13);
      this.castSpecial(this.save.equipped.special);
    }
  }

  private castSpecial(sk: SkillItem): void {
    this.spellEffects.add(this.px, this.py, sk.school, this.elapsed, true);
    this.motion.attack(this.aimAngle);
    const m = this.calcSkillMetrics(sk);
    const angle = this.aimAngle;

    if (sk.school === 'sword') {
      AudioEngine.playSword();
      const count = 5 + m.extraProj;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * 0.16;
        this.projectiles.push({
          x: this.px + Math.cos(a) * 20,
          y: this.py + Math.sin(a) * 20,
          vx: Math.cos(a) * 620,
          vy: Math.sin(a) * 620,
          radius: 10,
          damage: m.damage,
          fromPlayer: true,
          color: '#1b6f63',
          life: 1.1,
          pierce: 1 + m.pierce,
          hitIds: new Set(),
          school: 'sword',
          critBonus: m.critBonus + 8,
          lifestealPct: m.lifestealPct,
          isSword: true,
          isSpecialDetonate: true,
        });
      }
    } else if (sk.school === 'fire') {
      AudioEngine.playFire();
      this.shake(0.18, 4);
      const target = this.getNearestEnemy();
      const cx = target ? target.x : this.px + Math.cos(angle) * 130;
      const cy = target ? target.y : this.py + Math.sin(angle) * 130;
      this.spawnBurst(cx, cy, '#d94e28', 24);
      this.spawnShockwave(cx, cy, 140, '#d94e28', 0.35);
      this.spawnBurst(this.px, this.py, '#f5a623', 14);
      this.spawnShockwave(this.px, this.py, 125, '#f5a623', 0.32);
      for (const e of [...this.enemies]) {
        const nearExplosion =
          Math.hypot(e.x - cx, e.y - cy) <= 135 || Math.hypot(e.x - this.px, e.y - this.py) <= 125;
        if (nearExplosion || e.burnStacks > 0) {
          const bonus = e.burnStacks > 0 ? 1 + e.burnStacks * 0.3 : 1;
          this.damageEnemy(e, m.damage * bonus, 'fire', m.critBonus, m.lifestealPct);
          if (e.burnStacks > 0) {
            this.ultCharge = Math.min(this.ultNeed, this.ultCharge + e.burnStacks);
            e.burnStacks = 0;
          }
        }
      }
    } else if (sk.school === 'thunder') {
      AudioEngine.playThunder();
      this.shake(0.16, 4);
      const count = 5 + m.extraProj;
      const targets = [...this.enemies].sort(
        (a, b) => Math.hypot(a.x - this.px, a.y - this.py) - Math.hypot(b.x - this.px, b.y - this.py)
      );
      for (let i = 0; i < count; i++) {
        const e = targets[i % Math.max(1, targets.length)];
        const tx = e ? e.x + (Math.random() - 0.5) * 26 : this.px + Math.cos(angle) * 160;
        const ty = e ? e.y + (Math.random() - 0.5) * 26 : this.py + Math.sin(angle) * 160;
        this.spawnThunderBolt(tx, ty, m.damage, m.critBonus + 18, true);
      }
    } else if (sk.school === 'blade') {
      // 狂血旋风斩：大范围 360° 爆发并按命中数回血
      AudioEngine.playSword();
      this.shake(0.22, 5);
      this.spawnBurst(this.px, this.py, '#9e1f1f', 28);
      this.spawnShockwave(this.px, this.py, 185, '#9e1f1f', 0.35);
      let hits = 0;
      for (const e of [...this.enemies]) {
        if (Math.hypot(e.x - this.px, e.y - this.py) <= 175 + e.radius) {
          hits++;
          this.damageEnemy(e, m.damage, 'blade', m.critBonus + 10, m.lifestealPct + 0.1);
          this.applyStatus(e, 'bleed');
        }
      }
      if (hits > 0) {
        const heal = Math.round(this.stats.maxHp * Math.min(0.25, hits * 0.05));
        this.hp = Math.min(this.stats.maxHp, this.hp + heal);
        this.spawnText(this.px, this.py - 32, `血斩回春 +${heal}`, '#2d8659', 14);
      }
    } else if (sk.school === 'wind') {
      // 青冥龙卷：发射 2 道慢速高穿透龙卷风
      AudioEngine.playDash();
      const count = 2 + m.extraProj;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * 0.35;
        this.projectiles.push({
          x: this.px + Math.cos(a) * 24,
          y: this.py + Math.sin(a) * 24,
          vx: Math.cos(a) * 210,
          vy: Math.sin(a) * 210,
          radius: 26,
          damage: m.damage,
          fromPlayer: true,
          color: '#3ba68c',
          life: 2.6,
          pierce: 99,
          hitIds: new Set(),
          school: 'wind',
          critBonus: m.critBonus,
          lifestealPct: m.lifestealPct,
          isTornado: true,
        });
      }
    } else if (sk.school === 'wood') {
      AudioEngine.playClick();
      const count = 2 + m.extraProj;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * 0.8;
        this.spawnMinion(this.px + Math.cos(a) * 48, this.py + Math.sin(a) * 48, m.damage * 0.72, 11, 'wood');
      }
      this.spawnText(this.px, this.py - 34, `唤灵花妖 ×${count}!`, '#2d8659', 15);
    } else if (sk.school === 'spear') {
      AudioEngine.playSword();
      const count = 6 + m.extraProj;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * 0.14;
        this.projectiles.push({
          x: this.px + Math.cos(a) * 20,
          y: this.py + Math.sin(a) * 20,
          vx: Math.cos(a) * 720,
          vy: Math.sin(a) * 720,
          radius: 12,
          damage: m.damage,
          fromPlayer: true,
          color: '#c9922b',
          life: 1.1,
          pierce: 6 + m.pierce,
          hitIds: new Set(),
          school: 'spear',
          critBonus: m.critBonus + 18,
          applyStatus: 'armor_break',
          isSword: true,
        });
      }
    } else if (sk.school === 'fist') {
      AudioEngine.playHit(true);
      this.shake(0.24, 6);
      if (sk.templateId === 'fist_sp_jingang') {
        this.addShield(this.stats.maxHp * 0.22);
      }
      const shieldBonus = this.shield * 1.2;
      this.spawnShockwave(this.px, this.py, 195, '#c97822', 0.36);
      this.spawnBurst(this.px, this.py, '#f5b041', 26);
      for (const e of [...this.enemies]) {
        if (Math.hypot(e.x - this.px, e.y - this.py) <= 195 + e.radius) {
          this.damageEnemy(e, m.damage + shieldBonus, 'fist', m.critBonus + 12, m.lifestealPct);
        }
      }
    } else if (sk.school === 'palm') {
      AudioEngine.playDash();
      this.shake(0.2, 5);
      this.spawnShockwave(this.px, this.py, 210, '#b8922b', 0.38);
      for (const e of [...this.enemies]) {
        const bonus = 1 + e.internalStacks * 0.35;
        if (Math.hypot(e.x - this.px, e.y - this.py) <= 210 || e.internalStacks > 0) {
          this.damageEnemy(e, m.damage * bonus, 'palm', m.critBonus, m.lifestealPct);
          e.internalStacks = 0;
        }
      }
    } else if (sk.school === 'finger') {
      AudioEngine.playThunder();
      const strongest = [...this.enemies].sort((a, b) => b.hp - a.hp)[0];
      const count = 5 + m.extraProj;
      for (let i = 0; i < count; i++) {
        const t = strongest || this.enemies[i % Math.max(1, this.enemies.length)];
        const a = t ? Math.atan2(t.y - this.py, t.x - this.px) + (i - 2) * 0.06 : angle;
        this.projectiles.push({
          x: this.px,
          y: this.py,
          vx: Math.cos(a) * 780,
          vy: Math.sin(a) * 780,
          radius: 8,
          damage: m.damage,
          fromPlayer: true,
          color: '#b83b6e',
          life: 1.0,
          pierce: 2 + m.pierce,
          hitIds: new Set(),
          school: 'finger',
          homing: true,
          splitCount: sk.templateId === 'finger_sp_youming' ? 2 : m.splitCount,
          critBonus: 80,
          isSword: true,
        });
      }
    } else if (sk.school === 'water') {
      AudioEngine.playClick();
      this.shake(0.2, 4);
      const t = this.getNearestEnemy();
      const cx = t ? t.x : this.px + Math.cos(angle) * 140;
      const cy = t ? t.y : this.py + Math.sin(angle) * 140;
      this.spawnShockwave(cx, cy, 165, '#2d6fa8', 0.38);
      this.spawnBurst(cx, cy, '#7fd3ff', 24);
      for (const e of [...this.enemies]) {
        if (Math.hypot(e.x - cx, e.y - cy) <= 165 || e.chillTimer > 0) {
          this.damageEnemy(e, m.damage * (e.chillTimer > 0 ? 1.35 : 1), 'water', m.critBonus, m.lifestealPct);
          e.chillTimer = 4.0;
        }
      }
    } else {
      // 土修绝技：唤灵石傀 / 天外陨星
      AudioEngine.playFire();
      this.addShield(this.stats.maxHp * 0.15);
      if (sk.templateId === 'earth_sp_kuilei') {
        for (let i = 0; i < 2; i++) {
          this.spawnMinion(this.px + (i === 0 ? -45 : 45), this.py, m.damage * 0.85, 13, 'earth');
        }
        this.spawnText(this.px, this.py - 34, '唤灵石傀 ×2!', '#8f6b32', 15);
      } else {
        for (let k = 0; k < 4; k++) {
          const e = this.enemies[k % Math.max(1, this.enemies.length)];
          const tx = e ? e.x : this.px + Math.cos(angle) * 140;
          const ty = e ? e.y : this.py + Math.sin(angle) * 140;
          this.spawnShockwave(tx, ty, 105, '#8f6b32', 0.35);
          this.spawnBurst(tx, ty, '#d6b47c', 16);
          for (const other of [...this.enemies]) {
            if (Math.hypot(other.x - tx, other.y - ty) <= 105) {
              this.damageEnemy(other, m.damage, 'earth', m.critBonus);
              other.chillTimer = 2.5;
            }
          }
        }
      }
    }
  }

  private castMotion(sk: SkillItem): void {
    AudioEngine.playDash();
    const startX = this.px;
    const startY = this.py;
    const m = this.calcSkillMetrics(sk);

    let dx = this.joyVx;
    let dy = this.joyVy;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;
    const len = Math.hypot(dx, dy);
    const dirAngle = len > 0.1 ? Math.atan2(dy, dx) : this.aimAngle;

    this.motion.attack(dirAngle);
    this.spellEffects.add(startX, startY, sk.school, this.elapsed, true);
    const dashDist = sk.school === 'wind' ? 225 : 175;
    this.px = Math.max(36, Math.min(ARENA_W - 36, this.px + Math.cos(dirAngle) * dashDist));
    this.py = Math.max(36, Math.min(ARENA_H - 36, this.py + Math.sin(dirAngle) * dashDist));
    const baseInvuln = sk.school === 'wind' ? 1.0 : 0.55;
    this.invulnTimer = Math.max(
      this.invulnTimer,
      this.hasDestiny('destiny_swift_step') ? baseInvuln + 0.25 : baseInvuln
    );

    for (let i = 0; i <= 5; i++) {
      const t = i / 5;
      this.trailPoints.push({
        x: startX + (this.px - startX) * t,
        y: startY + (this.py - startY) * t,
        life: 0.34,
      });
    }

    if (sk.school === 'sword') {
      for (let i = 1; i <= 3; i++) {
        const t = i / 4;
        this.delayedBlades.push({
          x: startX + (this.px - startX) * t,
          y: startY + (this.py - startY) * t,
          delay: 0.25 + i * 0.12,
          damage: m.damage,
          color: '#2e8b7d',
        });
      }
    } else if (sk.school === 'fire') {
      this.spawnBurst(startX, startY, '#d94e28', 16);
      this.spawnBurst(this.px, this.py, '#f5a623', 16);
      for (const e of [...this.enemies]) {
        if (Math.hypot(e.x - startX, e.y - startY) < 95 || Math.hypot(e.x - this.px, e.y - this.py) < 95) {
          this.damageEnemy(e, m.damage, 'fire', 0);
          this.applyStatus(e, 'burn');
        }
      }
    } else if (sk.school === 'thunder') {
      this.spawnBurst(this.px, this.py, '#6b4ce6', 20);
      for (const e of [...this.enemies]) {
        if (Math.hypot(e.x - this.px, e.y - this.py) < 120) {
          this.damageEnemy(e, m.damage, 'thunder', 12);
        }
      }
    } else if (sk.school === 'blade') {
      this.spawnBurst(this.px, this.py, '#9e1f1f', 18);
      for (const e of [...this.enemies]) {
        if (Math.hypot(e.x - this.px, e.y - this.py) < 130) {
          this.damageEnemy(e, m.damage, 'blade', 10, 0.12);
        }
      }
    } else if (sk.school === 'wind') {
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        this.projectiles.push({
          x: this.px,
          y: this.py,
          vx: Math.cos(a) * 520,
          vy: Math.sin(a) * 520,
          radius: 9,
          damage: m.damage,
          fromPlayer: true,
          color: '#3ba68c',
          life: 0.7,
          pierce: 2,
          hitIds: new Set(),
          school: 'wind',
          isSword: true,
        });
      }
    } else {
      // 木修青藤遁影：原地留花妖并回血
      const heal = Math.round(this.stats.maxHp * 0.08);
      this.hp = Math.min(this.stats.maxHp, this.hp + heal);
      this.spawnMinion(startX, startY, m.damage * 0.8, 9);
      this.spawnText(this.px, this.py - 28, `+${heal}`, '#2d8659', 13);
    }

    if (this.hasDestiny('destiny_thunder_step')) {
      this.spawnThunderBolt(startX, startY, this.stats.atk * 1.6, 15, false);
      this.spawnThunderBolt(this.px, this.py, this.stats.atk * 1.6, 15, false);
    }
  }

  private spawnThunderBolt(x: number, y: number, damage: number, critBonus: number, restoreMpOnCrit: boolean): void {
    this.spawnBurst(x, y, '#8d74f5', 16);
    this.spawnShockwave(x, y, 78, '#6b4ce6', 0.28);
    this.spawnLightningLine(x + (Math.random() - 0.5) * 40, y - 240, x, y, '#c7b8ff', 4);
    this.spawnLightningLine(x + (Math.random() - 0.5) * 50, y - 200, x, y, '#6b4ce6', 2);
    for (const e of [...this.enemies]) {
      if (Math.hypot(e.x - x, e.y - y) <= 68 + e.radius) {
        const isCrit = this.damageEnemy(e, damage, 'thunder', critBonus);
        if (isCrit && restoreMpOnCrit) {
          this.mp = Math.min(this.stats.maxMp, this.mp + 6);
        }
      }
    }
  }

  private spawnShockwave(x: number, y: number, maxRadius: number, color: string, life = 0.32): void {
    this.shockwaves.push({ x, y, radius: 12, maxRadius, color, life, maxLife: life });
  }

  private spawnLightningLine(x1: number, y1: number, x2: number, y2: number, color: string, width = 3): void {
    const segs = 7;
    const pts: { x: number; y: number }[] = [{ x: x1, y: y1 }];
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      pts.push({
        x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * 28,
        y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * 18,
      });
    }
    pts.push({ x: x2, y: y2 });
    this.lightningBolts.push({ points: pts, color, width, life: 0.22, maxLife: 0.22 });
  }

  private applyStatus(
    e: EnemyEntity,
    status: 'bleed' | 'burn' | 'shock' | 'poison' | 'armor_break' | 'chill' | 'internal'
  ): void {
    if (status === 'bleed') {
      e.bleedStacks = Math.min(8, e.bleedStacks + 1);
      e.bleedTimer = 5;
      this.ultCharge = Math.min(this.ultNeed, this.ultCharge + 0.5);
    } else if (status === 'burn') {
      e.burnStacks = Math.min(6, e.burnStacks + 1);
      e.burnTimer = 4.5;
    } else if (status === 'poison') {
      e.poisonStacks = Math.min(8, e.poisonStacks + 1);
      e.poisonTimer = 5.5;
      this.ultCharge = Math.min(this.ultNeed, this.ultCharge + 0.5);
    } else if (status === 'armor_break') {
      e.armorBreakStacks = Math.min(6, e.armorBreakStacks + 1);
      e.armorBreakTimer = 5.5;
      this.ultCharge = Math.min(this.ultNeed, this.ultCharge + 0.5);
    } else if (status === 'chill') {
      e.chillTimer = 3.2;
      this.ultCharge = Math.min(this.ultNeed, this.ultCharge + 0.5);
    } else if (status === 'internal') {
      e.internalStacks = Math.min(8, e.internalStacks + 1);
      this.ultCharge = Math.min(this.ultNeed, this.ultCharge + 0.5);
    } else if (status === 'shock') {
      this.ultCharge = Math.min(this.ultNeed, this.ultCharge + 0.6);
    }
  }

  private schoolProc(e: EnemyEntity, school: ElementSchool) {
    const near = this.enemies.filter(t=>t.hp>0 && Math.hypot(t.x-e.x,t.y-e.y)<=160);
    this.spellEffects.add(e.x,e.y,school,this.elapsed,true);
    switch(school) {
      case 'sword':
        for (let i=-1;i<=1;i++) this.projectiles.push({
          x:this.px,y:this.py,vx:Math.cos(this.aimAngle+i)*520,vy:Math.sin(this.aimAngle+i)*520,
          radius:8,damage:this.stats.atk,fromPlayer:true,color:'#80f8dd',life:1.4,
          pierce:1,hitIds:new Set(),school,homing:true,isSword:true,
        });
        break;
      case 'blade':
        this.applyStatus(e,'bleed');
        this.hp=Math.min(this.stats.maxHp,this.hp+Math.ceil(this.stats.maxHp*0.06));
        break;
      case 'spear':
        for(let i=0;i<3;i++)this.applyStatus(e,'armor_break');
        this.recordHit(e,Math.round(this.stats.atk*1.2));
        if(e.hp<=0)this.onEnemyKilled(e);
        break;
      case 'fist':
        this.addShield(this.stats.maxHp*0.15);
        this.applyStatus(e,'internal');
        break;
      case 'palm':
        for(const t of near){
          this.applyStatus(t,'chill');
          if (!t.tpl.isBoss) {
            const a=Math.atan2(t.y-this.py,t.x-this.px);
            t.x=Math.max(40,Math.min(ARENA_W-40,t.x+75*Math.cos(a)));
            t.y=Math.max(40,Math.min(ARENA_H-40,t.y+75*Math.sin(a)));
          }
        }
        break;
      case 'finger':
        this.applyStatus(e,'armor_break');
        this.cdSpecial=Math.max(0,this.cdSpecial-1);
        break;
      case 'fire':
        for(const t of near) for(let i=0;i<3;i++)this.applyStatus(t,'burn');
        break;
      case 'water':
        for(const t of near)this.applyStatus(t,'chill');
        this.mp=Math.min(this.stats.maxMp,this.mp+Math.ceil(this.stats.maxMp*0.15));
        break;
      case 'thunder':
        for(const t of near.slice(0,3)) {
          this.spawnLightningLine(t.x,t.y-130,t.x,t.y,'#cfafff',3);
          this.recordHit(t,Math.round(this.stats.atk*1.5));
          if(t.hp<=0)this.onEnemyKilled(t);
        }
        break;
      case 'wind':
        this.cdMotion=Math.max(0,this.cdMotion-1);
        this.ultCharge=Math.min(this.ultNeed,this.ultCharge+2);
        break;
      case 'wood':
        for(const x of [-40,40])this.spawnMinion(this.px+x,this.py,this.stats.atk,6,'wood');
        break;
      case 'earth':
        this.addShield(this.stats.maxHp*0.2);
        this.spawnMinion(this.px,this.py,this.stats.atk,6,'earth');
    }
  }

  private damageEnemy(
    e: EnemyEntity,
    rawDmg: number,
    school: ElementSchool,
    critBonus = 0,
    extraLifesteal = 0
  ): boolean {
    if (e.hp <= 0) return false;
    // 暗黑精英词缀【护盾】：护盾激活期间免疫伤害
    if (e.shieldActiveTimer && e.shieldActiveTimer > 0) {
      this.spawnText(e.x, e.y - e.radius - 10, '灵盾免疫!', '#5aa9ff', 12);
      return false;
    }

    const path = this.stats.activeSets[`path_${school}_1`] || 0;
    const swift = this.stats.activeSets[`path_${school}_2`] || 0;
    if (this.stats.legendaryEffects.includes('leg_reap') && e.hp<e.maxHp*0.3) rawDmg*=1.5;
    if (this.stats.legendaryEffects.includes('chaos_echo') && this.elapsed%8 < 2) rawDmg *= 1.6;
    if (path >= 2) rawDmg *= 1.3;
    if (swift >= 2) rawDmg *= 1.3;
    if (swift >= 6 && this.elapsed-this.lastStep < 4) { rawDmg *= 2; critBonus += 20; }
    const stepProc = swift>=6 && this.elapsed-this.lastStep<4 && !this.stepProcs.has(school);
    if (stepProc || (path>=4 && this.elapsed >= (this.nextProc[school]??0))) {
      if(stepProc) this.stepProcs.add(school);
      this.nextProc[school] = this.elapsed+2;
      this.schoolProc(e,school);
      if (e.hp<=0) return false;
    }
    if (path >= 6) {
      const hits = (this.pathHits[school] ?? 0)+1;
      this.pathHits[school] = hits;
      if (hits % 8 === 0) {
        this.spawnShockwave(e.x,e.y,155,'#ffdb72');
        rawDmg += this.stats.atk*3;
        for (const target of [...this.enemies]) {
          if (target === e || target.hp<=0 || Math.hypot(target.x-e.x,target.y-e.y)>155) continue;
          this.recordHit(target,this.stats.atk*3);
          if (target.hp<=0) this.onEnemyKilled(target);
        }
        if (e.hp<=0) return false;
      }
    }
    if (this.gems.kill) rawDmg *= 1 + this.gems.kill * Math.min(30,this.massacreCombo)/3000;
    if (this.gems.ice && (e.chillTimer>0 || e.armorBreakStacks>0)) rawDmg *= 1+this.gems.ice/100;
    if (this.gems.lone && this.enemies.length<=3) rawDmg *= 1+this.gems.lone/100;
    const forceCrit =
      this.killingIntentTimer > 0 ||
      (this.domainActiveTimer > 0 && this.save.equippedDomain === 'domain_thunder');
    const isCrit = forceCrit || Math.random() * 100 < this.stats.crit + critBonus;
    let dmgMult = 1 + e.armorBreakStacks * 0.1;

    // 对精英/Boss 增伤（紫霄饰品 / 传奇诛仙）
    if ((e.tpl.isBoss || e.eliteTier === 'blue' || e.eliteTier === 'gold') && this.stats.eliteDmgPct > 0) {
      dmgMult *= 1 + this.stats.eliteDmgPct / 100;
    }
    // 武器太初金钻：对半血以下目标斩杀增伤
    if (this.stats.executePct > 0 && e.hp < e.maxHp * 0.5) {
      dmgMult *= 1 + this.stats.executePct / 100;
    }
    // 【玄冥冰魄套】2件：攻击附带寒霜减速与 20% 易伤
    if ((this.stats.activeSets.set_frost || 0) >= 2) {
      e.chillTimer = Math.max(e.chillTimer, 2.5);
      dmgMult *= 1.2;
    }

    const critMult = isCrit ? Math.max(1.65, this.stats.critDmgPct / 100) : 1;
    const dmg = Math.max(
      1,
      Math.round(rawDmg * dmgMult * critMult * (0.93 + Math.random() * 0.14))
    );
    this.recordHit(e, dmg);
    this.spellEffects.add(e.x, e.y, school, this.elapsed);
    e.hitFlash = 0.1;
    AudioEngine.playHit(isCrit);

    // 暗黑精英词缀【分身】：血量低于 45% 时分裂出 1 个镜像分身
    if (
      e.hp > 0 &&
      !e.didSplit &&
      e.eliteAffixes?.includes('split') &&
      e.hp < e.maxHp * 0.45 &&
      this.enemies.length < 48
    ) {
      e.didSplit = true;
      const clone = this.createEnemyEntity(
        { ...e.tpl, hp: Math.round(e.maxHp * 0.45), expReward: Math.round(e.tpl.expReward * 0.4) },
        Math.min(ARENA_W - 50, e.x + 42),
        e.y
      );
      clone.actor = e.actor;
      clone.eliteTier = 'blue';
      clone.didSplit = true;
      this.enemies.push(clone);
      this.spawnText(e.x, e.y - 34, '精英分身!', '#7c3aed', 14);
    }

    if (isCrit) {
      this.ultCharge = Math.min(this.ultNeed, this.ultCharge + 1);
      // 传奇特效【玄武】：暴击获得 3% 最大生命护盾
      if (this.stats.legendaryEffects.includes('leg_crit_shield')) {
        this.addShield(Math.max(4, Math.round(this.stats.maxHp * 0.03)));
      }
      // 【玄冥冰魄套】4件：对减速目标暴击触发冰魄碎裂（15% 当前生命真伤）
      if ((this.stats.activeSets.set_frost || 0) >= 4 && e.chillTimer > 0 && e.hp > 0) {
        const shatter = Math.max(10, Math.round(Math.min(e.hp * 0.15, this.stats.atk * 5.5)));
        this.recordHit(e, shatter);
        this.spawnBurst(e.x, e.y, '#7bd5ff', 10);
        this.spawnText(e.x, e.y - e.radius - 26, `冰碎 ${shatter}`, '#5bc0f8', 14);
      }
      // 【太虚剑仙套】6件：暴击触发全屏「万剑归宗」剑雨（1.1秒内置冷却）
      if ((this.stats.activeSets.set_sword || 0) >= 6 && this.swordRainCd <= 0 && this.enemies.length > 0) {
        this.swordRainCd = 1.1;
        this.spawnText(this.px, this.py - 56, '万剑归宗 · 剑雨!', '#2de37e', 16);
        for (let k = 0; k < Math.min(8, this.enemies.length); k++) {
          const target = this.enemies[k];
          if (!target || target.hp <= 0) continue;
          this.spawnLightningLine(target.x + 25, target.y - 160, target.x, target.y, '#2de37e', 2.8);
          const rainDmg = Math.round(this.stats.atk * 1.8);
          this.recordHit(target, rainDmg);
          target.hitFlash = 0.1;
          this.spawnText(target.x, target.y - 20, `剑雨 ${rainDmg}`, '#2de37e', 13);
          if (target.hp <= 0 && target.id !== e.id) {
            this.onEnemyKilled(target);
          }
        }
      }
      if (this.hasDestiny('destiny_killing_intent') && this.killingIntentTimer <= 0) {
        this.critCounter++;
        if (this.critCounter >= 8) {
          this.critCounter = 0;
          this.killingIntentTimer = 5.0;
          this.spawnText(this.px, this.py - 52, '杀心骤起 · 5秒必暴!', '#b83b2a', 17);
        }
      }
      if (this.hasDestiny('destiny_thunder_god') && Math.random() < 0.2) {
        this.spawnLightningLine(e.x, e.y - 200, e.x, e.y, '#c7b8ff', 3);
        const zDmg = Math.round(this.stats.atk * 1.35);
        this.recordHit(e, zDmg);
        this.spawnText(e.x, e.y - e.radius - 20, `神雷 ${zDmg}`, '#6b4ce6', 13);
      }
    }

    // 武器紫霄雷晶 / 传奇【九霄】：概率触发连锁闪电
    const chainChance =
      this.stats.chainLightningPct + (this.stats.legendaryEffects.includes('leg_chain_burst') ? 28 : 0);
    if (chainChance > 0 && Math.random() * 100 < chainChance && this.enemies.length > 1) {
      let hops = 0;
      for (const other of [...this.enemies]) {
        if (other.id === e.id || other.hp <= 0) continue;
        if (Math.hypot(other.x - e.x, other.y - e.y) <= 170) {
          this.spawnLightningLine(e.x, e.y, other.x, other.y, '#b894ff', 2.4);
          const zDmg = Math.round(this.stats.atk * 0.85);
          this.recordHit(other, zDmg);
          other.hitFlash = 0.08;
          if (other.hp <= 0) this.onEnemyKilled(other);
          hops++;
          if (hops >= 3) break;
        }
      }
    }

    const totalLifesteal =
      extraLifesteal +
      this.stats.lifestealPct / 100 +
      (this.hasDestiny('destiny_blood_demon') ? 0.09 : 0);
    if (totalLifesteal > 0) {
      const heal = Math.max(1, Math.round(dmg * totalLifesteal));
      const overflow = Math.max(0, this.hp + heal - this.stats.maxHp);
      this.hp = Math.min(this.stats.maxHp, this.hp + heal);
      // 【修罗血魔套】2件：溢出吸血自动转化为护盾
      if (overflow > 0 && (this.stats.activeSets.set_blood || 0) >= 2) {
        this.addShield(overflow);
      }
    }

    if (this.hasDestiny('destiny_water_burst') && Math.random() < 0.22) {
      this.spawnBurst(e.x, e.y, '#3a8fd6', 12);
      const splash = Math.round(this.stats.atk * 0.95);
      for (const other of [...this.enemies]) {
        if (Math.hypot(other.x - e.x, other.y - e.y) <= 75) {
          this.recordHit(other, splash);
          if (other !== e && other.hp <= 0) this.onEnemyKilled(other);
          other.hitFlash = 0.08;
        }
      }
      this.spawnText(e.x, e.y - e.radius - 16, `水柱 ${splash}`, '#2d6fa8', 13);
    }

    const color = isCrit
      ? '#b83b2a'
      : school === 'sword' || school === 'wind'
      ? '#1d5e54'
      : school === 'fire' || school === 'blade'
      ? '#b8321b'
      : school === 'wood'
      ? '#2d8659'
      : '#5639c9';
    this.spawnText(
      e.x + (Math.random() - 0.5) * 18,
      e.y - e.radius - 6,
      isCrit ? `暴 ${dmg}` : `${dmg}`,
      color,
      isCrit ? 17 : 13
    );

    if (e.hp <= 0) {
      this.onEnemyKilled(e);
    }
    return isCrit;
  }

  private addDrop(matId: string, count = 1): void {
    const existing = this.droppedMaterials.find((d) => d.id === matId);
    if (existing) existing.count += count;
    else this.droppedMaterials.push({ id: matId, count });
  }

  private getActiveDifficulty(): DifficultyLevel {
    return (this.config.difficulty ?? this.save.difficulty ?? 0) as DifficultyLevel;
  }

  private spawnGroundDrop(drop: Omit<GroundDrop, 'id' | 'vx' | 'vy' | 'z' | 'vz' | 'age'>): void {
    const angle = Math.random() * Math.PI * 2;
    const spd = 45 + Math.random() * 85;
    this.groundDrops.push({
      ...drop,
      id: this.nextDropId++,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      z: 8,
      vz: 135 + Math.random() * 60,
      age: 0,
    });
  }

  private spawnLootFromEnemy(e: EnemyEntity): void {
    const diff = this.getActiveDifficulty();
    const diffCfg = DIFFICULTY_TIERS[diff] || DIFFICULTY_TIERS[0];
    const comboMf = this.massacreCombo >= 60 ? 80 : this.massacreCombo >= 30 ? 45 : this.massacreCombo >= 15 ? 20 : 0;
    const totalMf = this.stats.mfPct + diffCfg.mfBonus + comboMf;
    const realmLv = Math.max(this.config.realmLevel, e.tpl.realmLevel);

    // 地面物理灵石堆
    if (e.tpl.goldReward > 0) {
      this.spawnGroundDrop({
        kind: 'gold',
        x: e.x,
        y: e.y,
        color: '#f2c14e',
        beamHeight: 0,
        label: `+${Math.round(e.tpl.goldReward * diffCfg.goldMult)}灵石`,
        goldAmount: Math.round(e.tpl.goldReward * diffCfg.goldMult),
      });
    }

    const isElite = e.eliteTier === 'blue' || e.eliteTier === 'gold';
    const isBoss = e.tpl.isBoss;
    const extraTreasure = (this.stats.activeSets.set_treasure || 0) >= 4 && (isElite || isBoss) ? 1 : 0;

    // 装备掉落数量：Boss 2~3件、金精英 2件、蓝精英 1件、普通怪按概率掉
    let gearRolls = 0;
    if (isBoss) gearRolls = 2 + (Math.random() < 0.55 ? 1 : 0) + extraTreasure;
    else if (e.eliteTier === 'gold') gearRolls = 2 + extraTreasure;
    else if (e.eliteTier === 'blue') gearRolls = 1 + extraTreasure;
    else if (Math.random() < Math.min(0.28, 0.08 + totalMf * 0.0005)) gearRolls = 1;

    for (let i = 0; i < gearRolls; i++) {
      const guaranteed =
        isBoss && i === 0
          ? Math.random() < 0.55
            ? 'set'
            : 'orange'
          : e.eliteTier === 'gold' && i === 0 && Math.random() < 0.48
          ? Math.random() < 0.5
            ? 'set'
            : 'orange'
          : undefined;
      const item = rollEquipmentDrop(realmLv, totalMf, guaranteed, this.save.focusSet);
      if (lootRule(this.save,item) !== 'keep') {
        this.collectedGear.push(item);
        continue;
      }
      const qMeta = EQUIP_QUALITY_META[item.quality];
      const beamHeight =
        item.quality === 'primal'
          ? 240
          : item.quality === 'set' || item.quality === 'orange'
          ? 175
          : item.quality === 'yellow'
          ? 70
          : 0;
      this.spawnGroundDrop({
        kind: 'gear',
        x: e.x,
        y: e.y,
        color: qMeta.beamColor,
        beamHeight,
        label: item.name,
        gear: item,
      });
      if (item.quality === 'primal') {
        AudioEngine.playLootDrop('primal');
        this.shake(0.24, 6);
        this.spawnText(e.x, e.y - 54, `★ 太古洪荒 · ${item.name}!`, '#ff334b', 18);
      } else if (item.quality === 'set') {
        AudioEngine.playLootDrop('set');
        this.spawnText(e.x, e.y - 46, `✦ 套装 · ${item.name}`, '#2de37e', 16);
      } else if (item.quality === 'orange') {
        AudioEngine.playLootDrop('orange');
        this.spawnText(e.x, e.y - 46, `✦ 传奇 · ${item.name}`, '#ff8a2b', 16);
      } else {
        AudioEngine.playLootDrop('normal');
      }
    }

    // 宝石掉落：精英/Boss 高概率直掉，普通怪小概率掉
    const gemChance = isBoss ? 1.0 : e.eliteTier === 'gold' ? 0.85 : e.eliteTier === 'blue' ? 0.45 : 0.06;
    if (Math.random() < gemChance) {
      const gemCount = isBoss ? 2 : 1;
      for (let g = 0; g < gemCount; g++) {
        const gem = rollGemDrop(diff);
        const def = GEM_DEFS[gem.color];
        this.spawnGroundDrop({
          kind: 'gem',
          x: e.x,
          y: e.y,
          color: def.hex,
          beamHeight: gem.tier >= 3 ? 110 : 48,
          label: `${GEM_TIER_NAMES[gem.tier]}·${def.name.slice(0, 2)}`,
          gem,
        });
      }
    }
  }

  private onEnemyKilled(e: EnemyEntity): void {
    // 防止同帧重复触发击杀
    if (!this.enemies.some((x) => x.id === e.id)) return;
    const diff = this.getActiveDifficulty();
    const diffCfg = DIFFICULTY_TIERS[diff] || DIFFICULTY_TIERS[0];

    this.spawnBurst(e.x, e.y, e.tpl.accentColor, e.tpl.isBoss ? 36 : e.eliteTier !== 'normal' ? 24 : 14);
    this.expEarned += Math.round(e.tpl.expReward * diffCfg.expMult);

    this.kills++;
    if (this.stats.legendaryEffects.includes('leg_spring')) this.mp=Math.min(this.stats.maxMp,this.mp+this.stats.maxMp*0.05);
    if (!this.config.rift && (e.tpl.isBoss || (e.eliteTier !== 'normal' && Math.random()<0.15))) this.seals++;
    // 连杀计数（Massacre Bonus）
    this.massacreCombo++;
    this.massacreTimer = 4.2;
    if (this.massacreCombo > this.maxCombo) this.maxCombo = this.massacreCombo;
    if (
      this.massacreCombo === 15 ||
      this.massacreCombo === 30 ||
      this.massacreCombo === 60 ||
      this.massacreCombo === 100
    ) {
      this.spawnText(this.px, this.py - 64, `🔥 ${this.massacreCombo} 连杀狂潮！掉宝暴击飙升！`, '#ff8a2b', 18);
      this.shake(0.2, 5);
    }

    // 地面爆装 + 光柱
    this.spawnLootFromEnemy(e);

    // 【焚天炎帝套】4件：焚天尸爆（炸伤周围 120px 内敌人）
    if ((this.stats.activeSets.set_fire || 0) >= 4) {
      const boomDmg = Math.max(20, Math.round(Math.min(e.maxHp * 0.35, this.stats.atk * 4.2)));
      this.spawnShockwave(e.x, e.y, 120, '#ff5722', 0.3);
      this.spawnBurst(e.x, e.y, '#ff8a2b', 16);
      for (const other of [...this.enemies]) {
        if (other.id !== e.id && other.hp > 0 && Math.hypot(other.x - e.x, other.y - e.y) <= 120) {
          this.recordHit(other, boomDmg);
          other.hitFlash = 0.09;
          this.spawnText(other.x, other.y - 16, `尸爆 ${boomDmg}`, '#ff5722', 13);
          if (other.hp <= 0) this.onEnemyKilled(other);
        }
      }
    }

    // 【修罗血魔套】6件：击杀回复 4% 护盾
    if ((this.stats.activeSets.set_blood || 0) >= 6) {
      this.addShield(Math.max(6, Math.round(this.stats.maxHp * 0.04)));
    }

    // 传奇特效【无影】：击杀缩减全技能冷却 0.35 秒
    if (this.stats.legendaryEffects.includes('leg_kill_cd')) {
      this.cdSpecial = Math.max(0, this.cdSpecial - 0.35);
      this.cdMotion = Math.max(0, this.cdMotion - 0.35);
      this.cdUltimate = Math.max(0, this.cdUltimate - 0.35);
    }

    // 暗黑精英词缀【熔火】：死后留下 0.9 秒延迟自爆火环
    if (e.eliteAffixes?.includes('molten')) {
      const mx = e.x;
      const my = e.y;
      const mDmg = Math.round(e.tpl.atk * 1.45);
      this.telegraphs.push({
        kind: 'circle',
        x: mx,
        y: my,
        radius: 82,
        duration: 0.9,
        elapsed: 0,
        onTrigger: () => {
          this.spawnShockwave(mx, my, 84, '#ff4d22', 0.32);
          this.spawnBurst(mx, my, '#ff6a2b', 20);
          if (Math.hypot(this.px - mx, this.py - my) <= 82) {
            this.damagePlayer(mDmg);
          }
        },
      });
    }

    if (e.tpl.dropMaterialId) {
      this.addDrop(e.tpl.dropMaterialId, 1);
    }
    if (e.tpl.dropHerbId && (e.tpl.isBoss || Math.random() < 0.35)) {
      this.addDrop(e.tpl.dropHerbId, e.tpl.isBoss ? 2 : 1);
    }
    // 打怪与山海经 Boss 掉落本命法宝突破必备「妖兽器魄」
    if (e.tpl.isBoss || e.eliteTier === 'gold' || Math.random() < 0.25) {
      this.addDrop('mat_beast_spirit', e.tpl.isBoss ? 2 : 1);
    }
    if (e.tpl.isBoss) {
      this.defeatedBossIds.push(e.tpl.id);
    }
    // 鬼修入门：斩杀妖兽复活为幽魂助战！
    if (this.hasDestiny('destiny_ghost_summon')) {
      this.spawnMinion(e.x, e.y, this.stats.atk * 0.85, 12, 'ghost');
      this.spawnText(e.x, e.y - 24, '幽魂起!', '#9b6ad6', 13);
    }
    this.enemies = this.enemies.filter((x) => x.id !== e.id);
    this.fallen.push({ enemy: e, age: 0 });
    if (this.enemies.length === 0) {
      if (this.currentWave < this.totalWaves) {
        this.currentWave++;
        this.spawnText(this.px, this.py - 45, `第 ${this.currentWave} 波妖潮来袭!`, '#b83b2a', 17);
        setTimeout(() => {
          if (!this.destroyed && !this.finished) this.spawnWave();
        }, 650);
      } else if (this.stageIndex < this.totalStages) {
        // 本关肃清：自动收集本关地面战利品，略作喘息回血，并开启下一关灵渊传送阵！
        for (const d of this.groundDrops) {
          if (d.kind === 'gear' && d.gear) this.collectedGear.push(d.gear);
          else if (d.kind === 'gem' && d.gem) this.collectedGems.push(d.gem);
          else if (d.kind === 'gold' && d.goldAmount) this.goldEarned += d.goldAmount;
        }
        this.groundDrops = [];
        this.hp = Math.min(this.stats.maxHp, this.hp + Math.round(this.stats.maxHp * 0.25));
        this.mp = Math.min(this.stats.maxMp, this.mp + Math.round(this.stats.maxMp * 0.35));
        const px = Math.max(160, Math.min(ARENA_W - 160, this.px));
        const py = Math.max(160, Math.min(ARENA_H - 160, this.py - 190));
        this.nextStagePortal = { x: px, y: py, radius: 46 };
        const isNextBoss = this.stageIndex + 1 === this.totalStages;
        AudioEngine.playLootDrop('set');
        this.ultBanner = {
          text: isNextBoss
            ? `第 ${this.stageIndex} 关肃清 · 终极 Boss 传送阵开启！`
            : `第 ${this.stageIndex} 关肃清 · 踏入传送阵前往第 ${this.stageIndex + 1} 关！`,
          color: isNextBoss ? '#b83b2a' : '#2d6a5b',
          life: 2.0,
          maxLife: 2.0,
        };
        this.pushHud();
      } else {
        this.finishCombat(true);
      }
    }
  }

  private damagePlayer(rawDmg: number): void {
    if (this.invulnTimer > 0 || this.finished) return;
    // 翠微绿宝石防具闪避判定
    if (this.stats.dodgePct > 0 && Math.random() * 100 < this.stats.dodgePct) {
      this.invulnTimer = 0.22;
      this.spawnText(this.px, this.py - 32, '闪避!', '#22a06b', 14);
      return;
    }

    let dmg = Math.max(4, Math.round(rawDmg - this.stats.def * 0.55));
    // 太初金钻减伤 + 【九幽万灵套】6件召唤物减伤
    let reducePct = this.stats.dmgReducePct;
    if ((this.stats.activeSets.set_summon || 0) >= 6) {
      reducePct += Math.min(48, this.minions.length * 8);
    }
    if (reducePct > 0) {
      dmg = Math.max(2, Math.round(dmg * (1 - Math.min(75, reducePct) / 100)));
    }
    if (this.hasDestiny('destiny_berserk') && this.hp < this.stats.maxHp * 0.45) {
      dmg = Math.round(dmg * 0.8);
    }
    // 紫霄雷晶防具受击反伤
    if (this.stats.thornsPct > 0) {
      const refl = Math.round(this.stats.atk * (this.stats.thornsPct / 100));
      for (const e of [...this.enemies]) {
        if (Math.hypot(e.x - this.px, e.y - this.py) <= 135) {
          this.spawnLightningLine(this.px, this.py, e.x, e.y, '#a78bfa', 2);
          this.recordHit(e, refl);
          if (e.hp <= 0) this.onEnemyKilled(e);
        }
      }
    }
    // 护盾优先吸收伤害
    if (this.shield > 0) {
      const absorbed = Math.min(this.shield, dmg);
      this.shield -= absorbed;
      dmg -= absorbed;
      if (dmg <= 0) {
        this.invulnTimer = 0.25;
        this.spawnText(this.px, this.py - 28, `盾挡 ${absorbed}`, '#c9922b', 13);
        return;
      }
    }
    if (dmg >= this.hp && this.gems.life && !this.revived) {
      this.revived = true;
      this.hp = Math.ceil(this.stats.maxHp*this.gems.life/100);
      this.invulnTimer = 2;
      this.spawnText(this.px,this.py-48,'不灭金丹','#ffdb72',18);
      return;
    }
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 0.42;
    this.hitFlash = 0.2;
    this.shake(0.18, 6);
    AudioEngine.playHit(false);
    this.spawnText(this.px, this.py - 28, `-${dmg}`, '#b83b2a', 16);

    // 盾灵入门：首次血量低于 28% 瞬间生成 60% 绝境铁盾
    if (!this.shieldSpiritUsed && this.hasDestiny('destiny_shield_spirit') && this.hp > 0 && this.hp < this.stats.maxHp * 0.28) {
      this.shieldSpiritUsed = true;
      this.addShield(this.stats.maxHp * 0.6);
      this.spawnShockwave(this.px, this.py, 140, '#c9922b', 0.4);
      this.spawnText(this.px, this.py - 48, '盾灵护体!', '#c9922b', 18);
    }
    if (this.hp <= 0) {
      this.finishCombat(false);
    }
  }

  private spawnWave(): void {
    const diff = this.getActiveDifficulty();
    const diffCfg = {...DIFFICULTY_TIERS[diff] || DIFFICULTY_TIERS[0]};
    const rift = this.config.rift;
    if (rift) {
      if (this.currentWave === 1) {
        const offset = Math.random()*Math.PI*2;
        this.riftZones = Array.from({length:6},(_,i)=>{
          const angle = offset+i*Math.PI/3;
          return {x:ARENA_W/2+Math.cos(angle)*(210+Math.random()*250),
            y:ARENA_H/2+Math.sin(angle)*(180+Math.random()*170),spring:i%3===0};
        });
      }
      diffCfg.hpMult *= Math.pow(1.12,rift.floor-1);
      diffCfg.atkMult *= Math.pow(1.055,rift.floor-1);
      if (rift.theme === 3) diffCfg.mobCountMult *= 1.65;
      if (rift.theme === 5) diffCfg.elitePacks += 2;
    }
    const cx = ARENA_W / 2;
    const cy = ARENA_H / 2;

    // 1. 天劫渡劫战：心魔镜像 Boss + 九重天雷（接入难度系数，略柔和防卡死）
    if (this.config.tribulation) {
      const tribHpMult = 1 + (diffCfg.hpMult - 1) * 0.45;
      const tribAtkMult = 1 + (diffCfg.atkMult - 1) * 0.35;
      const mirrorTpl: MonsterTemplate = {
        id: 'boss_heart_demon',
        name: `${this.save.name}·心魔`,
        title: `${this.config.tribulation.nextRealmName}天劫心魔 · ${diffCfg.name}`,
        isBoss: true,
        realmLevel: this.save.realmIndex,
        hp: Math.round(this.stats.maxHp * 4.8 * tribHpMult),
        atk: Math.round(this.stats.atk * 0.88 * tribAtkMult),
        speed: 132,
        radius: 28,
        color: '#2b1845',
        accentColor: '#c7b8ff',
        behavior: 'boss_shanhui',
        expReward: 0,
        goldReward: Math.round(180 * diffCfg.goldMult),
      };
      const ent = this.createEnemyEntity(mirrorTpl, cx, cy - 170);
      ent.actor = { school: this.save.equipped.attack?.school || 'sword', gear: this.save.equippedGear ?? {} };
      if (diff >= 2) this.promoteToElite(ent, 'gold', 1);
      this.enemies.push(ent);
      this.ultBanner = {
        text: `九重天劫降临（${diffCfg.name}）· 斩灭心魔破境！`,
        color: '#6b4ce6',
        life: 1.8,
        maxLife: 1.8,
      };
      return;
    }

    // 2. 宗门大战（敌宗宗主 + 3 长老混战，全面接入难度与词缀）
    if (this.config.sectWar) {
      const sw = this.config.sectWar;
      sw.enemies.forEach((en, idx) => {
        const r = REALMS[en.realmIndex] || REALMS[0];
        const tpl: MonsterTemplate = {
          id: `sect_enemy_${idx}`,
          name: en.name,
          title: `${sw.targetSectName} · ${en.title} (${diffCfg.name})`,
          isBoss: en.isMaster,
          realmLevel: en.realmIndex,
          hp: Math.round(r.baseHp * (en.isMaster ? 4.2 : 2.2) * diffCfg.hpMult),
          atk: Math.round(r.baseAtk * (en.isMaster ? 1.0 : 0.72) * diffCfg.atkMult),
          speed: 124,
          radius: en.isMaster ? 30 : 22,
          color: en.isMaster ? '#5c1414' : '#3a2d2d',
          accentColor: '#ffd35c',
          behavior: en.isMaster ? 'boss_shanhui' : 'ranged',
          expReward: Math.round(r.maxExp[0] * 0.25),
          goldReward: Math.round(220 * Math.pow(1.4, en.realmIndex)),
        };
        const ent = this.createEnemyEntity(tpl, cx + (idx - 1.5) * 165, cy - 170);
        ent.actor = en;
        if (diff >= 1) {
          this.promoteToElite(ent, en.isMaster ? 'gold' : 'blue', diffCfg.eliteAffixCount);
        }
        this.enemies.push(ent);
      });
      return;
    }

    // 3. 无尽镇妖仙塔（Boss + 精英护卫，全面接入 5 档苦难难度）
    if (this.config.towerFloor) {
      const floor = this.config.towerFloor;
      const allBosses = Object.values(MONSTERS).filter((m) => m.isBoss);
      const primary = allBosses[(floor - 1) % allBosses.length];
      const scale = Math.pow(1.22, floor - 1);
      const scaledTpl: MonsterTemplate = {
        ...primary,
        title: `镇妖仙塔 第 ${floor} 层 · ${primary.name} (${diffCfg.name})`,
        hp: Math.round(900 * scale * diffCfg.hpMult),
        atk: Math.round(24 * Math.pow(1.16, floor - 1) * diffCfg.atkMult),
        expReward: Math.round(180 * scale),
        goldReward: Math.round(160 * Math.pow(1.18, floor - 1)),
      };
      this.enemies.push(this.createEnemyEntity(scaledTpl, cx, cy - 180));
      if (floor % 5 === 0) {
        const sub = allBosses[floor % allBosses.length];
        const subEnt = this.createEnemyEntity(
          {
            ...sub,
            isBoss: false,
            hp: Math.round(520 * scale * diffCfg.hpMult),
            atk: Math.round(19 * Math.pow(1.15, floor - 1) * diffCfg.atkMult),
          },
          cx + 210,
          cy - 130
        );
        this.promoteToElite(subEnt, 'gold', diffCfg.eliteAffixCount);
        this.enemies.push(subEnt);
      }
      // 镇妖塔护卫妖群（随难度增员，提升刷怪爆装爽感）
      const minions = getMonstersForRealm(Math.min(9, Math.floor((floor - 1) / 2)));
      const guardCount = Math.round(4 * diffCfg.mobCountMult);
      for (let i = 0; i < guardCount; i++) {
        const mt = minions[i % minions.length];
        const a = (Math.PI * 2 * i) / guardCount;
        const ent = this.createEnemyEntity(
          {
            ...mt,
            hp: Math.round(mt.hp * Math.pow(1.15, floor - 1) * diffCfg.hpMult),
            atk: Math.round(mt.atk * Math.pow(1.1, floor - 1) * diffCfg.atkMult),
          },
          cx + Math.cos(a) * 290,
          cy - 120 + Math.sin(a) * 160
        );
        if (i === 0) this.promoteToElite(ent, 'blue', diffCfg.eliteAffixCount);
        this.enemies.push(ent);
      }
      return;
    }

    // 4. 人物切磋 / 截杀 / 宗门夺位战（全面接入 5 档苦难难度与高难词缀）
    if (this.config.duelNpc) {
      const dn = this.config.duelNpc;
      const realm = REALMS[dn.realmIndex] || REALMS[0];
      const accentMap: Record<ElementSchool, string> = {
        sword: '#2e8b7d',
        fire: '#d94e28',
        thunder: '#6b4ce6',
        blade: '#9e1f1f',
        wind: '#3ba68c',
        wood: '#2d8659',
        spear: '#c9922b',
        fist: '#c97822',
        palm: '#b8922b',
        finger: '#b83b6e',
        water: '#2d6fa8',
        earth: '#8f6b32',
      };
      const npcTpl: MonsterTemplate = {
        id: dn.id,
        name: dn.name,
        title: `${realm.name}期 · ${SCHOOL_LABEL[dn.school]} · ${dn.title} (${diffCfg.name})`,
        isBoss: true,
        realmLevel: dn.realmIndex,
        hp: Math.round(realm.baseHp * 4.2 * diffCfg.hpMult),
        atk: Math.round(realm.baseAtk * 1.1 * diffCfg.atkMult),
        speed: 132 + dn.realmIndex * 5,
        radius: 26,
        color: '#1f1d1a',
        accentColor: accentMap[dn.school] || '#b83b2a',
        behavior: dn.realmIndex >= 2 ? 'boss_shanhui' : 'boss_wuluo',
        expReward: Math.round(realm.maxExp[0] * 0.45),
        goldReward: Math.round(160 * Math.pow(1.65, dn.realmIndex)),
      };
      const ent = this.createEnemyEntity(npcTpl, cx, cy - 160);
      ent.actor = dn;
      if (diff >= 1) {
        this.promoteToElite(ent, diff >= 3 ? 'gold' : 'blue', diffCfg.eliteAffixCount);
      }
      this.enemies.push(ent);
      return;
    }

    const localPool = this.config.frontier === undefined ? undefined
      : frontierPool(this.config.frontier, this.config.realmLevel, this.config.speciesId);

    // 5. 多关卡终极 Boss 关 或 单关 Boss 战
    const isFinalBossStage =
      (this.totalStages > 1 && this.stageIndex === this.totalStages) ||
      (this.totalStages === 1 && Boolean(this.config.bossId));

    if (isFinalBossStage) {
      const allBosses = Object.values(MONSTERS).filter((m) => m.isBoss);
      const fallbackBoss =
        allBosses.find((b) => b.realmLevel === this.config.realmLevel) ||
        allBosses[Math.min(allBosses.length - 1, this.config.realmLevel)] ||
        MONSTERS.boss_wuluo;
      const baseBoss = this.config.frontier !== undefined
        ? frontierBoss(this.config.frontier, this.config.realmLevel) :
        (this.config.finalBossId && MONSTERS[this.config.finalBossId]) ||
        (this.config.bossId && MONSTERS[this.config.bossId]) ||
        fallbackBoss;
      const stageBoost = 1 + (this.stageIndex - 1) * 0.16;
      const scaledBoss: MonsterTemplate = {
        ...baseBoss,
        title: `${baseBoss.title || baseBoss.name} · ${diffCfg.name}`,
        hp: Math.round(baseBoss.hp * diffCfg.hpMult * stageBoost),
        atk: Math.round(baseBoss.atk * diffCfg.atkMult * stageBoost),
      };
      if (rift?.hidden) {
        const secret = frontierBoss(((this.config.frontier ?? 0)+1)%FRONTIERS.length,this.config.realmLevel);
        this.enemies.push(this.createEnemyEntity({...secret, name:'隐世·'+secret.name,
          hp: Math.round(scaledBoss.hp*0.7), atk:scaledBoss.atk},cx+220,cy-120));
      }
      // Keep the regional boss below the HUD and leave a clear arrival point.
      const bossEnt = this.createEnemyEntity(scaledBoss, cx, localPool ? cy - 32 : cy - 180);
      if (diff >= 2) this.promoteToElite(bossEnt, 'gold', Math.min(2, diffCfg.eliteAffixCount));
      this.enemies.push(bossEnt);

      const minions = localPool ?? getMonstersForRealm(baseBoss.realmLevel);
      const escortCount = Math.round(8 * diffCfg.mobCountMult);
      for (let i = 0; i < escortCount; i++) {
        const mt = localPool ? minions[Math.floor(Math.random()*minions.length)] : minions[i % minions.length];
        const a = (Math.PI * 2 * (localPool ? i + 0.5 : i)) / escortCount;
        const scaledMinion: MonsterTemplate = {
          ...mt,
          hp: Math.round(mt.hp * diffCfg.hpMult * stageBoost),
          atk: Math.round(mt.atk * diffCfg.atkMult * stageBoost),
        };
        const ent = this.createEnemyEntity(
          scaledMinion,
          Math.max(80, Math.min(ARENA_W - 80, cx + Math.cos(a) * 320)),
          Math.max(80, Math.min(ARENA_H - 80, cy - 100 + Math.sin(a) * (localPool ? 156 : 200)))
        );
        if (i < 2) this.promoteToElite(ent, 'blue', diffCfg.eliteAffixCount);
        this.enemies.push(ent);
      }
      return;
    }

    // 6. 普通秘境/野外多关卡清怪阶段：宽广地图暗黑怪海 + 蓝/金精英群
    const stageScale = 1 + (this.stageIndex - 1) * 0.2;
    const pool = localPool ?? getMonstersForRealm(this.config.realmLevel);
    const trashCount = Math.min(localPool ? 40 : 34, Math.round(((localPool ? 16 : 12) + this.currentWave * 4 + this.stageIndex * 2) * diffCfg.mobCountMult));
    for (let i = 0; i < trashCount; i++) {
      const base = pool[Math.floor(Math.random() * pool.length)];
      const tpl: MonsterTemplate = {
        ...base,
        hp: Math.round(base.hp * diffCfg.hpMult * stageScale),
        atk: Math.round(base.atk * diffCfg.atkMult * stageScale),
      };
      const angle = (Math.PI * 2 * i) / trashCount + Math.random() * 0.35;
      const dist = 280 + Math.random() * 340;
      const ex = Math.max(70, Math.min(ARENA_W - 70, this.px + Math.cos(angle) * dist));
      const ey = Math.max(70, Math.min(ARENA_H - 70, this.py + Math.sin(angle) * dist));
      this.enemies.push(this.createEnemyEntity(tpl, ex, ey));
    }

    // 刷出 1~3 组蓝名精英 + 1 名金名首领
    for (let p = 0; p < diffCfg.elitePacks; p++) {
      const base = pool[Math.floor(Math.random() * pool.length)];
      const tpl: MonsterTemplate = {
        ...base,
        hp: Math.round(base.hp * diffCfg.hpMult * stageScale),
        atk: Math.round(base.atk * diffCfg.atkMult * stageScale),
      };
      const a = (Math.PI * 2 * p) / Math.max(1, diffCfg.elitePacks) + Math.random() * 0.5;
      const ex = Math.max(100, Math.min(ARENA_W - 100, this.px + Math.cos(a) * 380));
      const ey = Math.max(100, Math.min(ARENA_H - 100, this.py + Math.sin(a) * 260));
      const ent = this.createEnemyEntity(tpl, ex, ey);
      const isGold = p === 0;
      this.promoteToElite(ent, isGold ? 'gold' : 'blue', diffCfg.eliteAffixCount + (isGold ? 1 : 0));
      this.enemies.push(ent);
    }
    this.waveSize = this.enemies.length;
  }

  private promoteToElite(e: EnemyEntity, tier: 'blue' | 'gold', affixCount: number): void {
    const allAffixes: EliteAffix[] = ['swift', 'molten', 'arcane', 'shield', 'split', 'vamp'];
    const picked: EliteAffix[] = [];
    const pool = [...allAffixes];
    for (let i = 0; i < Math.min(3, affixCount); i++) {
      const idx = Math.floor(Math.random() * pool.length);
      picked.push(pool.splice(idx, 1)[0]);
    }
    e.eliteTier = tier;
    e.eliteAffixes = picked;
    const mult = tier === 'gold' ? 3.2 : 2.1;
    e.maxHp = Math.round(e.maxHp * mult);
    e.hp = e.maxHp;
    e.radius = Math.round(e.radius * (tier === 'gold' ? 1.32 : 1.18));
    e.tpl = {
      ...e.tpl,
      atk: Math.round(e.tpl.atk * (tier === 'gold' ? 1.35 : 1.18)),
      speed: Math.round(e.tpl.speed * (picked.includes('swift') ? 1.42 : 1.08)),
      expReward: Math.round(e.tpl.expReward * (tier === 'gold' ? 3.5 : 2.2)),
      goldReward: Math.round(e.tpl.goldReward * (tier === 'gold' ? 3.8 : 2.4)),
    };
    e.shieldCooldown = 4.5;
    e.moltenTick = 1.6;
  }

  private createEnemyEntity(tpl: MonsterTemplate, x: number, y: number): EnemyEntity {
    return {
      id: this.nextEnemyId++,
      actor: tpl.id,
      motion: new Motion(),
      tpl,
      x,
      y,
      vx: 0,
      vy: 0,
      hp: tpl.hp,
      maxHp: tpl.hp,
      radius: tpl.radius,
      eliteTier: 'normal',
      bleedStacks: 0,
      bleedTimer: 0,
      burnStacks: 0,
      burnTimer: 0,
      burnTick: 0,
      poisonStacks: 0,
      poisonTimer: 0,
      poisonTick: 0,
      armorBreakStacks: 0,
      armorBreakTimer: 0,
      chillTimer: 0,
      internalStacks: 0,
      hitFlash: 0,
      aiTimer: 1.0 + Math.random() * 0.8,
      aiPhase: 0,
    };
  }

  private finishCombat(victory: boolean): void {
    if (this.finished) return;
    this.finished = true;
    // 胜利时自动全收战场上所有未拾取的光柱装备、宝石与灵石
    if (victory) {
      for (const d of this.groundDrops) {
        if (d.kind === 'gear' && d.gear) this.collectedGear.push(d.gear);
        else if (d.kind === 'gem' && d.gem) this.collectedGems.push(d.gem);
        else if (d.kind === 'gold' && d.goldAmount) this.goldEarned += d.goldAmount;
      }
      this.groundDrops = [];
    }
    let droppedSkill: SkillItem | undefined;
    if (victory && (this.config.bossId || Math.random() < 0.48)) {
      droppedSkill = rollRandomSkill(this.config.realmLevel, this.stats.luck);
    }
    const result: CombatResult = {
      damage: this.damage, duration: Math.max(0.1,this.elapsed), peak: this.peak,
      kills: this.kills, seals: victory ? this.seals : 0,
      victory,
      hpRatio: Math.max(0.1, this.hp / this.stats.maxHp),
      mpRatio: Math.max(0.1, this.mp / this.stats.maxMp),
      expGained: victory ? this.expEarned : Math.round(this.expEarned * 0.25),
      goldGained: victory ? this.goldEarned * (this.config.rift?.theme===4 ? 2 : 1) : Math.round(this.goldEarned * 0.25),
      droppedMaterials: victory ? this.droppedMaterials : [],
      droppedSkill,
      droppedGear: victory ? this.collectedGear : [],
      droppedGems: victory ? this.collectedGems : [],
      maxCombo: this.maxCombo,
      difficultyLevel: this.getActiveDifficulty(),
      defeatedBossIds: victory ? this.defeatedBossIds : [],
      usedHpPills: this.usedHpPills,
      usedMpPills: this.usedMpPills,
    };
    // Freeze combat immediately. Only the visual aftermath runs before the results panel.
    if (victory || this.hp <= 0) {
      this.ending = { result, age: 0 };
      this.shakeTimer = 0;
      this.pushHud();
    } else {
      this.onFinish(result);
    }
  }

  private shake(duration: number, amp: number): void {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeAmp = Math.max(this.shakeAmp, amp);
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 160;
      const life = 0.25 + Math.random() * 0.35;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2.5 + Math.random() * 4.5,
        color,
        alpha: 0.9,
        life,
        maxLife: life,
      });
    }
  }

  private spawnText(x: number, y: number, text: string, color: string, size = 14): void {
    this.texts.push({ x, y, text, color, size, life: 0.8 });
  }

  private updateArtifact(dt: number): void {
    this.switchArtCd = Math.max(0, this.switchArtCd - dt);
    const aid = this.save.artifactLoadout?.[this.activeSlotIdx];
    const owned = aid ? this.save.ownedArtifacts?.find((a) => a.id === aid) : undefined;
    const tpl = owned ? getArtifactTemplate(owned.id) : undefined;
    if (!owned || !tpl || this.enemies.length === 0) return;

    this.artifactTimer -= dt;
    if (this.artifactTimer > 0) return;

    const c = owned.constellation;
    const lvMult = 1 + (owned.level - 1) * 0.035 + owned.ascension * 0.22;
    const cdMult = c >= 2 ? 0.76 : 1;
    const dmgMult = lvMult * (c >= 3 ? 1.45 : 1) * (c >= 6 ? 1.6 : 1);
    this.artifactTimer = Math.max(0.7, tpl.baseCooldown * cdMult);

    const t = this.getNearestEnemy();
    const baseAngle = t ? Math.atan2(t.y - this.py, t.x - this.px) : this.aimAngle;

    // 触发法宝专属具现法相特效！
    const spawnArtVfx = (kind: string, vx: number, vy: number, radius = 90, life = 0.85) => {
      this.artifactVfx.push({ kind, x: vx, y: vy, radius, life, maxLife: life });
    };
    if (tpl.grade === 'SSR') {
      this.shake(0.18, 4.5);
    }

    switch (tpl.effectType) {
      case 'xuanyuan_sword': {
        spawnArtVfx('xuanyuan_sword', this.px, this.py, 105, 0.78);
        this.spawnShockwave(this.px, this.py, 130, '#ffd966', 0.34);
        const cnt = c >= 1 ? 7 : 5;
        for (let i = 0; i < cnt; i++) {
          const a = baseAngle + (i - (cnt - 1) / 2) * 0.13;
          this.projectiles.push({
            x: this.px,
            y: this.py,
            vx: Math.cos(a) * 650,
            vy: Math.sin(a) * 650,
            radius: 10,
            damage: this.stats.atk * 0.95 * dmgMult,
            fromPlayer: true,
            color: '#c9922b',
            life: 1.2,
            pierce: 3,
            hitIds: new Set(),
            school: 'sword',
            homing: c >= 6,
            critBonus: c >= 6 ? 100 : 18,
            isSword: true,
          });
        }
        if (c >= 4) this.mp = Math.min(this.stats.maxMp, this.mp + this.stats.maxMp * 0.12);
        break;
      }
      case 'donghuang_bell': {
        spawnArtVfx('donghuang_bell', this.px, this.py - 32, 120, 0.95);
        const sh = Math.round(this.stats.maxHp * (c >= 1 ? 0.22 : 0.15) * (1 + owned.ascension * 0.15));
        this.addShield(sh);
        if (c >= 4) this.invulnTimer = Math.max(this.invulnTimer, 0.8);
        this.spawnShockwave(this.px, this.py, c >= 6 ? 340 : 225, '#ffd966', 0.5);
        this.spawnShockwave(this.px, this.py, c >= 6 ? 240 : 155, '#c9922b', 0.42);
        AudioEngine.playUltimate();
        for (const e of [...this.enemies]) {
          if (c >= 6 || Math.hypot(e.x - this.px, e.y - this.py) <= 215) {
            this.damageEnemy(e, this.stats.atk * 1.45 * dmgMult, 'earth', 15);
            e.chillTimer = Math.max(e.chillTimer, c >= 2 ? 4.0 : 2.5);
          }
        }
        if (c >= 6) {
          this.projectiles = this.projectiles.filter((p) => p.fromPlayer || Math.hypot(p.x - this.px, p.y - this.py) > 260);
        }
        break;
      }
      case 'lianyao_pot': {
        spawnArtVfx('lianyao_pot', this.px, this.py - 34, 85, 0.8);
        const cnt = c >= 6 ? 4 : c >= 1 ? 2 : 1;
        for (let i = 0; i < cnt; i++) {
          const a = baseAngle + (i - (cnt - 1) / 2) * 0.24;
          this.projectiles.push({
            x: this.px,
            y: this.py,
            vx: Math.cos(a) * 500,
            vy: Math.sin(a) * 500,
            radius: 12,
            damage: this.stats.atk * 1.25 * dmgMult,
            fromPlayer: true,
            color: '#d94e28',
            life: 1.4,
            pierce: 0,
            hitIds: new Set(),
            school: 'fire',
            homing: true,
            explodeRadius: c >= 3 ? 85 : 55,
            lifestealPct: c >= 6 ? 0.12 : 0,
            applyStatus: 'burn',
          });
        }
        if (c >= 4) {
          this.mp = Math.min(this.stats.maxMp, this.mp + this.stats.maxMp * 0.08);
          this.cdSpecial = Math.max(0, this.cdSpecial - 0.5);
        }
        break;
      }
      case 'shennong_cauldron': {
        spawnArtVfx('shennong_cauldron', this.px, this.py, 115, 0.95);
        const recPct = c >= 1 ? 0.15 : 0.1;
        this.hp = Math.min(this.stats.maxHp, this.hp + Math.round(this.stats.maxHp * recPct));
        this.mp = Math.min(this.stats.maxMp, this.mp + Math.round(this.stats.maxMp * recPct));
        if (c >= 4) this.addShield(this.stats.maxHp * 0.12);
        this.spawnShockwave(this.px, this.py, 195, '#2d8659', 0.4);
        for (const e of [...this.enemies]) {
          if (Math.hypot(e.x - this.px, e.y - this.py) <= 195) {
            this.damageEnemy(e, this.stats.atk * 1.35 * dmgMult, 'wood', 10);
          }
        }
        if (c >= 6) this.spawnMinion(this.px + 36, this.py, this.stats.atk * 1.0, 10, 'wood');
        break;
      }
      case 'haotian_eye': {
        const bolts = c >= 6 ? 2 : 1;
        const strongest = [...this.enemies].sort((a, b) => b.hp - a.hp)[0];
        if (strongest) {
          spawnArtVfx('haotian_eye', strongest.x, strongest.y - 88, 72, 0.85);
          for (let b = 0; b < bolts; b++) {
            this.spawnThunderBolt(strongest.x, strongest.y, this.stats.atk * 1.9 * dmgMult, c >= 1 ? 55 : 25, false);
          }
        }
        if (c >= 4) this.mp = Math.min(this.stats.maxMp, this.mp + this.stats.maxMp * 0.08);
        break;
      }
      case 'huntian_silk': {
        const rad = c >= 1 ? 185 : 140;
        spawnArtVfx('huntian_silk', this.px, this.py, rad, 0.72);
        this.spawnShockwave(this.px, this.py, rad, '#d94e28', 0.36);
        if (c >= 4) this.addShield(this.stats.maxHp * 0.1);
        for (const e of [...this.enemies]) {
          if (Math.hypot(e.x - this.px, e.y - this.py) <= rad) {
            this.damageEnemy(e, this.stats.atk * 1.45 * dmgMult, 'fire', 12, c >= 6 ? 0.08 : 0);
            this.applyStatus(e, 'burn');
          }
        }
        break;
      }
      case 'fantian_seal': {
        const hits = c >= 6 ? 2 : 1;
        for (let k = 0; k < hits; k++) {
          const target = this.enemies[k % this.enemies.length];
          spawnArtVfx('fantian_seal', target.x, target.y, 110, 0.85);
          this.shake(0.18, 5);
          this.spawnShockwave(target.x, target.y, 125, '#8f6b32', 0.36);
          for (const e of [...this.enemies]) {
            if (Math.hypot(e.x - target.x, e.y - target.y) <= 125) {
              this.damageEnemy(e, this.stats.atk * 1.75 * dmgMult, 'earth', 10);
              if (c >= 1) this.applyStatus(e, 'armor_break');
              e.chillTimer = Math.max(e.chillTimer, 2.0);
            }
          }
        }
        if (c >= 4) this.addShield(this.stats.maxHp * 0.12);
        break;
      }
      case 'dinghai_pearl': {
        spawnArtVfx('dinghai_pearl', this.px, this.py, 155, 0.85);
        const heal = Math.round(this.stats.maxHp * (c >= 1 ? 0.11 : 0.08));
        this.hp = Math.min(this.stats.maxHp, this.hp + heal);
        this.addShield(heal);
        if (c >= 4) this.mp = Math.min(this.stats.maxMp, this.mp + this.stats.maxMp * 0.1);
        if (c >= 6) this.invulnTimer = Math.max(this.invulnTimer, 0.6);
        this.spawnShockwave(this.px, this.py, 170, '#2d6fa8', 0.38);
        for (const e of [...this.enemies]) {
          if (Math.hypot(e.x - this.px, e.y - this.py) <= 170) {
            this.damageEnemy(e, this.stats.atk * 1.15 * dmgMult, 'water', 8);
            e.chillTimer = Math.max(e.chillTimer, 3.0);
          }
        }
        break;
      }
      case 'qingfeng_box': {
        const cnt = c >= 6 ? 4 : c >= 1 ? 3 : 2;
        for (let i = 0; i < cnt; i++) {
          const a = baseAngle + (i - (cnt - 1) / 2) * 0.2;
          this.projectiles.push({
            x: this.px,
            y: this.py,
            vx: Math.cos(a) * 560,
            vy: Math.sin(a) * 560,
            radius: 8,
            damage: this.stats.atk * 0.78 * dmgMult,
            fromPlayer: true,
            color: '#2e8b7d',
            life: 1.2,
            pierce: 1,
            hitIds: new Set(),
            school: 'sword',
            homing: true,
            isSword: true,
          });
        }
        if (c >= 4) this.mp = Math.min(this.stats.maxMp, this.mp + this.stats.maxMp * 0.06);
        break;
      }
      case 'juling_gourd': {
        const mpPct = c >= 6 ? 0.22 : c >= 1 ? 0.15 : 0.1;
        this.mp = Math.min(this.stats.maxMp, this.mp + this.stats.maxMp * mpPct);
        if (c >= 4) this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * 0.06);
        this.spawnShockwave(this.px, this.py, 120, '#2d6fa8', 0.3);
        for (const e of [...this.enemies]) {
          if (Math.hypot(e.x - this.px, e.y - this.py) <= 120) {
            this.damageEnemy(e, this.stats.atk * 0.9 * dmgMult, 'water', 5);
          }
        }
        break;
      }
      case 'xuantie_mirror': {
        const shPct = c >= 6 ? 0.25 : c >= 1 ? 0.16 : 0.12;
        this.addShield(this.stats.maxHp * shPct);
        if (c >= 4) this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * 0.05);
        this.spawnShockwave(this.px, this.py, 130, '#8f6b32', 0.32);
        for (const e of [...this.enemies]) {
          if (Math.hypot(e.x - this.px, e.y - this.py) <= 130) {
            this.damageEnemy(e, this.stats.atk * 0.95 * dmgMult, 'earth', 5);
          }
        }
        break;
      }
      case 'yinlei_talisman': {
        const cnt = c >= 6 ? 3 : 1;
        for (let i = 0; i < cnt; i++) {
          const target = this.enemies[i % this.enemies.length];
          this.spawnThunderBolt(target.x, target.y, this.stats.atk * 1.25 * dmgMult, c >= 1 ? 25 : 5, c >= 4);
        }
        break;
      }
    }
  }

  private update(dt: number): void {
    if (this.paused || this.finished) return;

    const rift = this.config.rift;
    if (rift?.limit && this.elapsed >= rift.limit) { this.finishCombat(false); return; }
    if (rift && !this.nextStagePortal && (this.zoneTick-=dt)<=0) {
      this.zoneTick=1;
      for (const zone of this.riftZones) {
        if (Math.hypot(zone.x-this.px,zone.y-this.py)>66) continue;
        if (zone.spring) {
          this.mp=Math.min(this.stats.maxMp,this.mp+Math.ceil(this.stats.maxMp*0.08));
          this.spawnText(this.px,this.py-45,'聚灵','#74ffe3',14);
        } else {
          this.damagePlayer(Math.max(this.stats.maxHp*0.06,this.stats.def+8));
          if (this.finished) return;
        }
      }
    }
    if (rift && !this.nextStagePortal && [0,1,5].includes(rift.theme) && (this.hazard -= dt)<=0) {
      this.hazard = rift.theme===1 ? 1.6 : 3;
      const x=this.px, y=this.py, radius=rift.theme===1 ? 85 : 115;
      const attack = this.enemies[0]?.tpl.atk ?? 0;
      this.telegraphs.push({kind:'circle',x,y,radius,duration:1.1,elapsed:0,onTrigger:()=>{
        this.spawnShockwave(x,y,radius,'#ff985a');
        if (rift.theme!==1) this.spawnLightningLine(x,y-210,x,y,'#fff6cf',4);
        if (attack && Math.hypot(this.px-x,this.py-y)<radius) this.damagePlayer(attack*1.4);
      }});
    }
    this.cdAttack = Math.max(0, this.cdAttack - dt);
    this.cdSpecial = Math.max(0, this.cdSpecial - dt);
    this.cdMotion = Math.max(0, this.cdMotion - dt);
    this.cdUltimate = Math.max(0, this.cdUltimate - dt);
    this.cdDomain = Math.max(0, this.cdDomain - dt);
    this.killingIntentTimer = Math.max(0, this.killingIntentTimer - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.pillCd = Math.max(0, this.pillCd - dt);
    this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    // 长生仙体：每秒自然回复 1.2% 最大体力
    if (this.hasDestiny('destiny_immortal_body')) {
      this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * 0.012 * dt);
    }

    // 化神法则领域持续效果
    if (this.domainActiveTimer > 0) {
      this.domainActiveTimer -= dt;
      this.domainTickTimer -= dt;
      if (this.domainTickTimer <= 0 && this.enemies.length > 0) {
        const dom = this.save.equippedDomain;
        if (dom === 'domain_sword') {
          this.domainTickTimer = 0.85;
          for (let i = 0; i < 4; i++) {
            const t = this.enemies[i % this.enemies.length];
            const a = Math.atan2(t.y - this.py, t.x - this.px);
            this.projectiles.push({
              x: this.px,
              y: this.py,
              vx: Math.cos(a) * 650,
              vy: Math.sin(a) * 650,
              radius: 9,
              damage: this.stats.atk * 1.1,
              fromPlayer: true,
              color: '#2e8b7d',
              life: 1.0,
              pierce: 2,
              hitIds: new Set(),
              school: 'sword',
              isSword: true,
            });
          }
        } else if (dom === 'domain_fire') {
          this.domainTickTimer = 0.7;
          for (const e of [...this.enemies]) {
            this.damageEnemy(e, this.stats.atk * 0.75, 'fire', 10);
          }
        } else if (dom === 'domain_thunder') {
          this.domainTickTimer = 0.8;
          const top = [...this.enemies].sort((a, b) => b.hp - a.hp)[0];
          if (top) this.spawnThunderBolt(top.x, top.y, this.stats.atk * 1.8, 100, false);
        } else if (dom === 'domain_water') {
          this.domainTickTimer = 0.5;
          for (const e of this.enemies) e.chillTimer = Math.max(e.chillTimer, 1.5);
        } else if (dom === 'domain_wood') {
          this.domainTickTimer = 1.0;
          this.hp = Math.min(this.stats.maxHp, this.hp + Math.round(this.stats.maxHp * 0.08));
          this.mp = Math.min(this.stats.maxMp, this.mp + Math.round(this.stats.maxMp * 0.08));
        }
      }
    }

    // 星耀尘寰旋转星阵
    if (this.starArrayTimer > 0) {
      this.starArrayTimer -= dt;
      this.starArrayTick -= dt;
      if (this.starArrayTick <= 0 && this.enemies.length > 0) {
        this.starArrayTick = 0.9;
        this.spawnShockwave(this.px, this.py, 260, '#c9922b', 0.35);
        for (const e of [...this.enemies]) {
          this.damageEnemy(e, this.stats.atk * 0.75, 'fire', 10);
          e.chillTimer = Math.max(e.chillTimer, 1.2);
        }
      }
    }

    this.mp = Math.min(this.stats.maxMp, this.mp + (7 + this.stats.maxMp * 0.03) * dt);

    if (!this.manaRainUsed && this.hasDestiny('destiny_mana_rain') && this.mp < this.stats.maxMp * 0.18) {
      this.manaRainUsed = true;
      this.mp = Math.min(this.stats.maxMp, this.mp + this.stats.maxMp * 0.65);
      this.spawnText(this.px, this.py - 40, '灵能之雨!', '#2d6fa8', 17);
      this.spawnBurst(this.px, this.py, '#4b98d8', 22);
    }

    // 移动
    let mx = this.joyVx;
    let my = this.joyVy;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
    const oldX = this.px, oldY = this.py;
    const mLen = Math.hypot(mx, my);
    if (mLen > 0.05) {
      const nx = mx / Math.max(1, mLen);
      const ny = my / Math.max(1, mLen);
      let spd = this.stats.moveSpeed;
      if (this.goldenFrenzyTimer > 0) spd *= 1.3;
      else if (this.massacreCombo >= 15) spd *= 1.15;
      if (this.config.rift?.theme===2 && this.elapsed%8 < 3) spd *= 0.65;
      this.px = Math.max(30, Math.min(ARENA_W - 30, this.px + nx * spd * dt));
      this.py = Math.max(30, Math.min(ARENA_H - 30, this.py + ny * spd * dt));
    }

    this.motion.move(this.px - oldX, this.py - oldY, dt);
    this.updateAim();
    this.updateDiabloSystems(dt);

    // 普攻
    if ((this.holdingAttack || this.autoAttack) && this.cdAttack <= 0 && this.enemies.length > 0) {
      const atkSkill = this.save.equipped.attack;
      if (atkSkill) {
        this.cdAttack = this.calcCooldown(atkSkill);
        if (this.stats.legendaryEffects.includes('leg_haste') && this.elapsed-this.lastStep<4) this.cdAttack*=0.7;
        this.castAttack(atkSkill);
      }
    }

    // 本命法宝自动触发
    this.updateArtifact(dt);

    // 渡劫战：周期降下九重紫霄天雷预警圈
    if (this.config.tribulation) {
      this.tribulationLightningTimer -= dt;
      if (this.tribulationLightningTimer <= 0) {
        this.tribulationLightningTimer = 1.45;
        for (let k = 0; k < 2; k++) {
          const lx = k === 0 ? this.px + (Math.random() - 0.5) * 80 : 120 + Math.random() * (ARENA_W - 240);
          const ly = k === 0 ? this.py + (Math.random() - 0.5) * 80 : 100 + Math.random() * (ARENA_H - 200);
          this.telegraphs.push({
            kind: 'circle',
            x: lx,
            y: ly,
            radius: 74,
            duration: 0.9,
            elapsed: 0,
            onTrigger: () => {
              this.spawnLightningLine(lx, ly - 240, lx, ly, '#d4b8ff', 4.5);
              this.spawnShockwave(lx, ly, 76, '#6b4ce6', 0.3);
              if (Math.hypot(this.px - lx, this.py - ly) <= 74) {
                this.damagePlayer(this.stats.maxHp * 0.16);
              }
            },
          });
        }
      }
    }

    // 道侣/师父助战 & 宗门同门 AI 更新
    for (const al of this.allies) {
      const oldX = al.x, oldY = al.y;
      al.fireCd -= dt;
      al.healCd -= dt;
      const dx = this.px - 60 - al.x;
      const dy = this.py - al.y;
      const dToPlayer = Math.hypot(dx, dy);
      if (dToPlayer > 95) {
        al.x += (dx / dToPlayer) * 165 * dt;
        al.y += (dy / dToPlayer) * 165 * dt;
      }
      al.motion.move(al.x - oldX, al.y - oldY, dt);
      const target = this.getNearestEnemy(al.x, al.y);
      if (target && al.fireCd <= 0) {
        al.fireCd = 0.78;
        const a = Math.atan2(target.y - al.y, target.x - al.x);
        al.motion.attack(a);
        this.projectiles.push({
          x: al.x,
          y: al.y,
          vx: Math.cos(a) * 520,
          vy: Math.sin(a) * 520,
          radius: 8,
          damage: al.atk,
          fromPlayer: true,
          color: '#2e8b7d',
          life: 1.15,
          pierce: 1,
          hitIds: new Set(),
          school: al.school,
          isSword: true,
        });
      }
      if (al.healCd <= 0 && this.hp < this.stats.maxHp * 0.8) {
        al.healCd = 7.5;
        const heal = Math.round(this.stats.maxHp * 0.1);
        this.hp = Math.min(this.stats.maxHp, this.hp + heal);
        this.spawnText(this.px, this.py - 34, `${al.name} 疗伤 +${heal}`, '#2d8659', 13);
      }
    }

    // 环境粒子漂移
    const theme = this.getRegionTheme();
    for (const ap of this.ambientParticles) {
      ap.x = (ap.x + ap.vx * dt + ARENA_W) % ARENA_W;
      ap.y = (ap.y + theme.vy * dt + ARENA_H) % ARENA_H;
    }

    // 召唤物（木修花妖）更新
    for (let i = this.minions.length - 1; i >= 0; i--) {
      const mn = this.minions[i];
      mn.life -= dt;
      mn.fireCd -= dt;
      if (mn.life <= 0) {
        this.minions.splice(i, 1);
        continue;
      }
      const oldX = mn.x, oldY = mn.y;
      const t = this.getNearestEnemy(mn.x, mn.y);
      if (t) {
        const d = Math.hypot(t.x - mn.x, t.y - mn.y);
        if (d > 140) {
          mn.x += ((t.x - mn.x) / d) * 120 * dt;
          mn.y += ((t.y - mn.y) / d) * 120 * dt;
        }
        if (mn.fireCd <= 0) {
          mn.fireCd = 0.72;
          const a = Math.atan2(t.y - mn.y, t.x - mn.x);
          mn.motion.attack(a);
          this.projectiles.push({
            x: mn.x,
            y: mn.y,
            vx: Math.cos(a) * 440,
            vy: Math.sin(a) * 440,
            radius: 6,
            damage: mn.damage,
            fromPlayer: true,
            color: '#2d8659',
            life: 1.1,
            pierce: 0,
            hitIds: new Set(),
            school: 'wood',
            applyStatus: 'poison',
          });
        }
      }
      mn.motion.move(mn.x - oldX, mn.y - oldY, dt);
    }

    // 小李飞剑
    if (this.hasDestiny('destiny_xiaoli') && this.enemies.length > 0) {
      this.xiaoliTimer -= dt;
      if (this.xiaoliTimer <= 0) {
        this.xiaoliTimer = 1.1;
        const t = this.getNearestEnemy();
        if (t) {
          const a = Math.atan2(t.y - this.py, t.x - this.px);
          this.projectiles.push({
            x: this.px,
            y: this.py,
            vx: Math.cos(a) * 540,
            vy: Math.sin(a) * 540,
            radius: 8,
            damage: this.stats.atk * 0.85,
            fromPlayer: true,
            color: '#c9922b',
            life: 1.4,
            pierce: 0,
            hitIds: new Set(),
            school: 'sword',
            homing: true,
            isSword: true,
          });
        }
      }
    }

    // 剑灵入门 / 剑灵进阶
    if (this.hasDestiny('destiny_sword_spirit') && this.enemies.length > 0) {
      this.swordSpiritTimer -= dt;
      if (this.swordSpiritTimer <= 0) {
        const adv = this.hasDestiny('destiny_sword_spirit_adv');
        this.swordSpiritTimer = adv ? 1.6 : 2.4;
        const cnt = adv ? 8 : 4;
        for (let i = 0; i < cnt; i++) {
          const a = ((Math.PI * 2) / cnt) * i + this.lastTs * 0.001;
          this.projectiles.push({
            x: this.px,
            y: this.py,
            vx: Math.cos(a) * (adv ? 520 : 440),
            vy: Math.sin(a) * (adv ? 520 : 440),
            radius: 9,
            damage: this.stats.atk * (adv ? 1.25 : 0.9),
            fromPlayer: true,
            color: adv ? '#c9922b' : '#2e8b7d',
            life: 1.2,
            pierce: 2,
            hitIds: new Set(),
            school: 'sword',
            homing: adv,
            isSword: true,
          });
        }
      }
    }

    // 神通持续期间效果（覆盖六流派）
    if (this.ultActiveTimer > 0) {
      this.ultActiveTimer -= dt;
      this.ultTickTimer -= dt;
      if (this.ultTickTimer <= 0 && this.enemies.length > 0) {
        const sk = this.save.equipped.ultimate;
        const m = sk ? this.calcSkillMetrics(sk) : { damage: this.stats.atk * 1.5, critBonus: 10 };
        if (this.ultSchool === 'sword') {
          this.ultTickTimer = 0.14;
          for (let i = 0; i < 3; i++) {
            const target = this.enemies[Math.floor(Math.random() * this.enemies.length)];
            const sx = this.px + (Math.random() - 0.5) * 180;
            const sy = this.py + (Math.random() - 0.5) * 140;
            const a = Math.atan2(target.y - sy, target.x - sx);
            this.projectiles.push({
              x: sx,
              y: sy,
              vx: Math.cos(a) * 680,
              vy: Math.sin(a) * 680,
              radius: 10,
              damage: m.damage * 0.55,
              fromPlayer: true,
              color: '#1b6f63',
              life: 1.0,
              pierce: 1,
              hitIds: new Set(),
              school: 'sword',
              isSword: true,
            });
          }
        } else if (this.ultSchool === 'fire') {
          this.ultTickTimer = 0.34;
          const target = this.enemies[Math.floor(Math.random() * this.enemies.length)];
          const tx = target.x + (Math.random() - 0.5) * 70;
          const ty = target.y + (Math.random() - 0.5) * 70;
          this.spawnBurst(tx, ty, '#d94e28', 18);
          for (const e of [...this.enemies]) {
            if (Math.hypot(e.x - tx, e.y - ty) <= 105) {
              this.damageEnemy(e, m.damage * 0.8, 'fire', 12);
            }
          }
        } else if (this.ultSchool === 'thunder') {
          this.ultTickTimer = 0.3;
          const target = this.enemies[Math.floor(Math.random() * this.enemies.length)];
          this.spawnThunderBolt(target.x, target.y, m.damage * 0.9, 25, false);
        } else if (this.ultSchool === 'blade') {
          this.ultTickTimer = 0.42;
          const target = this.getNearestEnemy();
          const a = target ? Math.atan2(target.y - this.py, target.x - this.px) : this.aimAngle;
          this.projectiles.push({
            x: this.px,
            y: this.py,
            vx: Math.cos(a) * 520,
            vy: Math.sin(a) * 520,
            radius: 36,
            damage: m.damage * 0.9,
            fromPlayer: true,
            color: '#9e1f1f',
            life: 0.75,
            pierce: 9,
            hitIds: new Set(),
            school: 'blade',
            lifestealPct: 0.15,
            isBlade: true,
          });
        } else if (this.ultSchool === 'wind') {
          this.ultTickTimer = 0.45;
          const a = Math.random() * Math.PI * 2;
          this.projectiles.push({
            x: this.px,
            y: this.py,
            vx: Math.cos(a) * 240,
            vy: Math.sin(a) * 240,
            radius: 30,
            damage: m.damage * 0.75,
            fromPlayer: true,
            color: '#3ba68c',
            life: 2.2,
            pierce: 99,
            hitIds: new Set(),
            school: 'wind',
            isTornado: true,
          });
        } else {
          // 木修神通持续回血
          this.ultTickTimer = 0.65;
          const heal = Math.round(this.stats.maxHp * 0.06);
          this.hp = Math.min(this.stats.maxHp, this.hp + heal);
          this.spawnBurst(this.px, this.py, '#2d8659', 8);
        }
      }
    }

    // 延迟飞剑
    for (let i = this.delayedBlades.length - 1; i >= 0; i--) {
      const b = this.delayedBlades[i];
      b.delay -= dt;
      if (b.delay <= 0) {
        const t = this.getNearestEnemy(b.x, b.y);
        const a = t ? Math.atan2(t.y - b.y, t.x - b.x) : this.aimAngle;
        this.projectiles.push({
          x: b.x,
          y: b.y,
          vx: Math.cos(a) * 600,
          vy: Math.sin(a) * 600,
          radius: 9,
          damage: b.damage,
          fromPlayer: true,
          color: b.color,
          life: 1.0,
          pierce: 1,
          hitIds: new Set(),
          school: 'sword',
          isSword: true,
        });
        this.delayedBlades.splice(i, 1);
      }
    }

    // 预警圈
    for (let i = this.telegraphs.length - 1; i >= 0; i--) {
      const tg = this.telegraphs[i];
      tg.elapsed += dt;
      if (tg.elapsed >= tg.duration) {
        this.telegraphs.splice(i, 1);
        if (tg.owner === undefined || this.enemies.some(e => e.id === tg.owner)) tg.onTrigger();
      }
    }

    // 敌人更新
    for (const e of [...this.enemies]) {
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.bleedTimer > 0) {
        e.bleedTimer -= dt;
        if (e.bleedTimer <= 0) e.bleedStacks = 0;
      }
      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        e.burnTick += dt;
        if (e.burnTick >= 0.7) {
          e.burnTick = 0;
          const bDmg = Math.max(3, Math.round(this.stats.atk * 0.22 * e.burnStacks));
          this.recordHit(e, bDmg);
          this.ultCharge = Math.min(this.ultNeed, this.ultCharge + 0.5);
          this.spawnText(e.x, e.y - e.radius, `灼 ${bDmg}`, '#d94e28', 11);
          if (e.hp <= 0) {
            this.onEnemyKilled(e);
            continue;
          }
        }
        if (e.burnTimer <= 0) e.burnStacks = 0;
      }
      if (e.poisonTimer > 0) {
        e.poisonTimer -= dt;
        e.poisonTick += dt;
        if (e.poisonTick >= 0.65) {
          e.poisonTick = 0;
          const pDmg = Math.max(3, Math.round(this.stats.atk * 0.2 * e.poisonStacks));
          this.recordHit(e, pDmg);
          this.spawnText(e.x, e.y - e.radius, `毒 ${pDmg}`, '#2d8659', 11);
          if (e.hp <= 0) {
            this.onEnemyKilled(e);
            continue;
          }
        }
        if (e.poisonTimer <= 0) e.poisonStacks = 0;
      }

      if (e.armorBreakTimer > 0) {
        e.armorBreakTimer -= dt;
        if (e.armorBreakTimer <= 0) e.armorBreakStacks = 0;
      }
      if (e.chillTimer > 0) {
        e.chillTimer -= dt;
      }

      const aiDt = e.chillTimer > 0 ? dt * 0.48 : dt;
      const oldX = e.x, oldY = e.y;
      this.updateEnemyAI(e, aiDt);
      e.motion.move(e.x - oldX, e.y - oldY, aiDt);
      if (!e.motion.moving && !e.motion.strike) e.motion.facing = this.px < e.x ? -1 : 1;

      if (Math.hypot(e.x - this.px, e.y - this.py) < e.radius + 15) {
        if (!this.invulnTimer) e.motion.attack(Math.atan2(this.py - e.y, this.px - e.x));
        this.damagePlayer(e.tpl.atk);
      }
    }

    // 弹幕碰撞
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.homing && p.fromPlayer) {
        const t = this.getNearestEnemy(p.x, p.y);
        if (t) {
          const desired = Math.atan2(t.y - p.y, t.x - p.x);
          const spd = Math.hypot(p.vx, p.vy);
          p.vx += (Math.cos(desired) * spd - p.vx) * Math.min(1, dt * 8);
          p.vy += (Math.sin(desired) * spd - p.vy) * Math.min(1, dt * 8);
        }
      }
      const speedFactor =
        !p.fromPlayer && this.domainActiveTimer > 0 && this.save.equippedDomain === 'domain_water' ? 0.4 : 1;
      p.x += p.vx * dt * speedFactor;
      p.y += p.vy * dt * speedFactor;

      if (p.life <= 0 || p.x < -40 || p.x > ARENA_W + 40 || p.y < -40 || p.y > ARENA_H + 40) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.fromPlayer) {
        let remove = false;
        for (const e of [...this.enemies]) {
          if (p.hitIds.has(e.id)) continue;
          if (Math.hypot(p.x - e.x, p.y - e.y) <= p.radius + e.radius) {
            p.hitIds.add(e.id);
            let dmg = p.damage;
            if (p.isSpecialDetonate && e.bleedStacks > 0) {
              dmg *= 1 + e.bleedStacks * 0.25;
              this.ultCharge = Math.min(this.ultNeed, this.ultCharge + e.bleedStacks);
              e.bleedStacks = 0;
              this.cdSpecial = Math.max(0.4, this.cdSpecial - 0.5);
            }
            this.damageEnemy(e, dmg, p.school || 'sword', p.critBonus || 0, p.lifestealPct || 0);
            if (p.applyStatus) this.applyStatus(e, p.applyStatus);
            if (p.mpRestore) this.mp = Math.min(this.stats.maxMp, this.mp + p.mpRestore);

            // 神词条：命中分裂子弹幕
            if (p.splitCount && p.splitCount > 0) {
              const baseA = Math.atan2(p.vy, p.vx);
              for (let s = 0; s < p.splitCount; s++) {
                const sa = baseA + (s === 0 ? 0.55 : -0.55);
                this.projectiles.push({
                  x: p.x,
                  y: p.y,
                  vx: Math.cos(sa) * 520,
                  vy: Math.sin(sa) * 520,
                  radius: Math.max(6, p.radius * 0.7),
                  damage: p.damage * 0.55,
                  fromPlayer: true,
                  color: p.color,
                  life: 0.65,
                  pierce: 0,
                  hitIds: new Set([e.id]),
                  school: p.school,
                  homing: true,
                  isSword: p.isSword,
                });
              }
              p.splitCount = 0;
            }

            if (p.explodeRadius) {
              this.spawnBurst(p.x, p.y, '#d94e28', 10);
              this.spawnShockwave(p.x, p.y, p.explodeRadius, '#d94e28', 0.24);
              for (const other of [...this.enemies]) {
                if (other.id !== e.id && Math.hypot(other.x - p.x, other.y - p.y) <= p.explodeRadius) {
                  this.damageEnemy(other, p.damage * 0.55, 'fire', 0);
                  this.applyStatus(other, 'burn');
                }
              }
            }
            if (p.chainCount && p.chainCount > 0) {
              const next = this.enemies.find(
                (other) => !p.hitIds.has(other.id) && Math.hypot(other.x - e.x, other.y - e.y) < 190
              );
              if (next) {
                this.spawnLightningLine(e.x, e.y, next.x, next.y, '#9c86ff', 2.5);
                p.chainCount--;
                const a = Math.atan2(next.y - p.y, next.x - p.x);
                const spd = Math.hypot(p.vx, p.vy);
                p.vx = Math.cos(a) * spd;
                p.vy = Math.sin(a) * spd;
                continue;
              }
            }

            if (p.pierce > 0) {
              p.pierce--;
            } else {
              remove = true;
              break;
            }
          }
        }
        if (remove) this.projectiles.splice(i, 1);
      } else {
        if (Math.hypot(p.x - this.px, p.y - this.py) <= p.radius + 13) {
          this.damagePlayer(p.damage);
          this.projectiles.splice(i, 1);
        }
      }
    }

    this.updateEffects(dt);
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.pushHud();
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.trailPoints.length - 1; i >= 0; i--) {
      this.trailPoints[i].life -= dt;
      if (this.trailPoints[i].life <= 0) this.trailPoints.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y -= 34 * dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const p = 1 - Math.max(0, sw.life / sw.maxLife);
      sw.radius = 12 + (sw.maxRadius - 12) * p;
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }
    for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
      this.lightningBolts[i].life -= dt;
      if (this.lightningBolts[i].life <= 0) this.lightningBolts.splice(i, 1);
    }
    for (let i = this.artifactVfx.length - 1; i >= 0; i--) {
      this.artifactVfx[i].life -= dt;
      if (this.artifactVfx[i].life <= 0) this.artifactVfx.splice(i, 1);
    }
    if (this.ultBanner) {
      this.ultBanner.life -= dt;
      if (this.ultBanner.life <= 0) this.ultBanner = null;
    }
  }

  private updateEnemyAI(e: EnemyEntity, dt: number): void {
    const dx = this.px - e.x;
    const dy = this.py - e.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    const angle = Math.atan2(dy, dx);

    if (e.charging) {
      e.charging.timer -= dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.x = Math.max(40, Math.min(ARENA_W - 40, e.x));
      e.y = Math.max(40, Math.min(ARENA_H - 40, e.y));
      if (e.charging.timer <= 0) e.charging = undefined;
      return;
    }

    if (e.tpl.behavior === 'chaser') {
      e.x += (dx / dist) * e.tpl.speed * dt;
      e.y += (dy / dist) * e.tpl.speed * dt;
    } else if (e.tpl.behavior === 'ranged') {
      if (dist > 230) {
        e.x += (dx / dist) * e.tpl.speed * dt;
        e.y += (dy / dist) * e.tpl.speed * dt;
      } else if (dist < 140) {
        e.x -= (dx / dist) * e.tpl.speed * 0.6 * dt;
        e.y -= (dy / dist) * e.tpl.speed * 0.6 * dt;
      }
      e.aiTimer -= dt;
      if (e.aiTimer <= 0) {
        e.motion.attack(angle);
        e.aiTimer = 2.0 + Math.random() * 0.7;
        this.fireEnemyBullet(e.x, e.y, angle, 240, e.tpl.atk, '#b83b2a', 7);
      }
    } else if (e.tpl.behavior === 'charger') {
      e.x += (dx / dist) * e.tpl.speed * 0.75 * dt;
      e.y += (dy / dist) * e.tpl.speed * 0.75 * dt;
      e.aiTimer -= dt;
      if (e.aiTimer <= 0 && dist < 340) {
        e.aiTimer = 3.2;
        const tx = this.px;
        const ty = this.py;
        this.telegraphs.push({
          kind: 'line',
          x: e.x,
          y: e.y,
          x2: tx,
          y2: ty,
          radius: 18,
          duration: 0.65,
          elapsed: 0,
          onTrigger: () => {
            if (e.hp <= 0) return;
            const a = Math.atan2(ty - e.y, tx - e.x);
            e.vx = Math.cos(a) * 430;
            e.vy = Math.sin(a) * 430;
            e.motion.attack(a);
            e.charging = { tx, ty, timer: 0.55 };
          },
        });
      }
    } else {
      // 所有山海经 Boss 通用走位 + 按行为差异化弹幕循环
      if (dist > 195) {
        e.x += (dx / dist) * e.tpl.speed * dt;
        e.y += (dy / dist) * e.tpl.speed * dt;
      }
      e.aiTimer -= dt;
      if (e.aiTimer <= 0 && e.tpl.behavior === 'frontier_lord') {
        this.castFrontierSkill(e, angle);
      } else if (e.aiTimer <= 0) {
        e.motion.attack(angle);
        e.aiPhase = (e.aiPhase + 1) % 3;
        const highTier = e.tpl.realmLevel >= 3;
        const bSpeed = 240 + Math.min(130, e.tpl.realmLevel * 16);

        if (e.aiPhase === 0) {
          e.aiTimer = highTier ? 1.85 : 2.15;
          const half = highTier ? 3 : 2;
          for (let i = -half; i <= half; i++) {
            this.fireEnemyBullet(e.x, e.y, angle + i * 0.19, bSpeed, e.tpl.atk, e.tpl.accentColor, 8);
          }
        } else if (e.aiPhase === 1) {
          e.aiTimer = highTier ? 2.1 : 2.5;
          const circles = e.tpl.behavior === 'boss_yinglong' ? 5 : highTier ? 4 : 2;
          for (let k = 0; k < circles; k++) {
            const rx = this.px + (k === 0 ? 0 : (Math.random() - 0.5) * 230);
            const ry = this.py + (k === 0 ? 0 : (Math.random() - 0.5) * 190);
            this.telegraphs.push({
              kind: 'circle',
              x: rx,
              y: ry,
              radius: highTier ? 84 : 76,
              duration: highTier ? 0.82 : 0.92,
              elapsed: 0,
              onTrigger: () => {
                this.spawnBurst(rx, ry, e.tpl.accentColor, 18);
                if (Math.hypot(this.px - rx, this.py - ry) <= (highTier ? 84 : 76)) {
                  this.damagePlayer(e.tpl.atk * 1.45);
                }
              },
            });
          }
        } else {
          e.aiTimer = highTier ? 2.0 : 2.4;
          if (e.tpl.behavior === 'boss_dangkang' || e.tpl.behavior === 'boss_gouchen' || e.tpl.behavior === 'boss_yinglong') {
            // 蓄力神威冲锋 + 尾迹弹幕
            const tx = this.px;
            const ty = this.py;
            this.telegraphs.push({
              kind: 'line',
              x: e.x,
              y: e.y,
              x2: tx,
              y2: ty,
              radius: 36,
              duration: 0.7,
              elapsed: 0,
              onTrigger: () => {
                if (e.hp <= 0) return;
                const a = Math.atan2(ty - e.y, tx - e.x);
                e.vx = Math.cos(a) * 540;
                e.vy = Math.sin(a) * 540;
                e.motion.attack(a);
                e.charging = { tx, ty, timer: 0.62 };
              },
            });
          } else {
            // 环形天威弹幕（高阶附带瞬移突袭）
            if (highTier || e.tpl.behavior === 'boss_shanhui') {
              const side = Math.random() * Math.PI * 2;
              e.x = Math.max(80, Math.min(ARENA_W - 80, this.px + Math.cos(side) * 230));
              e.y = Math.max(80, Math.min(ARENA_H - 80, this.py + Math.sin(side) * 200));
              this.spawnBurst(e.x, e.y, e.tpl.accentColor, 20);
            }
            const ring = highTier ? 16 : 12;
            const base = this.lastTs * 0.002;
            for (let i = 0; i < ring; i++) {
              this.fireEnemyBullet(e.x, e.y, base + (Math.PI * 2 * i) / ring, bSpeed * 0.85, e.tpl.atk * 0.9, '#b83b2a', 8);
            }
          }
        }
      }
    }

    e.x = Math.max(36, Math.min(ARENA_W - 36, e.x));
    e.y = Math.max(36, Math.min(ARENA_H - 36, e.y));
  }

  private castFrontierSkill(e: EnemyEntity, angle: number) {
    const region = this.config.frontier!;
    const boss = FRONTIERS[region].boss;
    const phase = e.aiPhase;
    const tier = e.tpl.realmLevel;
    const { x, y } = e;
    const tx = this.px, ty = this.py;
    const delay = 1.12 - tier * 0.03;
    const speed = 195 + tier * 12;
    const count = 8 + 2 * Math.floor(tier / 3);
    const tau = Math.PI * 2;
    e.aiTimer = 2.95 - tier * 0.07;
    e.aiPhase = 1 - phase;
    e.motion.attack(angle);
    this.ultBanner = { text: boss.name + ' · ' + boss.skills[phase], color: boss.color, life: 1.6, maxLife: 1.6 };

    // Freeze target positions at cast time. Warning geometry also defines the hit area.
    const warn = (a: number, b: number, radius: number, duration: number,
                  release?: () => void, end?: [number, number]) => {
      const [u, v] = end ?? [a, b];
      this.telegraphs.push({
        kind: end ? 'line' : 'circle', x: a, y: b, x2: u, y2: v,
        color: boss.color, owner: e.id, radius, duration, elapsed: 0,
        onTrigger: () => {
          if (e.hp <= 0 || this.finished) return;
          const dx = u - a, dy = v - b;
          const t = Math.max(0, Math.min(1, ((this.px-a)*dx + (this.py-b)*dy) / (dx*dx+dy*dy || 1)));
          if (Math.hypot(this.px-a-t*dx, this.py-b-t*dy) <= radius) this.damagePlayer(e.tpl.atk * 1.2);
          const steps = end ? 12 : 1;
          for (let i = 0; i < steps; i++) {
            this.spawnBurst(a + dx*i/steps, b + dy*i/steps, boss.color, end ? 4 : 18);
          }
          release?.();
        },
      });
    };
    const shot = (sx: number, sy: number, a: number) =>
      this.fireEnemyBullet(sx, sy, a, speed, e.tpl.atk * 0.88, boss.color, 9);
    const ring = (cx: number, cy: number, offset: number) => {
      for (let i = 0; i < count; i++) shot(cx, cy, offset + i*tau/count);
    };
    const line = (cx: number, cy: number, a: number, length: number, wait: number) => {
      const dx = Math.cos(a) * length/2, dy = Math.sin(a) * length/2;
      warn(cx-dx, cy-dy, 25, wait, undefined, [cx+dx, cy+dy]);
    };

    switch (boss.id) {
      case 'boss_abyss_king':
        if (!phase) {
          for (const i of [-1, 0, 1]) warn(tx - i*104*Math.sin(angle), ty + i*104*Math.cos(angle), 68, delay+i*0.17);
        } else {
          warn(x, y, 58, delay, () => ring(x, y, angle));
          warn(x, y, 38, delay+0.42, () => ring(x, y, angle+Math.PI/count));
        }
        break;
      case 'boss_sun_lion':
        if (!phase) {
          for (const a of [angle-0.6, angle, angle+0.6]) {
            line(x + 275*Math.cos(a), y + 275*Math.sin(a), a, 550, delay);
          }
        } else warn(tx, ty, 96, delay+0.15, () => ring(tx, ty, angle));
        break;
      case 'boss_glacier_wyrm':
        if (!phase) {
          line(tx, ty, angle, 530, delay);
          line(tx, ty, angle+Math.PI/2, 530, delay+0.22);
        } else {
          for (let i = -2; i <= 2; i++) {
            const sx = x - i*73*Math.sin(angle), sy = y + i*73*Math.cos(angle);
            warn(sx, sy, 19, delay, () => shot(sx, sy, angle));
          }
        }
        break;
      case 'boss_root_king':
        if (!phase) {
          warn(tx, ty, 52, delay);
          for (let i = 0; i < 6; i++) {
            const a = i*tau/6 + angle;
            warn(tx + Math.cos(a)*154, ty + Math.sin(a)*154, 47, delay+0.35);
          }
        } else {
          for (let i = 0; i < count; i++) {
            const a = angle + i*tau/count;
            const sx = tx + Math.cos(a)*215, sy = ty + Math.sin(a)*215;
            warn(sx, sy, 17, delay, () => shot(sx, sy, a+Math.PI));
          }
        }
    }
  }

  private fireEnemyBullet(
    x: number,
    y: number,
    angle: number,
    speed: number,
    damage: number,
    color: string,
    radius: number
  ): void {
    this.projectiles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius,
      damage,
      fromPlayer: false,
      color,
      life: 3.2,
      pierce: 0,
      hitIds: new Set(),
    });
  }

  // Pointer aiming uses the same unshaken camera as the renderer.
  private camera(width: number, height: number) {
    const zoom = Math.min(1, Math.max(0.68, height / 680));
    const offset = height < 500 ? 0.57 : 0.5;
    const w = width / zoom, h = height / zoom;
    return {
      zoom,
      camX: Math.max(-40, Math.min(ARENA_W - w + 40, this.px - w / 2)),
      camY: Math.max(-40, Math.min(ARENA_H - h + 40, this.py - h * offset)),
    };
  }

  private render(): void {
    const ctx = this.ctx;
    const { width: vw, height: vh } = this.canvas.getBoundingClientRect();
    let { camX, camY, zoom } = this.camera(vw, vh);

    if (this.shakeTimer > 0) {
      camX += (Math.random() - 0.5) * this.shakeAmp * 2;
      camY += (Math.random() - 0.5) * this.shakeAmp * 2;
    }

    const theme = this.getRegionTheme();
    ctx.fillStyle = theme.outer;
    ctx.fillRect(0, 0, vw, vh);

    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);

    ctx.fillStyle = theme.floor;
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    const abyss = Boolean(this.config.tribulation || this.config.towerFloor) ||
      (this.config.realmLevel >= 7 && !this.config.duelNpc && !this.config.sectWar);
    const outdoors = this.totalStages > 1 && this.stageIndex < this.totalStages;
    paintArena(ctx, this.config.rift ? realms[this.config.rift.theme][2] : abyss ? 'abyss' : outdoors ? 'woods' : 'court', ARENA_W, ARENA_H, theme.floor);
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, ARENA_W - 20, ARENA_H - 20);

    if (this.riftZones.length) {
      ctx.save();
      ctx.textAlign='center';
      ctx.font='bold 15px serif';
      for (const zone of this.riftZones) {
        ctx.fillStyle=zone.spring?'#11cbae33':'#fd52263d';
        ctx.strokeStyle=zone.spring?'#7affe1':'#ff8964';
        ctx.lineWidth=2;
        ctx.beginPath();
        ctx.arc(zone.x,zone.y,66,0,Math.PI*2);
        ctx.fill();ctx.stroke();
        ctx.fillStyle=ctx.strokeStyle;
        ctx.fillText(zone.spring?'聚灵':'蚀骨',zone.x,zone.y+4);
        ctx.beginPath();
        ctx.arc(zone.x,zone.y,42+6*Math.sin(this.elapsed*3),0,Math.PI*2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 各洲专属环境粒子（竹叶/火星/紫电/仙尘）
    for (const ap of this.ambientParticles) {
      ctx.globalAlpha = ap.alpha;
      ctx.fillStyle = theme.particle;
      ctx.beginPath();
      if (outdoors && !abyss) {
        const turn = this.elapsed * 1.8 + ap.vx;
        ctx.ellipse(ap.x, ap.y, ap.size * 1.5, ap.size * 0.38, turn, 0, Math.PI * 2);
      } else ctx.arc(ap.x, ap.y, ap.size * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 下一关灵渊传送阵渲染
    if (this.nextStagePortal) {
      const pt = this.nextStagePortal;
      const t = this.lastTs * 0.0025;
      const isBossNext = this.stageIndex + 1 === this.totalStages;
      const pColor = isBossNext ? '#ff5722' : '#2de37e';
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.rotate(t);
      ctx.beginPath();
      ctx.arc(0, 0, pt.radius, 0, Math.PI * 2);
      ctx.fillStyle = isBossNext ? 'rgba(255, 87, 34, 0.22)' : 'rgba(45, 227, 126, 0.22)';
      ctx.fill();
      ctx.strokeStyle = pColor;
      ctx.lineWidth = 4;
      ctx.setLineDash([14, 8]);
      ctx.stroke();
      ctx.rotate(-t * 2.2);
      ctx.beginPath();
      ctx.arc(0, 0, pt.radius * 0.62, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffd35c';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.font = '800 13px "Songti SC", serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = pColor;
      ctx.fillText(
        isBossNext ? '✦ 踏入传送阵 · 终极 Boss 关 ✦' : `✦ 踏入传送阵 · 第 ${this.stageIndex + 1} 关 ✦`,
        pt.x,
        pt.y - pt.radius - 12
      );
      ctx.restore();
    }

    if (this.ultActiveTimer > 0) {
      drawMandala(ctx, this.ultSchool, this.px, this.py, 155, this.elapsed,
        Math.min(0.76, this.ultActiveTimer * 2));
    }
    this.spellEffects.draw(ctx, this.elapsed);

    // 预警圈
    for (const tg of this.telegraphs) {
      if (tg.owner !== undefined && !this.enemies.some(e => e.id === tg.owner)) continue;
      const p = Math.min(1, tg.elapsed / tg.duration);
      ctx.save();
      if (tg.kind === 'circle') {
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(184, 59, 42, ${0.12 + p * 0.24})`;
        ctx.fill();
        ctx.strokeStyle = tg.color ?? 'rgba(184, 59, 42, 0.85)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.radius * p, 0, Math.PI * 2);
        ctx.strokeStyle = tg.color ?? 'rgba(184, 59, 42, 0.45)';
        ctx.stroke();
        if (tg.color) {
          ctx.translate(tg.x, tg.y);
          ctx.rotate(p * Math.PI / 2);
          ctx.fillStyle = tg.color;
          for (let i = 0; i < 8; i++) {
            ctx.rotate(Math.PI / 4);
            ctx.beginPath();
            ctx.moveTo(tg.radius + 5, 0);
            ctx.lineTo(tg.radius - 3, -3);
            ctx.lineTo(tg.radius - 3, 3);
            ctx.fill();
          }
        }
      } else if (tg.x2 !== undefined && tg.y2 !== undefined) {
        ctx.beginPath();
        ctx.moveTo(tg.x, tg.y);
        ctx.lineTo(tg.x2, tg.y2);
        ctx.strokeStyle = `rgba(184, 59, 42, ${0.22 + p * 0.55})`;
        ctx.lineWidth = tg.radius * (tg.color ? 2 : 1.3);
        ctx.lineCap = 'round';
        ctx.stroke();
        if (tg.color) {
          ctx.lineWidth = 3;
          ctx.setLineDash([14, 8]);
          ctx.lineDashOffset = -p * 66;
          ctx.strokeStyle = tg.color;
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Only the render queue retains the fallen. They cannot deal damage or receive hits.
    for (const { enemy: e, age } of this.fallen) {
      ctx.save();
      ctx.translate(e.x, e.y + e.radius * 0.9);
      drawActor(ctx, e.actor, monsterSize(e.radius, e.actor), this.elapsed, e.motion, false, age / DEATH_TIME);
      ctx.restore();
    }

    for (const tr of this.trailPoints) {
      ctx.save();
      ctx.translate(tr.x, tr.y + 20);
      ctx.globalAlpha = tr.life * 0.75;
      drawActor(ctx, { school: this.save.equipped.attack?.school || 'sword', gear: this.save.equippedGear ?? {} }, 70, this.elapsed, this.motion);
      ctx.restore();
    }

    for (const mn of this.minions) {
      ctx.save();
      ctx.translate(mn.x, mn.y + mn.radius);
      ctx.globalAlpha = 0.84;
      const actor = mn.kind === 'ghost' ? 'ghost_sword' : mn.kind === 'earth' ? 'golem_demon'
        : { school: 'wood', gender: '女' } as const;
      drawActor(ctx, actor, mn.radius * 3.2, this.elapsed, mn.motion, false, Math.max(0, 1 - mn.life / DEATH_TIME));
      ctx.restore();
    }

    // 道侣/师父与宗门助战友军精灵

    for (const al of this.allies) {
      drawHeroSprite(ctx, al.x, al.y, this.aimAngle, al.school, this.elapsed, false, false, false, al.motion, al.gender);
      ctx.fillStyle = '#2e8b7d';
      ctx.font = '700 10px "Songti SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(al.name, al.x, al.y - 56);
    }

    // 延迟飞剑
    for (const b of this.delayedBlades) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-10, -5);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-10, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 敌人（采用山海经水墨精灵绘制）
    const nowSec = this.elapsed;

    // 地面爆装与暗黑冲天光柱渲染
    for (const d of this.groundDrops) {
      const drawY = d.y - d.z;
      // 冲天光柱（橙装/绿装/红装/高阶宝石）
      if (d.beamHeight > 0) {
        const pulse = 0.65 + Math.sin(nowSec * 6 + d.id) * 0.25;
        const grad = ctx.createLinearGradient(d.x, drawY, d.x, drawY - d.beamHeight);
        grad.addColorStop(0, d.color);
        grad.addColorStop(0.55, `${d.color}88`);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.fillStyle = grad;
        ctx.fillRect(d.x - (d.beamHeight > 200 ? 11 : 7), drawY - d.beamHeight, d.beamHeight > 200 ? 22 : 14, d.beamHeight);
        ctx.restore();
      }
      // 地面光圈与宝物图标
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(d.x, d.y + 4, 11, 5, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(d.x, drawY, d.kind === 'gold' ? 5 : 8, 0, Math.PI * 2);
      ctx.fillStyle = d.color;
      ctx.fill();
      ctx.strokeStyle = '#fff9e6';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      if (d.beamHeight >= 70) {
        ctx.font = '700 11px sans-serif';
        ctx.textAlign = 'center';
        const tw = ctx.measureText(d.label).width + 10;
        ctx.fillStyle = 'rgba(18, 16, 14, 0.82)';
        ctx.fillRect(d.x - tw / 2, drawY - 26, tw, 16);
        ctx.fillStyle = d.color;
        ctx.fillText(d.label, d.x, drawY - 14);
      }
      ctx.restore();
    }

    for (const e of this.enemies) {
      // 暗黑精英蓝/金底盘光环
      if (e.eliteTier === 'blue' || e.eliteTier === 'gold') {
        ctx.save();
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 7 + Math.sin(nowSec * 5) * 2, 0, Math.PI * 2);
        ctx.strokeStyle = e.eliteTier === 'gold' ? '#ffd35c' : '#5aa9ff';
        ctx.lineWidth = e.eliteTier === 'gold' ? 3 : 2.2;
        ctx.stroke();
        ctx.restore();
      }

      drawMonsterSprite(ctx, e.tpl, e.x, e.y, e.radius, nowSec, e.hitFlash > 0, e.actor, e.motion);

      // 精英护盾无敌罩
      if (e.shieldActiveTimer && e.shieldActiveTimer > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 11, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(90, 169, 255, 0.22)';
        ctx.fill();
        ctx.strokeStyle = '#7bd5ff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }

      if (!e.tpl.isBoss) {
        const height = monsterSize(e.radius, e.actor);
        const barY = e.y + e.radius * 0.9 - height * (typeof e.actor === 'string' ? 0.81 : 1) - 8;
        const bw = e.radius * 2.2;
        ctx.fillStyle = 'rgba(31, 29, 26, 0.35)';
        ctx.fillRect(e.x - bw / 2, barY, bw, 5);
        ctx.fillStyle = e.eliteTier === 'gold' ? '#ffd35c' : e.eliteTier === 'blue' ? '#5aa9ff' : '#b83b2a';
        ctx.fillRect(e.x - bw / 2, barY, bw * Math.max(0, e.hp / e.maxHp), 5);

        if (e.eliteAffixes && e.eliteAffixes.length > 0) {
          ctx.font = '700 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.shadowColor = '#170b00';
          ctx.shadowBlur = 3;
          ctx.fillStyle = e.eliteTier === 'gold' ? '#ffd35c' : '#7ec4ff';
          ctx.fillText(
            `[${e.eliteAffixes.map((a) => ELITE_AFFIX_LABEL[a]).join('·')}]`,
            e.x,
            barY - 5
          );
          ctx.shadowBlur = 0;
        }
      }

      if (e.bleedStacks > 0 || e.burnStacks > 0 || e.poisonStacks > 0) {
        ctx.font = '700 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = e.poisonStacks > 0 ? '#2d8659' : e.bleedStacks > 0 ? '#2e8b7d' : '#d94e28';
        ctx.fillText(
          e.poisonStacks > 0 ? `毒×${e.poisonStacks}` : e.bleedStacks > 0 ? `血×${e.bleedStacks}` : `灼×${e.burnStacks}`,
          e.x,
          e.y + e.radius + 14
        );
      }
    }

    // 护盾金色光圈
    if (this.shield > 0) {
      ctx.beginPath();
      ctx.arc(this.px, this.py, 28, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(201, 146, 43, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // 主角（水墨仙侠修士立绘精灵）
    const activeArtId = this.save.artifactLoadout?.[this.activeSlotIdx];
    const activeArtTpl = activeArtId ? getArtifactTemplate(activeArtId) : undefined;
    drawHeroSprite(
      ctx,
      this.px,
      this.py,
      this.aimAngle,
      this.save.equipped.attack?.school || 'sword',
      nowSec,
      this.invulnTimer > 0,
      this.hitFlash > 0,
      Boolean(activeArtTpl),
      this.motion,
      '男',
      this.ending && !this.ending.result.victory ? Math.min(1, this.ending.age / DEATH_TIME) : 0,
      this.save.equippedGear ?? {}
    );

    // 尊贵 SSR/SR 法宝随行双环圣光
    if (activeArtTpl && (activeArtTpl.grade === 'SSR' || activeArtTpl.grade === 'SR')) {
      ctx.save();
      ctx.translate(this.px, this.py);
      ctx.rotate(nowSec * 1.8);
      ctx.strokeStyle = activeArtTpl.grade === 'SSR' ? 'rgba(255, 217, 102, 0.72)' : 'rgba(184, 148, 255, 0.65)';
      ctx.lineWidth = activeArtTpl.grade === 'SSR' ? 2.2 : 1.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 弹幕渲染（带流光尾迹）
    for (const p of this.projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      if (p.fromPlayer && p.school && drawSpell(ctx, p.school, Math.atan2(p.vy, p.vx),
          p.radius, nowSec, !!p.isTornado)) {
        ctx.restore();
        continue;
      }
      if (p.isBlade) {
        ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(-6, 0, p.radius, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
        ctx.strokeStyle = '#ffccc4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-4, 0, p.radius - 3, -Math.PI * 0.35, Math.PI * 0.35);
        ctx.stroke();
      } else if (p.isTornado) {
        ctx.rotate(this.lastTs * 0.018);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 1.5);
        ctx.stroke();
        ctx.strokeStyle = '#b4f2e1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius * 0.58, Math.PI * 0.4, Math.PI * 1.9);
        ctx.stroke();
      } else if (p.isSword) {
        ctx.rotate(Math.atan2(p.vy, p.vx));
        // 青虹拖尾
        ctx.strokeStyle = 'rgba(127, 212, 198, 0.5)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-26, 0);
        ctx.lineTo(-6, 0);
        ctx.stroke();
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(-10, -5);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-10, 5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#e0f7f4';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else {
        // 灵球/火球/敌方弹幕
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 3, 0, Math.PI * 2);
        ctx.fillStyle = p.fromPlayer ? 'rgba(245, 166, 35, 0.22)' : 'rgba(184, 59, 42, 0.25)';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.lineWidth = p.fromPlayer ? 1.5 : 2;
        ctx.strokeStyle = p.fromPlayer ? '#fff8e8' : '#1f1d1a';
        ctx.stroke();
      }
      ctx.restore();
    }

    // 本命法宝具现法相虚影特效（巨钟/金剑阵/炼妖壶/长生鼎/昊天眼/红绫/翻天印/定海珠）
    for (const vfx of this.artifactVfx) {
      const p = 1 - Math.max(0, vfx.life / vfx.maxLife);
      const alpha = p < 0.2 ? p / 0.2 : Math.max(0, 1 - (p - 0.2) / 0.8);
      ctx.save();
      ctx.translate(vfx.x, vfx.y);
      ctx.globalAlpha = alpha;

      if (vfx.kind === 'donghuang_bell') {
        const sc = 0.75 + p * 0.4;
        ctx.scale(sc, sc);
        ctx.fillStyle = 'rgba(245, 194, 73, 0.34)';
        ctx.strokeStyle = '#ffd966';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-26, -34);
        ctx.quadraticCurveTo(0, -56, 26, -34);
        ctx.lineTo(38, 24);
        ctx.quadraticCurveTo(0, 38, -38, 24);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff5cc';
        ctx.font = '700 24px "Songti SC", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('皇', 0, -4);
      } else if (vfx.kind === 'xuanyuan_sword') {
        ctx.rotate(p * 2.5);
        ctx.strokeStyle = '#ffd966';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, vfx.radius * (0.65 + p * 0.45), 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI * 2 * i) / 8;
          ctx.save();
          ctx.rotate(a);
          ctx.fillStyle = '#fff3b0';
          ctx.beginPath();
          ctx.moveTo(vfx.radius * 0.85, 0);
          ctx.lineTo(vfx.radius * 0.45, -5);
          ctx.lineTo(vfx.radius * 0.45, 5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      } else if (vfx.kind === 'lianyao_pot') {
        ctx.fillStyle = 'rgba(217, 78, 40, 0.45)';
        ctx.strokeStyle = '#ffd966';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 26 + p * 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff3b0';
        ctx.font = '700 20px "Songti SC", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('炼', 0, 1);
      } else if (vfx.kind === 'shennong_cauldron') {
        ctx.strokeStyle = '#7fd4c6';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, vfx.radius * (0.5 + p * 0.5), 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(46, 139, 125, 0.25)';
        ctx.fill();
        ctx.fillStyle = '#e0fff6';
        ctx.font = '700 22px "Songti SC", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('生', 0, 0);
      } else if (vfx.kind === 'haotian_eye') {
        ctx.fillStyle = 'rgba(255, 245, 200, 0.88)';
        ctx.strokeStyle = '#ffd966';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-42, 0);
        ctx.quadraticCurveTo(0, -28, 42, 0);
        ctx.quadraticCurveTo(0, 28, -42, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#6b4ce6';
        ctx.beginPath();
        ctx.arc(0, 0, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1f1d1a';
        ctx.beginPath();
        ctx.ellipse(0, 0, 4, 11, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (vfx.kind === 'huntian_silk') {
        ctx.rotate(p * 6);
        ctx.strokeStyle = '#ff5e3a';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(0, 0, vfx.radius * 0.85, 0, Math.PI * 1.2);
        ctx.stroke();
        ctx.strokeStyle = '#ffd966';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, vfx.radius * 0.65, Math.PI, Math.PI * 2.2);
        ctx.stroke();
      } else if (vfx.kind === 'fantian_seal') {
        const dropY = (1 - Math.min(1, p * 3)) * -90;
        ctx.translate(0, dropY);
        ctx.fillStyle = 'rgba(201, 146, 43, 0.55)';
        ctx.strokeStyle = '#ffd966';
        ctx.lineWidth = 3.5;
        ctx.fillRect(-34, -34, 68, 68);
        ctx.strokeRect(-34, -34, 68, 68);
        ctx.fillStyle = '#5e1b12';
        ctx.font = '800 32px "Songti SC", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('镇', 0, 2);
      } else if (vfx.kind === 'dinghai_pearl') {
        ctx.rotate(p * 3);
        ctx.strokeStyle = '#7fd3ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, vfx.radius * 0.8, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI * 2 * i) / 6;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * vfx.radius * 0.8, Math.sin(a) * vfx.radius * 0.8);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 扩散冲击波环
    for (const sw of this.shockwaves) {
      const alpha = Math.max(0, sw.life / sw.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius * 0.72, 0, Math.PI * 2);
      ctx.strokeStyle = '#fff6e0';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // 锯齿紫霄闪电链
    for (const lb of this.lightningBolts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, lb.life / lb.maxLife);
      ctx.strokeStyle = lb.color;
      ctx.lineWidth = lb.width;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      lb.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
      ctx.restore();
    }

    for (const pt of this.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const t of this.texts) {
      ctx.globalAlpha = Math.min(1, t.life * 1.6);
      ctx.font = `700 ${t.size}px "Songti SC", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = t.color;
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#fff6daea';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // 神通水墨大招横幅
    if (this.ultBanner && !this.ending) {
      const a = Math.min(1, (this.ultBanner.life / this.ultBanner.maxLife) * 2.2);
      ctx.save();
      ctx.globalAlpha = a;
      const label = this.ultBanner.text;
      ctx.font = vh < 500 ? '700 15px "Songti SC", serif' : '700 19px "Songti SC", serif';
      const width = Math.min(vw * 0.56, ctx.measureText(label).width + 56);
      const y = vh - 58;
      ctx.translate(vw / 2, y);
      ctx.fillStyle = '#1d2022df';
      ctx.fillRect(-width / 2, 0, width, 36);
      ctx.strokeStyle = '#e3b768';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-width / 2, 0, width, 36);
      ctx.fillStyle = '#f6e7c1';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 18, width - 20);
      ctx.restore();
    }

    // 右上角战场迷你雷达小地图（适配 2400×1560 宽广战场）
    {
      const mw = vh < 500 ? 94 : 132;
      const mh = vh < 500 ? 60 : 86;
      const mx = vw - mw - 14;
      const my = 62;
      ctx.save();
      ctx.fillStyle = 'rgba(20, 18, 16, 0.68)';
      ctx.fillRect(mx, my, mw, mh);
      ctx.strokeStyle = 'rgba(212, 163, 59, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(mx, my, mw, mh);

      // 传送阵
      if (this.nextStagePortal) {
        const px = mx + (this.nextStagePortal.x / ARENA_W) * mw;
        const py = my + (this.nextStagePortal.y / ARENA_H) * mh;
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.strokeStyle = '#2de37e';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
      // 光柱掉落物
      for (const d of this.groundDrops) {
        if (d.beamHeight < 70) continue;
        const dx = mx + (d.x / ARENA_W) * mw;
        const dy = my + (d.y / ARENA_H) * mh;
        ctx.fillStyle = d.color;
        ctx.fillRect(dx - 1.5, dy - 1.5, 3, 3);
      }
      // 怪物 / 精英 / Boss
      for (const e of this.enemies) {
        const ex = mx + (e.x / ARENA_W) * mw;
        const ey = my + (e.y / ARENA_H) * mh;
        ctx.beginPath();
        const r = e.tpl.isBoss ? 4 : e.eliteTier === 'gold' ? 3 : e.eliteTier === 'blue' ? 2.5 : 1.7;
        ctx.arc(ex, ey, r, 0, Math.PI * 2);
        ctx.fillStyle = e.tpl.isBoss
          ? '#ff334b'
          : e.eliteTier === 'gold'
          ? '#ffd35c'
          : e.eliteTier === 'blue'
          ? '#5aa9ff'
          : '#d9534f';
        ctx.fill();
      }
      // 玩家当前位置
      const plx = mx + (this.px / ARENA_W) * mw;
      const ply = my + (this.py / ARENA_H) * mh;
      ctx.beginPath();
      ctx.arc(plx, ply, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#2de37e';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    if (this.massacreCombo >= 5) {
      ctx.save();
      const bx = vw - 146;
      const by = 148;
      ctx.fillStyle = 'rgba(22, 16, 14, 0.8)';
      ctx.fillRect(bx, by, 132, 42);
      ctx.strokeStyle = this.massacreCombo >= 30 ? '#ff8a2b' : '#ffd35c';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(bx, by, 132, 42);
      ctx.font = '800 16px "Songti SC", serif';
      ctx.fillStyle = this.massacreCombo >= 30 ? '#ff8a2b' : '#ffd35c';
      ctx.textAlign = 'center';
      ctx.fillText(`🔥 ${this.massacreCombo} 连杀`, bx + 66, by + 19);
      const pct = Math.max(0, Math.min(1, this.massacreTimer / 4.2));
      ctx.fillStyle = '#b83b2a';
      ctx.fillRect(bx + 10, by + 29, 112 * pct, 5);
      ctx.restore();
    }

    if (this.joyPointerId !== null) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.joyOriginX, this.joyOriginY, 52, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(31, 29, 26, 0.12)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(31, 29, 26, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(this.joyCurX, this.joyCurY, 22, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(184, 59, 42, 0.82)';
      ctx.fill();
      ctx.strokeStyle = '#f4efe2';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  private riftLabel(rift: Rift) {
    const fraction = this.enemies.length ? Math.max(0, 1 - this.enemies.length / Math.max(1, this.waveSize)) : 0;
    const pct = Math.floor(50 * (this.currentWave - 1 + fraction));
    const stage = this.stageIndex === 2 ? '守护者' : '肃清 ' + (this.nextStagePortal ? 100 : pct) + '%';
    const timer = rift.limit ? ' · ' + Math.max(0, Math.ceil(rift.limit - this.elapsed)) + '秒' : '';
    return this.config.title + ' · ' + stage + timer;
  }

  private pushHud(): void {
    const boss = this.enemies.find((e) => e.tpl.isBoss);
    const mastery = this.hasDestiny('destiny_mastery');
    const domDef = this.save.equippedDomain ? DOMAINS.find((d) => d.id === this.save.equippedDomain) : undefined;
    const aid = this.save.artifactLoadout?.[this.activeSlotIdx];
    const artTpl = aid ? getArtifactTemplate(aid) : undefined;
    const filledCount = (this.save.artifactLoadout || []).filter(Boolean).length;
    this.onHudUpdate({
      hp: Math.round(this.hp),
      maxHp: this.stats.maxHp,
      shield: Math.round(this.shield),
      mp: Math.round(this.mp),
      maxMp: this.stats.maxMp,
      cdAttack: this.cdAttack,
      cdSpecial: this.cdSpecial,
      cdMotion: this.cdMotion,
      cdUltimate: this.cdUltimate,
      cdDomain: this.cdDomain,
      domainActive: this.domainActiveTimer > 0,
      domainName: domDef?.name,
      activeArtifactName: artTpl?.name,
      canSwitchArtifact: filledCount > 1,
      ultCharge: Math.floor(this.ultCharge),
      ultNeed: this.ultNeed,
      ultReady: this.cdUltimate <= 0 && (mastery || this.ultCharge >= this.ultNeed),
      hpPills: this.hpPills,
      mpPills: this.mpPills,
      autoAttack: this.autoAttack,
      bossName: boss?.tpl.name,
      bossTitle: boss?.tpl.title,
      bossHp: boss ? Math.max(0, Math.round(boss.hp)) : undefined,
      bossMaxHp: boss?.maxHp,
      waveText: this.config.rift
        ? this.riftLabel(this.config.rift)
        : this.totalStages > 1
          ? `${this.config.title} · ${DIFFICULTY_TIERS[this.getActiveDifficulty()]?.name || '凡尘'} · 第 ${this.stageIndex}/${this.totalStages} 关${
              this.stageIndex === this.totalStages ? ' (终极Boss)' : ` · 波 ${this.currentWave}/${this.totalWaves}`
            }`
          : this.config.bossId
          ? `${this.config.title} · ${DIFFICULTY_TIERS[this.getActiveDifficulty()]?.name || '凡尘'}`
          : `${this.config.title} · ${DIFFICULTY_TIERS[this.getActiveDifficulty()]?.name || '凡尘'} · 第 ${this.currentWave}/${this.totalWaves} 波`,
      portalReady: Boolean(this.nextStagePortal),
      portalLabel:
        this.stageIndex + 1 === this.totalStages
          ? '踏入终极 Boss 关 →'
          : `进入第 ${this.stageIndex + 1} 关 →`,
    });
  }

  private updateDiabloSystems(dt: number): void {
    // 踩入下一关灵渊传送阵自动切关
    if (this.nextStagePortal) {
      const dist = Math.hypot(this.px - this.nextStagePortal.x, this.py - this.nextStagePortal.y);
      if (dist <= this.nextStagePortal.radius + 14) {
        this.enterNextStage();
        return;
      }
    }
    this.swordRainCd = Math.max(0, this.swordRainCd - dt);
    if (this.goldenFrenzyTimer > 0) this.goldenFrenzyTimer = Math.max(0, this.goldenFrenzyTimer - dt);
    if (this.massacreTimer > 0) {
      this.massacreTimer -= dt;
      if (this.massacreTimer <= 0) this.massacreCombo = 0;
    }

    // 【玄冥冰魄套】6件：每 4 秒自动释放全屏玄冥冰环冻结并重创周围敌人
    if ((this.stats.activeSets.set_frost || 0) >= 6 && this.enemies.length > 0) {
      this.frostNovaTimer -= dt;
      if (this.frostNovaTimer <= 0) {
        this.frostNovaTimer = 4.0;
        this.spawnShockwave(this.px, this.py, 260, '#5bc0f8', 0.42);
        this.spawnText(this.px, this.py - 50, '玄冥冰环!', '#5bc0f8', 16);
        for (const e of [...this.enemies]) {
          if (Math.hypot(e.x - this.px, e.y - this.py) <= 260) {
            e.chillTimer = Math.max(e.chillTimer, 3.2);
            this.damageEnemy(e, this.stats.atk * 1.45, 'water', 20);
          }
        }
      }
    }

    // 【九幽万灵套】2件：自动召唤灵傀助战（上限提升至 6）
    if ((this.stats.activeSets.set_summon || 0) >= 2 && this.enemies.length > 0) {
      this.summonSetTimer -= dt;
      if (this.summonSetTimer <= 0 && this.minions.length < 6) {
        this.summonSetTimer = 2.6;
        const mult = (this.stats.activeSets.set_summon || 0) >= 4 ? 2.0 : 1.0;
        this.spawnMinion(
          this.px + (Math.random() - 0.5) * 60,
          this.py + (Math.random() - 0.5) * 60,
          this.stats.atk * 0.85 * mult,
          14,
          'ghost'
        );
      }
    }

    // 传奇特效【星陨】：每 2.2 秒在随机敌人头顶降落陨星
    if (this.stats.legendaryEffects.includes('leg_meteor_walk') && this.enemies.length > 0) {
      this.meteorWalkTimer -= dt;
      if (this.meteorWalkTimer <= 0) {
        this.meteorWalkTimer = 2.2;
        const t = this.enemies[Math.floor(Math.random() * this.enemies.length)];
        if (t) {
          this.spawnBurst(t.x, t.y, '#ff8a2b', 16);
          this.spawnShockwave(t.x, t.y, 95, '#ff8a2b', 0.3);
          for (const e of [...this.enemies]) {
            if (Math.hypot(e.x - t.x, e.y - t.y) <= 95) {
              this.damageEnemy(e, this.stats.atk * 1.5, 'fire', 15);
            }
          }
        }
      }
    }

    // 暗黑精英词缀周期机制（护盾 / 熔火 / 奥术）
    for (const e of this.enemies) {
      if (!e.eliteAffixes || e.eliteAffixes.length === 0) continue;
      if (e.eliteAffixes.includes('shield')) {
        if (e.shieldActiveTimer && e.shieldActiveTimer > 0) {
          e.shieldActiveTimer = Math.max(0, e.shieldActiveTimer - dt);
        } else {
          e.shieldCooldown = (e.shieldCooldown ?? 5) - dt;
          if (e.shieldCooldown <= 0) {
            e.shieldActiveTimer = 2.0;
            e.shieldCooldown = 7.5;
            this.spawnText(e.x, e.y - e.radius - 24, '灵盾开启', '#7bd5ff', 12);
          }
        }
      }
      if (e.eliteAffixes.includes('arcane')) {
        e.moltenTick = (e.moltenTick ?? 2.4) - dt;
        if (e.moltenTick <= 0) {
          e.moltenTick = 2.8;
          const a = Math.atan2(this.py - e.y, this.px - e.x);
          for (let k = -1; k <= 1; k++) {
            const ang = a + k * 0.28;
            this.projectiles.push({
              x: e.x,
              y: e.y,
              vx: Math.cos(ang) * 280,
              vy: Math.sin(ang) * 280,
              radius: 7,
              damage: Math.round(e.tpl.atk * 0.85),
              fromPlayer: false,
              color: '#c084fc',
              life: 2.2,
              pierce: 0,
              hitIds: new Set(),
            });
          }
        }
      }
    }

    // 地面物理掉落物弹跳与磁吸拾取
    for (let i = this.groundDrops.length - 1; i >= 0; i--) {
      const d = this.groundDrops[i];
      d.age += dt;
      if (d.z > 0 || d.vz !== 0) {
        d.x = Math.max(35, Math.min(ARENA_W - 35, d.x + d.vx * dt));
        d.y = Math.max(35, Math.min(ARENA_H - 35, d.y + d.vy * dt));
        d.z += d.vz * dt;
        d.vz -= 420 * dt;
        if (d.z <= 0) {
          d.z = 0;
          d.vz = 0;
          d.vx = 0;
          d.vy = 0;
        }
      }
      // 距离主角 155px 内自动磁吸拾取
      if (d.age > 0.35) {
        const dx = this.px - d.x;
        const dy = this.py - d.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 155) {
          const pull = Math.min(dist, 460 * dt);
          d.x += (dx / Math.max(1, dist)) * pull;
          d.y += (dy / Math.max(1, dist)) * pull;
        }
        if (dist < 28) {
          if (d.kind === 'gear' && d.gear) {
            this.collectedGear.push(d.gear);
            this.spawnText(this.px, this.py - 36, `拾取 ${d.gear.name}`, d.color, 13);
          } else if (d.kind === 'gem' && d.gem) {
            this.collectedGems.push(d.gem);
            this.spawnText(this.px, this.py - 36, `拾取 ${d.label}`, d.color, 13);
          } else if (d.kind === 'gold' && d.goldAmount) {
            this.goldEarned += d.goldAmount;
          }
          // 【天命聚宝套】6件 & 传奇【聚财】：拾取触发聚宝神威与金光冲击波
          if ((this.stats.activeSets.set_treasure || 0) >= 6) {
            this.goldenFrenzyTimer = 3.0;
            this.spawnShockwave(this.px, this.py, 150, '#ffd35c', 0.3);
            for (const e of [...this.enemies]) {
              if (Math.hypot(e.x - this.px, e.y - this.py) <= 150) {
                this.damageEnemy(e, this.stats.atk * 1.1, 'fire', 20);
              }
            }
          } else if (this.stats.legendaryEffects.includes('leg_gold_nova')) {
            this.spawnShockwave(this.px, this.py, 120, '#ffd35c', 0.25);
            for (const e of [...this.enemies]) {
              if (Math.hypot(e.x - this.px, e.y - this.py) <= 120) {
                this.damageEnemy(e, this.stats.atk * 0.75, 'fire', 10);
              }
            }
          }
          this.groundDrops.splice(i, 1);
        }
      }
    }
  }

  private loop = (ts: number): void => {
    if (this.destroyed) return;
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;
    if (!this.paused) {
      this.elapsed += dt;
      for (const body of this.fallen) body.age += dt;
      while (this.fallen.length && this.fallen[0].age >= DEATH_TIME) this.fallen.shift();
      if (this.ending) {
        this.motion.move(0, 0, dt);
        this.ending.age += dt;
        this.updateEffects(dt);
      } else this.update(dt);
    }
    this.render();
    if (this.ending && this.ending.age >= DEATH_TIME) {
      const { result } = this.ending;
      this.ending = undefined;
      this.onFinish(result);
    }
    if (!this.finished || this.ending) this.rafId = requestAnimationFrame(this.loop);
  };

  private resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private onPointerDown = (e: PointerEvent): void => {
    AudioEngine.unlock();
    const rect = this.canvas.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;

    if (lx < rect.width * 0.52 && this.joyPointerId === null) {
      this.joyPointerId = e.pointerId;
      this.joyOriginX = lx;
      this.joyOriginY = ly;
      this.joyCurX = lx;
      this.joyCurY = ly;
      this.joyVx = 0;
      this.joyVy = 0;
      this.useMouseAim = false;
      this.canvas.setPointerCapture(e.pointerId);
    } else if (e.pointerType === 'mouse') {
      if (e.button === 0) this.holdingAttack = true;
      else if (e.button === 2) this.triggerSpecial();
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;

    if (e.pointerId === this.joyPointerId) {
      const dx = lx - this.joyOriginX;
      const dy = ly - this.joyOriginY;
      const maxR = 48;
      const d = Math.hypot(dx, dy);
      if (d > maxR) {
        this.joyCurX = this.joyOriginX + (dx / d) * maxR;
        this.joyCurY = this.joyOriginY + (dy / d) * maxR;
        this.joyVx = dx / d;
        this.joyVy = dy / d;
      } else {
        this.joyCurX = lx;
        this.joyCurY = ly;
        this.joyVx = d > 6 ? dx / maxR : 0;
        this.joyVy = d > 6 ? dy / maxR : 0;
      }
    } else if (e.pointerType === 'mouse') {
      this.useMouseAim = true;
      const { camX, camY, zoom } = this.camera(rect.width, rect.height);
      this.mouseWorldX = lx / zoom + camX;
      this.mouseWorldY = ly / zoom + camY;
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (e.pointerId === this.joyPointerId) {
      this.joyPointerId = null;
      this.joyVx = 0;
      this.joyVy = 0;
    }
    if (e.pointerType === 'mouse' && e.button === 0) {
      this.holdingAttack = false;
    }
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    this.keys.add(e.code);
    if (e.code === 'Space') {
      e.preventDefault();
      this.triggerMotion();
    } else if (e.code === 'KeyE' || e.code === 'KeyJ') {
      this.triggerSpecial();
    } else if (e.code === 'KeyR' || e.code === 'KeyK') {
      this.triggerUltimate();
    } else if (e.code === 'KeyQ') {
      this.triggerDomain();
    } else if (e.code === 'KeyC') {
      this.switchArtifact();
    } else if (e.code === 'Digit1') {
      this.useHpPill();
    } else if (e.code === 'Digit2') {
      this.useMpPill();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private bindInputs(): void {
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerUp);
    this.canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  public destroy(): void {
    this.destroyed = true;
    AudioEngine.setBgmMode('world');
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerUp);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
  }
}
