// Web Audio API 程序化国风音效引擎（零外部素材依赖，首次触屏自动解锁）
class AudioEngineImpl {
  private ctx: AudioContext | null = null;
  public muted = false;
  public bgmMuted = false;
  private bgmMode: 'world' | 'combat' = 'world';
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.bgmMuted && this.bgmTimer === null) {
      this.startBgmLoop();
    }
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  public toggleBgm(): boolean {
    this.bgmMuted = !this.bgmMuted;
    if (this.bgmMuted) {
      this.stopBgmLoop();
    } else {
      this.unlock();
      this.startBgmLoop();
    }
    return this.bgmMuted;
  }

  public setBgmMode(mode: 'world' | 'combat'): void {
    if (this.bgmMode === mode) return;
    this.bgmMode = mode;
    this.bgmStep = 0;
    if (!this.bgmMuted && this.bgmTimer !== null) {
      this.stopBgmLoop();
      this.startBgmLoop();
    }
  }

  private stopBgmLoop(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private startBgmLoop(): void {
    if (this.bgmTimer !== null || this.bgmMuted) return;
    const worldMelody = [261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 392.0, 523.25, 440.0, 392.0, 329.63];
    const combatMelody = [293.66, 329.63, 440.0, 523.25, 440.0, 392.0, 329.63, 293.66, 392.0, 440.0, 587.33, 523.25];
    const intervalMs = this.bgmMode === 'combat' ? 320 : 720;

    this.bgmTimer = window.setInterval(() => {
      if (this.bgmMuted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const seq = this.bgmMode === 'combat' ? combatMelody : worldMelody;
      const freq = seq[this.bgmStep % seq.length];
      this.bgmStep++;

      // 古琴主音
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = this.bgmMode === 'combat' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(this.bgmMode === 'combat' ? 0.032 : 0.028, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + (this.bgmMode === 'combat' ? 0.36 : 0.95));
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + (this.bgmMode === 'combat' ? 0.38 : 1.0));

      // 战斗低音战鼓脉冲
      if (this.bgmMode === 'combat' && this.bgmStep % 2 === 1) {
        const drum = this.ctx.createOscillator();
        const dGain = this.ctx.createGain();
        drum.type = 'sine';
        drum.frequency.setValueAtTime(115, now);
        drum.frequency.exponentialRampToValueAtTime(48, now + 0.14);
        dGain.gain.setValueAtTime(0.045, now);
        dGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        drum.connect(dGain).connect(this.ctx.destination);
        drum.start(now);
        drum.stop(now + 0.17);
      }
    }, intervalMs);
  }

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) this.unlock();
    if (!this.ctx || this.ctx.state === 'suspended') return null;
    return this.ctx;
  }

  // 清脆剑气声
  public playSword(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.11);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  // 赤焰爆燃声
  public playFire(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.16);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  // 紫雷电鸣声
  public playThunder(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1250, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.14);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  // 身法破空
  public playDash(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(860, now + 0.15);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  // 神通钟磬长鸣
  public playUltimate(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [261.6, 392.0, 523.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.05);
      gain.gain.setValueAtTime(0.11, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75 + i * 0.08);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + i * 0.05);
      osc.stop(now + 0.85 + i * 0.08);
    });
  }

  // 命中反馈
  public playHit(crit = false): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = crit ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(crit ? 620 : 180, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.07);
    gain.gain.setValueAtTime(crit ? 0.11 : 0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  // UI 点击 / 盖章
  public playClick(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  // 突破成功五声调式和弦
  public playBreakthrough(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pentatonic = [261.63, 293.66, 329.63, 392.0, 523.25];
    pentatonic.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }

  // 抽卡流星划空 + 金光炸裂音效
  public playGachaMeteor(grade: 'R' | 'SR' | 'SSR'): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // 升调呼啸流星
    const sweep = ctx.createOscillator();
    const sGain = ctx.createGain();
    sweep.type = 'sine';
    sweep.frequency.setValueAtTime(220, now);
    sweep.frequency.exponentialRampToValueAtTime(grade === 'SSR' ? 1280 : grade === 'SR' ? 880 : 540, now + 0.78);
    sGain.gain.setValueAtTime(0.02, now);
    sGain.gain.linearRampToValueAtTime(0.12, now + 0.65);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    sweep.connect(sGain).connect(ctx.destination);
    sweep.start(now);
    sweep.stop(now + 0.88);

    // 坠地璀璨金钟和弦
    const chord =
      grade === 'SSR'
        ? [261.63, 329.63, 392.0, 523.25, 659.25, 783.99]
        : grade === 'SR'
        ? [293.66, 369.99, 440.0, 587.33]
        : [329.63, 392.0, 493.88];
    chord.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = grade === 'SSR' ? 'triangle' : 'sine';
      const t = now + 0.82 + idx * 0.045;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(grade === 'SSR' ? 0.13 : 0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (grade === 'SSR' ? 1.4 : 0.8));
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.45);
    });
  }

  // 暗黑式光柱爆装清脆叮咚音效
  public playLootDrop(tier: 'normal' | 'orange' | 'set' | 'primal'): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes =
      tier === 'primal'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : tier === 'set'
        ? [587.33, 880.0, 1174.66]
        : tier === 'orange'
        ? [523.25, 783.99, 1046.5]
        : [660.0];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tier === 'normal' ? 'sine' : 'triangle';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(tier === 'normal' ? 0.04 : 0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + (tier === 'normal' ? 0.16 : 0.55));
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }
}

export const AudioEngine = new AudioEngineImpl();
