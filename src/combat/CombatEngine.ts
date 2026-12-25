import { drawHeroSprite, drawMonsterSprite } from '../art/Sprites';
import { AudioEngine } from '../core/AudioEngine';
import { computePlayerStats, getMaterialCount } from '../core/GameState';
import { getMonstersForRealm, MONSTERS } from '../data/monsters';
import { REALMS, SCHOOL_LABEL } from '../data/realms';
import { rollRandomSkill } from '../data/skills';
import {
  ElementSchool,
  MonsterTemplate,
  PlayerStats,
  SaveData,
  SkillItem,
} from '../types/game';

export interface CombatConfig {
  realmLevel: number;
  bossId?: string;
  waveCount?: number;
  title: string;
  duelNpc?: {
    id: string;
    name: string;
    title: string;
    realmIndex: number;
    school: ElementSchool;
    lethal: boolean;
    seizeRank?: 'elder' | 'master';
  };
}

export interface CombatResult {
  victory: boolean;
  hpRatio: number;
  mpRatio: number;
  expGained: number;
  goldGained: number;
  droppedMaterials: { id: string; count: number }[];
  droppedSkill?: SkillItem;
  usedHpPills: number;
  usedMpPills: number;
}

export interface CombatHudSnapshot {
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  cdAttack: number;
  cdSpecial: number;
  cdMotion: number;
  cdUltimate: number;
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
  applyStatus?: 'bleed' | 'burn' | 'shock' | 'poison';
  isSword?: boolean;
  isBlade?: boolean;
  isTornado?: boolean;
  isSpecialDetonate?: boolean;
}

interface MinionEntity {
  x: number;
  y: number;
  life: number;
  fireCd: number;
  damage: number;
  radius: number;
}

interface EnemyEntity {
  id: number;
  tpl: MonsterTemplate;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  bleedStacks: number;
  bleedTimer: number;
  burnStacks: number;
  burnTimer: number;
  burnTick: number;
  poisonStacks: number;
  poisonTimer: number;
  poisonTick: number;
  hitFlash: number;
  aiTimer: number;
  aiPhase: number;
  charging?: { tx: number; ty: number; timer: number };
}

interface Telegraph {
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

const ARENA_W = 1120;
const ARENA_H = 700;

export class CombatEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private save: SaveData;
  private stats: PlayerStats;
  private config: CombatConfig;
  private onHudUpdate: (hud: CombatHudSnapshot) => void;
  private onFinish: (result: CombatResult) => void;

  private px = ARENA_W / 2;
  private py = ARENA_H / 2 + 120;
  private aimAngle = -Math.PI / 2;
  private hp: number;
  private mp: number;
  private invulnTimer = 0;
  private hitFlash = 0;
  private shakeTimer = 0;
  private shakeAmp = 0;

  private cdAttack = 0;
  private cdSpecial = 0;
  private cdMotion = 0;
  private cdUltimate = 0;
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
  private xiaoliTimer = 0.8;
  private swordSpiritTimer = 1.6;
  private artifactTimer = 1.8;

  private enemies: EnemyEntity[] = [];
  private minions: MinionEntity[] = [];
  private projectiles: Projectile[] = [];
  private telegraphs: Telegraph[] = [];
  private particles: Particle[] = [];
  private texts: FloatingText[] = [];
  private delayedBlades: DelayedBlade[] = [];
  private trailPoints: { x: number; y: number; life: number }[] = [];
  private shockwaves: Shockwave[] = [];
  private lightningBolts: LightningBolt[] = [];
  private ultBanner: { text: string; color: string; life: number; maxLife: number } | null = null;

  private nextEnemyId = 1;
  private currentWave = 1;
  private totalWaves: number;
  private expEarned = 0;
  private goldEarned = 0;
  private droppedMaterials: { id: string; count: number }[] = [];
  private finished = false;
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
    this.onHudUpdate = onHudUpdate;
    this.onFinish = onFinish;

    this.hp = this.stats.hp;
    this.mp = this.stats.mp;
    this.hpPills = getMaterialCount(save, 'pill_hp_1');
    this.mpPills = getMaterialCount(save, 'pill_mp_1');
    this.totalWaves = config.bossId || config.duelNpc ? 1 : config.waveCount || 2;

    this.resize();
    this.bindInputs();
    this.spawnWave();
    this.lastTs = performance.now();
    this.loop(this.lastTs);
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

  public triggerSpecial(): void {
    if (this.paused || this.finished) return;
    const sk = this.save.equipped.special;
    if (!sk || this.cdSpecial > 0) return;
    if (this.mp < sk.mpCost) {
      this.spawnText(this.px, this.py - 28, '灵力不足', '#2d6fa8', 13);
      return;
    }
    this.mp -= sk.mpCost;
    this.cdSpecial = this.calcCooldown(sk);
    this.castSpecial(sk);
    if (this.hasDestiny('destiny_double_cast') && Math.random() < 0.3) {
      this.spawnText(this.px, this.py - 46, '双灵共生!', '#c9922b', 15);
      setTimeout(() => {
        if (!this.destroyed && !this.finished) this.castSpecial(sk);
      }, 180);
    }
  }

  public triggerMotion(): void {
    if (this.paused || this.finished) return;
    const sk = this.save.equipped.motion;
    if (!sk || this.cdMotion > 0) return;
    if (this.mp < sk.mpCost) {
      this.spawnText(this.px, this.py - 28, '灵力不足', '#2d6fa8', 13);
      return;
    }
    this.mp -= sk.mpCost;
    let cd = this.calcCooldown(sk);
    if (this.hasDestiny('destiny_swift_step')) cd *= 0.8;
    this.cdMotion = cd;
    this.castMotion(sk);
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
    if (this.mp < sk.mpCost) {
      this.spawnText(this.px, this.py - 28, '灵力不足', '#2d6fa8', 13);
      return;
    }
    this.mp -= sk.mpCost;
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

    // 木修万木复苏立即召唤 4 只花妖
    if (sk.school === 'wood') {
      const m = this.calcSkillMetrics(sk);
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI / 2) * i;
        this.spawnMinion(this.px + Math.cos(a) * 55, this.py + Math.sin(a) * 55, m.damage * 0.75, 12);
      }
    }

    if (this.hasDestiny('destiny_double_cast') && Math.random() < 0.3) {
      this.ultActiveTimer += 2.2;
      this.spawnText(this.px, this.py - 68, '双灵共生 · 延展!', '#c9922b', 15);
    }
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
    }
    return Math.max(0.14, sk.cooldown * (1 - Math.min(68, reduce) / 100));
  }

  private calcSkillMetrics(sk: SkillItem) {
    let dmgPct = 0;
    let extraProj = 0;
    let pierce = 0;
    let mpRestore = 0;
    let critBonus = 0;
    let lifestealPct = 0;
    for (const a of sk.affixes) {
      if (a.damagePct) dmgPct += a.damagePct;
      if (a.extraProj) extraProj += a.extraProj;
      if (a.pierce) pierce += a.pierce;
      if (a.mpRestore) mpRestore += a.mpRestore;
      if (a.critBonus) critBonus += a.critBonus;
      if (a.lifestealPct) lifestealPct += a.lifestealPct;
    }
    let atk = this.stats.atk;
    if (this.hasDestiny('destiny_berserk') && this.hp < this.stats.maxHp * 0.45) {
      atk *= 1.3;
    }
    // 刀修残血额外增伤
    if (sk.school === 'blade') {
      const missingRatio = 1 - this.hp / this.stats.maxHp;
      atk *= 1 + missingRatio * 0.65;
    }
    return {
      damage: atk * sk.baseDamage * (1 + dmgPct),
      extraProj,
      pierce,
      mpRestore,
      critBonus,
      lifestealPct,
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

  private spawnMinion(x: number, y: number, damage: number, life = 10): void {
    if (this.minions.length >= 8) this.minions.shift();
    this.minions.push({ x, y, life, fireCd: 0.4, damage, radius: 13 });
    this.spawnBurst(x, y, '#2d8659', 10);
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
    const m = this.calcSkillMetrics(sk);
    const angle = this.aimAngle;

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
    } else {
      // 木修：追踪青木毒刺
      AudioEngine.playClick();
      const count = 1 + m.extraProj;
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
          critBonus: m.critBonus,
          mpRestore: m.mpRestore + 2,
          lifestealPct: m.lifestealPct,
          applyStatus: 'poison',
        });
      }
    }
  }

  private castSpecial(sk: SkillItem): void {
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
    } else {
      // 木修：唤灵花妖
      AudioEngine.playClick();
      const count = 2 + m.extraProj;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - (count - 1) / 2) * 0.8;
        this.spawnMinion(this.px + Math.cos(a) * 48, this.py + Math.sin(a) * 48, m.damage * 0.72, 11);
      }
      this.spawnText(this.px, this.py - 34, `唤灵花妖 ×${count}!`, '#2d8659', 15);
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

  private applyStatus(e: EnemyEntity, status: 'bleed' | 'burn' | 'shock' | 'poison'): void {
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
    } else if (status === 'shock') {
      this.ultCharge = Math.min(this.ultNeed, this.ultCharge + 0.6);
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
    const isCrit = Math.random() * 100 < this.stats.crit + critBonus;
    const dmg = Math.max(1, Math.round(rawDmg * (isCrit ? 1.65 : 1) * (0.93 + Math.random() * 0.14)));
    e.hp -= dmg;
    e.hitFlash = 0.1;
    AudioEngine.playHit(isCrit);

    if (isCrit) {
      this.ultCharge = Math.min(this.ultNeed, this.ultCharge + 1);
    }

    const totalLifesteal = extraLifesteal + (this.hasDestiny('destiny_blood_demon') ? 0.09 : 0);
    if (totalLifesteal > 0) {
      const heal = Math.max(1, Math.round(dmg * totalLifesteal));
      this.hp = Math.min(this.stats.maxHp, this.hp + heal);
    }

    if (this.hasDestiny('destiny_water_burst') && Math.random() < 0.22) {
      this.spawnBurst(e.x, e.y, '#3a8fd6', 12);
      const splash = Math.round(this.stats.atk * 0.95);
      for (const other of [...this.enemies]) {
        if (Math.hypot(other.x - e.x, other.y - e.y) <= 75) {
          other.hp -= splash;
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

  private onEnemyKilled(e: EnemyEntity): void {
    this.spawnBurst(e.x, e.y, e.tpl.accentColor, e.tpl.isBoss ? 36 : 16);
    this.expEarned += e.tpl.expReward;
    this.goldEarned += e.tpl.goldReward;
    if (e.tpl.dropMaterialId) {
      this.addDrop(e.tpl.dropMaterialId, 1);
    }
    if (e.tpl.dropHerbId && (e.tpl.isBoss || Math.random() < 0.35)) {
      this.addDrop(e.tpl.dropHerbId, e.tpl.isBoss ? 2 : 1);
    }
    this.enemies = this.enemies.filter((x) => x.id !== e.id);
    if (this.enemies.length === 0) {
      if (this.currentWave < this.totalWaves) {
        this.currentWave++;
        this.spawnText(this.px, this.py - 45, `第 ${this.currentWave} 波妖兽来袭!`, '#b83b2a', 17);
        setTimeout(() => {
          if (!this.destroyed && !this.finished) this.spawnWave();
        }, 750);
      } else {
        this.finishCombat(true);
      }
    }
  }

  private damagePlayer(rawDmg: number): void {
    if (this.invulnTimer > 0 || this.finished) return;
    let dmg = Math.max(4, Math.round(rawDmg - this.stats.def * 0.55));
    if (this.hasDestiny('destiny_berserk') && this.hp < this.stats.maxHp * 0.45) {
      dmg = Math.round(dmg * 0.8);
    }
    this.hp = Math.max(0, this.hp - dmg);
    this.invulnTimer = 0.42;
    this.hitFlash = 0.2;
    this.shake(0.18, 6);
    AudioEngine.playHit(false);
    this.spawnText(this.px, this.py - 28, `-${dmg}`, '#b83b2a', 16);
    if (this.hp <= 0) {
      this.finishCombat(false);
    }
  }

  private spawnWave(): void {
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
      };
      const npcTpl: MonsterTemplate = {
        id: dn.id,
        name: dn.name,
        title: `${realm.name}期 · ${SCHOOL_LABEL[dn.school]} · ${dn.title}`,
        isBoss: true,
        realmLevel: dn.realmIndex,
        hp: Math.round(realm.baseHp * 4.2),
        atk: Math.round(realm.baseAtk * 1.1),
        speed: 130 + dn.realmIndex * 5,
        radius: 26,
        color: '#1f1d1a',
        accentColor: accentMap[dn.school] || '#b83b2a',
        behavior: dn.realmIndex >= 2 ? 'boss_shanhui' : 'boss_wuluo',
        expReward: Math.round(realm.maxExp[0] * 0.45),
        goldReward: Math.round(160 * Math.pow(1.65, dn.realmIndex)),
      };
      this.enemies.push(this.createEnemyEntity(npcTpl, ARENA_W / 2, 220));
      return;
    }

    if (this.config.bossId) {
      const bossTpl = MONSTERS[this.config.bossId] || MONSTERS.boss_wuluo;
      this.enemies.push(this.createEnemyEntity(bossTpl, ARENA_W / 2, 200));
      const minions = getMonstersForRealm(bossTpl.realmLevel);
      for (let i = 0; i < 2; i++) {
        const mt = minions[i % minions.length];
        this.enemies.push(this.createEnemyEntity(mt, ARENA_W / 2 + (i === 0 ? -170 : 170), 250));
      }
      return;
    }

    const pool = getMonstersForRealm(this.config.realmLevel);
    const count = 4 + this.currentWave * 2;
    for (let i = 0; i < count; i++) {
      const tpl = pool[Math.floor(Math.random() * pool.length)];
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const dist = 250 + Math.random() * 140;
      const ex = Math.max(60, Math.min(ARENA_W - 60, this.px + Math.cos(angle) * dist));
      const ey = Math.max(60, Math.min(ARENA_H - 60, this.py + Math.sin(angle) * dist));
      this.enemies.push(this.createEnemyEntity(tpl, ex, ey));
    }
  }

  private createEnemyEntity(tpl: MonsterTemplate, x: number, y: number): EnemyEntity {
    return {
      id: this.nextEnemyId++,
      tpl,
      x,
      y,
      vx: 0,
      vy: 0,
      hp: tpl.hp,
      maxHp: tpl.hp,
      radius: tpl.radius,
      bleedStacks: 0,
      bleedTimer: 0,
      burnStacks: 0,
      burnTimer: 0,
      burnTick: 0,
      poisonStacks: 0,
      poisonTimer: 0,
      poisonTick: 0,
      hitFlash: 0,
      aiTimer: 1.0 + Math.random() * 0.8,
      aiPhase: 0,
    };
  }

  private finishCombat(victory: boolean): void {
    if (this.finished) return;
    this.finished = true;
    let droppedSkill: SkillItem | undefined;
    if (victory && (this.config.bossId || Math.random() < 0.48)) {
      droppedSkill = rollRandomSkill(this.config.realmLevel, this.stats.luck);
    }
    this.onFinish({
      victory,
      hpRatio: Math.max(0.1, this.hp / this.stats.maxHp),
      mpRatio: Math.max(0.1, this.mp / this.stats.maxMp),
      expGained: victory ? this.expEarned : Math.round(this.expEarned * 0.25),
      goldGained: victory ? this.goldEarned : Math.round(this.goldEarned * 0.25),
      droppedMaterials: victory ? this.droppedMaterials : [],
      droppedSkill,
      usedHpPills: this.usedHpPills,
      usedMpPills: this.usedMpPills,
    });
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
    const art = this.save.equippedArtifact;
    if (!art || this.enemies.length === 0) return;
    this.artifactTimer -= dt;
    if (this.artifactTimer > 0) return;
    const lvMult = 1 + ((art.level || 1) - 1) * 0.22;

    if (art.effectType === 'shield') {
      this.artifactTimer = 7.0;
      const heal = Math.round(this.stats.maxHp * 0.08 * lvMult);
      this.hp = Math.min(this.stats.maxHp, this.hp + heal);
      this.invulnTimer = Math.max(this.invulnTimer, 0.65);
      this.spawnBurst(this.px, this.py, '#2d6fa8', 14);
      this.spawnText(this.px, this.py - 36, `碧海护盾 +${heal}`, '#2d6fa8', 13);
    } else if (art.effectType === 'turret') {
      this.artifactTimer = 1.8;
      const t = this.getNearestEnemy();
      if (t) {
        const a = Math.atan2(t.y - this.py, t.x - this.px);
        this.projectiles.push({
          x: this.px,
          y: this.py,
          vx: Math.cos(a) * 480,
          vy: Math.sin(a) * 480,
          radius: 10,
          damage: this.stats.atk * 1.15 * lvMult,
          fromPlayer: true,
          color: '#d94e28',
          life: 1.4,
          pierce: 0,
          hitIds: new Set(),
          school: 'fire',
          homing: true,
          applyStatus: 'burn',
        });
      }
    } else if (art.effectType === 'crit_beam') {
      this.artifactTimer = 3.5;
      const strongest = [...this.enemies].sort((a, b) => b.hp - a.hp)[0];
      if (strongest) {
        this.spawnThunderBolt(strongest.x, strongest.y, this.stats.atk * 2.2 * lvMult, 60, false);
        this.spawnText(strongest.x, strongest.y - strongest.radius - 22, '昊天天罚!', '#c9922b', 15);
      }
    } else if (art.effectType === 'sword_halo') {
      this.artifactTimer = 2.2;
      const t = this.getNearestEnemy();
      const base = t ? Math.atan2(t.y - this.py, t.x - this.px) : this.aimAngle;
      for (let i = -2; i <= 2; i++) {
        const a = base + i * 0.14;
        this.projectiles.push({
          x: this.px,
          y: this.py,
          vx: Math.cos(a) * 620,
          vy: Math.sin(a) * 620,
          radius: 9,
          damage: this.stats.atk * 0.95 * lvMult,
          fromPlayer: true,
          color: '#c9922b',
          life: 1.1,
          pierce: 2,
          hitIds: new Set(),
          school: 'sword',
          isSword: true,
        });
      }
    }
  }

  private update(dt: number): void {
    if (this.paused || this.finished) return;

    this.cdAttack = Math.max(0, this.cdAttack - dt);
    this.cdSpecial = Math.max(0, this.cdSpecial - dt);
    this.cdMotion = Math.max(0, this.cdMotion - dt);
    this.cdUltimate = Math.max(0, this.cdUltimate - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.pillCd = Math.max(0, this.pillCd - dt);
    this.shakeTimer = Math.max(0, this.shakeTimer - dt);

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
    const mLen = Math.hypot(mx, my);
    if (mLen > 0.05) {
      const nx = mx / Math.max(1, mLen);
      const ny = my / Math.max(1, mLen);
      this.px = Math.max(30, Math.min(ARENA_W - 30, this.px + nx * this.stats.moveSpeed * dt));
      this.py = Math.max(30, Math.min(ARENA_H - 30, this.py + ny * this.stats.moveSpeed * dt));
    }

    this.updateAim();

    // 普攻
    if ((this.holdingAttack || this.autoAttack) && this.cdAttack <= 0 && this.enemies.length > 0) {
      const atkSkill = this.save.equipped.attack;
      if (atkSkill) {
        this.cdAttack = this.calcCooldown(atkSkill);
        this.castAttack(atkSkill);
      }
    }

    // 本命法宝自动触发
    this.updateArtifact(dt);

    // 召唤物（木修花妖）更新
    for (let i = this.minions.length - 1; i >= 0; i--) {
      const mn = this.minions[i];
      mn.life -= dt;
      mn.fireCd -= dt;
      if (mn.life <= 0) {
        this.minions.splice(i, 1);
        continue;
      }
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

    // 剑灵入门
    if (this.hasDestiny('destiny_sword_spirit') && this.enemies.length > 0) {
      this.swordSpiritTimer -= dt;
      if (this.swordSpiritTimer <= 0) {
        this.swordSpiritTimer = 2.4;
        for (let i = 0; i < 4; i++) {
          const a = (Math.PI / 2) * i + this.lastTs * 0.001;
          this.projectiles.push({
            x: this.px,
            y: this.py,
            vx: Math.cos(a) * 440,
            vy: Math.sin(a) * 440,
            radius: 9,
            damage: this.stats.atk * 0.9,
            fromPlayer: true,
            color: '#2e8b7d',
            life: 1.1,
            pierce: 2,
            hitIds: new Set(),
            school: 'sword',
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
        tg.onTrigger();
        this.telegraphs.splice(i, 1);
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
          e.hp -= bDmg;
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
          e.hp -= pDmg;
          this.spawnText(e.x, e.y - e.radius, `毒 ${pDmg}`, '#2d8659', 11);
          if (e.hp <= 0) {
            this.onEnemyKilled(e);
            continue;
          }
        }
        if (e.poisonTimer <= 0) e.poisonStacks = 0;
      }

      this.updateEnemyAI(e, dt);

      if (Math.hypot(e.x - this.px, e.y - this.py) < e.radius + 15) {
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
      p.x += p.vx * dt;
      p.y += p.vy * dt;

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

    // 粒子、残影、飘字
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
    if (this.ultBanner) {
      this.ultBanner.life -= dt;
      if (this.ultBanner.life <= 0) this.ultBanner = null;
    }

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.pushHud();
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
      if (e.aiTimer <= 0) {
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

  private render(): void {
    const ctx = this.ctx;
    const vw = this.canvas.getBoundingClientRect().width;
    const vh = this.canvas.getBoundingClientRect().height;

    let camX = this.px - vw / 2;
    let camY = this.py - vh / 2;
    camX = Math.max(-40, Math.min(ARENA_W - vw + 40, camX));
    camY = Math.max(-40, Math.min(ARENA_H - vh + 40, camY));

    if (this.shakeTimer > 0) {
      camX += (Math.random() - 0.5) * this.shakeAmp * 2;
      camY += (Math.random() - 0.5) * this.shakeAmp * 2;
    }

    ctx.fillStyle = '#efe7d4';
    ctx.fillRect(0, 0, vw, vh);

    ctx.save();
    ctx.translate(-camX, -camY);

    ctx.fillStyle = '#f5efe1';
    ctx.fillRect(0, 0, ARENA_W, ARENA_H);
    ctx.strokeStyle = 'rgba(31, 29, 26, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, ARENA_W - 16, ARENA_H - 16);

    // 水墨八卦阵
    ctx.save();
    ctx.translate(ARENA_W / 2, ARENA_H / 2);
    ctx.strokeStyle = 'rgba(31, 29, 26, 0.08)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 210, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 140, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    if (this.ultActiveTimer > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.px, this.py, 155, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(184, 59, 42, 0.42)';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    // 预警圈
    for (const tg of this.telegraphs) {
      const p = Math.min(1, tg.elapsed / tg.duration);
      ctx.save();
      if (tg.kind === 'circle') {
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(184, 59, 42, ${0.12 + p * 0.24})`;
        ctx.fill();
        ctx.strokeStyle = 'rgba(184, 59, 42, 0.85)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, tg.radius * p, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(184, 59, 42, 0.45)';
        ctx.stroke();
      } else if (tg.x2 !== undefined && tg.y2 !== undefined) {
        ctx.beginPath();
        ctx.moveTo(tg.x, tg.y);
        ctx.lineTo(tg.x2, tg.y2);
        ctx.strokeStyle = `rgba(184, 59, 42, ${0.22 + p * 0.55})`;
        ctx.lineWidth = tg.radius * 1.3;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.restore();
    }

    // 身法残影
    for (const tr of this.trailPoints) {
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, 14, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(31, 29, 26, ${tr.life * 0.9})`;
      ctx.fill();
    }

    // 召唤花妖
    for (const mn of this.minions) {
      ctx.beginPath();
      ctx.arc(mn.x, mn.y, mn.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#2d8659';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#d7f7e4';
      ctx.stroke();
      ctx.fillStyle = '#f4efe2';
      ctx.font = '700 10px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('灵', mn.x, mn.y + 1);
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
    const nowSec = this.lastTs * 0.001;
    for (const e of this.enemies) {
      drawMonsterSprite(ctx, e.tpl, e.x, e.y, e.radius, nowSec, e.hitFlash > 0);

      if (!e.tpl.isBoss) {
        const bw = e.radius * 2.2;
        ctx.fillStyle = 'rgba(31, 29, 26, 0.35)';
        ctx.fillRect(e.x - bw / 2, e.y - e.radius - 13, bw, 5);
        ctx.fillStyle = '#b83b2a';
        ctx.fillRect(e.x - bw / 2, e.y - e.radius - 13, bw * Math.max(0, e.hp / e.maxHp), 5);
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

    // 主角（水墨仙侠修士立绘精灵）
    drawHeroSprite(
      ctx,
      this.px,
      this.py,
      this.aimAngle,
      this.save.equipped.attack?.school || 'sword',
      nowSec,
      this.invulnTimer > 0,
      this.hitFlash > 0,
      Boolean(this.save.equippedArtifact)
    );

    // 弹幕渲染（带流光尾迹）
    for (const p of this.projectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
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
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // 神通水墨大招横幅
    if (this.ultBanner) {
      const a = Math.min(1, (this.ultBanner.life / this.ultBanner.maxLife) * 2.2);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(31, 29, 26, 0.78)';
      ctx.fillRect(0, vh * 0.34, vw, 54);
      ctx.strokeStyle = '#c9922b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, vh * 0.34);
      ctx.lineTo(vw, vh * 0.34);
      ctx.moveTo(0, vh * 0.34 + 54);
      ctx.lineTo(vw, vh * 0.34 + 54);
      ctx.stroke();
      ctx.font = '700 26px "Songti SC", serif';
      ctx.fillStyle = '#f6e7c1';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`✦ ${this.ultBanner.text} ✦`, vw / 2, vh * 0.34 + 27);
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

  private pushHud(): void {
    const boss = this.enemies.find((e) => e.tpl.isBoss);
    const mastery = this.hasDestiny('destiny_mastery');
    this.onHudUpdate({
      hp: Math.round(this.hp),
      maxHp: this.stats.maxHp,
      mp: Math.round(this.mp),
      maxMp: this.stats.maxMp,
      cdAttack: this.cdAttack,
      cdSpecial: this.cdSpecial,
      cdMotion: this.cdMotion,
      cdUltimate: this.cdUltimate,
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
      waveText: this.config.bossId
        ? this.config.title
        : `${this.config.title} · 第 ${this.currentWave}/${this.totalWaves} 波`,
    });
  }

  private loop = (ts: number): void => {
    if (this.destroyed) return;
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
    this.lastTs = ts;
    this.update(dt);
    this.render();
    this.rafId = requestAnimationFrame(this.loop);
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
      const camX = Math.max(-40, Math.min(ARENA_W - rect.width + 40, this.px - rect.width / 2));
      const camY = Math.max(-40, Math.min(ARENA_H - rect.height + 40, this.py - rect.height / 2));
      this.mouseWorldX = lx + camX;
      this.mouseWorldY = ly + camY;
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
