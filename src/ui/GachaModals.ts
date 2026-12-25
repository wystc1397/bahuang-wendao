import { createArtifactSvg } from '../art/Sprites';
import { AudioEngine } from '../core/AudioEngine';
import { addLog, addMaterial, getMaterialCount } from '../core/GameState';
import { SaveManager } from '../core/SaveManager';
import {
  createDefaultGachaState,
  executeSinglePull,
  GACHA_ARTIFACTS,
  getArtifactMaxLevel,
  getArtifactTemplate,
  getAscendCost,
  getUpgradeCost,
  PULL_COST_JADE,
  PullOutcome,
} from '../data/gachaArtifacts';
import { ArtifactGrade, SaveData } from '../types/game';
import { showToast } from './Toast';

function createModal(title: string, onClose: () => void, darkGold = false): { backdrop: HTMLDivElement; body: HTMLDivElement } {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal-panel ${darkGold ? 'gacha-imperial-panel' : ''}" style="max-width:800px;">
      <div class="modal-header ${darkGold ? 'gacha-imperial-header' : ''}">
        <h2>${title}</h2>
        <button class="ink-btn ghost" data-close>关闭</button>
      </div>
      <div class="modal-body"></div>
    </div>
  `;
  const close = () => {
    AudioEngine.playClick();
    backdrop.remove();
    onClose();
  };
  backdrop.querySelector('[data-close]')?.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  document.body.appendChild(backdrop);
  return { backdrop, body: backdrop.querySelector('.modal-body') as HTMLDivElement };
}

function gradeBadgeStyle(grade: ArtifactGrade): string {
  if (grade === 'SSR') return 'background:linear-gradient(135deg,#e09b24,#b83b2a);color:#fff8dc;border-color:#ffd966;';
  if (grade === 'SR') return 'background:linear-gradient(135deg,#8358f5,#4f2cb8);color:#fff;border-color:#cbb8ff;';
  return 'background:linear-gradient(135deg,#3c82bd,#21507a);color:#fff;border-color:#9fd3ff;';
}

// 全屏米哈游式「流星划空 → 变金爆屏 → 十连殿堂翻牌」抽卡演出
function playGachaCinematic(
  outcomes: PullOutcome[],
  onDone: () => void,
  onPullAgain?: (count: number) => void,
  canPullAgain = false
): void {
  const bestGrade: ArtifactGrade = outcomes.some((o) => o.template.grade === 'SSR')
    ? 'SSR'
    : outcomes.some((o) => o.template.grade === 'SR')
    ? 'SR'
    : 'R';

  AudioEngine.playGachaMeteor(bestGrade);

  const overlay = document.createElement('div');
  overlay.className = 'gacha-cine-overlay';
  overlay.innerHTML = `
    <canvas class="gacha-cine-canvas"></canvas>
    <button class="ink-btn ghost gacha-skip-btn">跳过演出 ⏭</button>
    <div class="gacha-reveal-stage" style="display:none;"></div>
  `;
  document.body.appendChild(overlay);

  const canvas = overlay.querySelector('.gacha-cine-canvas') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const skipBtn = overlay.querySelector('.gacha-skip-btn') as HTMLButtonElement;
  const stage = overlay.querySelector('.gacha-reveal-stage') as HTMLDivElement;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  let raf = 0;
  let revealed = false;
  const startTs = performance.now();

  // 星空背景粒子与流星火花
  const stars = Array.from({ length: 75 }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 0.8 + Math.random() * 1.8,
    a: 0.25 + Math.random() * 0.75,
  }));
  const sparks: { x: number; y: number; vx: number; vy: number; color: string; life: number; size: number }[] = [];

  const showRevealStage = () => {
    if (revealed) return;
    revealed = true;
    cancelAnimationFrame(raf);
    skipBtn.style.display = 'none';
    stage.style.display = 'flex';

    const titleBanner =
      bestGrade === 'SSR'
        ? `<div class="gacha-banner-title ssr">✦ 金光降世 · 先天至宝出世 ✦</div>`
        : bestGrade === 'SR'
        ? `<div class="gacha-banner-title sr">✦ 紫气东来 · 上古奇宝降临 ✦</div>`
        : `<div class="gacha-banner-title r">✦ 灵器感应 · 祈愿礼成 ✦</div>`;

    // SSR 排最前高亮展示
    const sorted = [...outcomes].sort((a, b) => {
      const gw = (g: ArtifactGrade) => (g === 'SSR' ? 3 : g === 'SR' ? 2 : 1);
      return gw(b.template.grade) - gw(a.template.grade);
    });

    const cardsHtml = sorted
      .map(
        (r, idx) => `
      <div class="gacha-card grade-${r.template.grade.toLowerCase()}" style="animation-delay:${idx * 65}ms;">
        ${r.template.grade === 'SSR' ? '<div class="gacha-ssr-rays"></div>' : ''}
        <div class="gacha-card-top">
          <span class="tag-pill" style="${gradeBadgeStyle(r.template.grade)}">${r.template.grade}</span>
          ${r.isNew ? '<span class="gacha-new-tag">NEW</span>' : ''}
        </div>
        <div class="gacha-card-icon">
          ${createArtifactSvg(r.template.effectType, r.template.grade, outcomes.length === 1 ? 86 : 56)}
        </div>
        <div class="gacha-card-name">${r.template.name}</div>
        <div class="gacha-card-sub">
          ${r.isNew ? '初结本命' : r.isOverflow ? `满命返 ${r.refundJade}玉` : '命座器印 +1'}
        </div>
      </div>
    `
      )
      .join('');

    stage.innerHTML = `
      ${titleBanner}
      <div class="gacha-cards-grid ${outcomes.length === 1 ? 'single' : ''}">${cardsHtml}</div>
      <div style="display:flex;gap:12px;margin-top:14px;">
        ${
          onPullAgain && canPullAgain
            ? `<button class="ink-btn gacha-gold-btn" data-again>再抽 ${outcomes.length} 连！</button>`
            : ''
        }
        <button class="ink-btn primary" data-confirm style="padding:9px 26px;font-size:14px;">收入法宝阁</button>
      </div>
    `;

    stage.querySelector('[data-confirm]')?.addEventListener('click', () => {
      AudioEngine.playClick();
      overlay.remove();
      onDone();
    });
    stage.querySelector('[data-again]')?.addEventListener('click', () => {
      overlay.remove();
      onPullAgain?.(outcomes.length);
    });
  };

  skipBtn.addEventListener('click', showRevealStage);

  const loop = (ts: number) => {
    if (revealed) return;
    const t = (ts - startTs) / 1000;

    // 深邃玄夜星空
    const grad = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.75);
    grad.addColorStop(0, bestGrade === 'SSR' && t > 0.75 ? '#3b240c' : '#181929');
    grad.addColorStop(1, '#08080e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 繁星闪烁
    for (const st of stars) {
      ctx.globalAlpha = st.a * (0.65 + 0.35 * Math.sin(t * 5 + st.x));
      ctx.fillStyle = '#fff8dc';
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (t < 0.88) {
      // 阶段 1：流星划破苍穹（SSR 在 0.42s 处紫转耀眼黄金！）
      const p = t / 0.88;
      const ease = p * p;
      const mx = w * 0.1 + (w * 0.4) * ease;
      const my = h * 0.12 + (h * 0.38) * ease;
      const turnedGold = bestGrade === 'SSR' && t > 0.4;
      const isPurple = bestGrade === 'SR' || (bestGrade === 'SSR' && !turnedGold);
      const coreColor = turnedGold ? '#ffd966' : isPurple ? '#c29eff' : '#7fd3ff';
      const glowColor = turnedGold ? 'rgba(255, 196, 46, 0.85)' : isPurple ? 'rgba(138, 86, 255, 0.8)' : 'rgba(68, 168, 255, 0.75)';

      // 流星长尾
      const tailLen = 180 + ease * 140;
      const tg = ctx.createLinearGradient(mx - tailLen, my - tailLen * 0.55, mx, my);
      tg.addColorStop(0, 'rgba(255,255,255,0)');
      tg.addColorStop(0.6, glowColor);
      tg.addColorStop(1, '#ffffff');
      ctx.strokeStyle = tg;
      ctx.lineWidth = turnedGold ? 12 : 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx - tailLen, my - tailLen * 0.55);
      ctx.lineTo(mx, my);
      ctx.stroke();

      // 彗星核心
      ctx.beginPath();
      ctx.arc(mx, my, turnedGold ? 18 : 12, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = coreColor;
      ctx.shadowBlur = 32;
      ctx.fill();
      ctx.shadowBlur = 0;

      // 喷溅火星
      for (let i = 0; i < (turnedGold ? 5 : 2); i++) {
        sparks.push({
          x: mx,
          y: my,
          vx: -140 - Math.random() * 160,
          vy: -60 + (Math.random() - 0.5) * 140,
          color: coreColor,
          life: 0.45,
          size: 2 + Math.random() * 3.5,
        });
      }
    } else if (t < 1.42) {
      // 阶段 2：全屏八卦法阵爆裂闪光
      const bp = (t - 0.88) / 0.54;
      const ringR = 40 + bp * Math.max(w, h) * 0.72;
      const color = bestGrade === 'SSR' ? '#ffd966' : bestGrade === 'SR' ? '#b894ff' : '#7fd3ff';

      // 爆炸光幕
      ctx.fillStyle =
        bestGrade === 'SSR'
          ? `rgba(255, 224, 130, ${(1 - bp) * 0.75})`
          : bestGrade === 'SR'
          ? `rgba(175, 130, 255, ${(1 - bp) * 0.55})`
          : `rgba(130, 210, 255, ${(1 - bp) * 0.4})`;
      ctx.fillRect(0, 0, w, h);

      // 双层八卦扩环
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(bp * 2.2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, ringR * 0.68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else {
      showRevealStage();
      return;
    }

    // 火星粒子渲染
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.life -= 0.016;
      sp.x += sp.vx * 0.016;
      sp.y += sp.vy * 0.016;
      if (sp.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = Math.max(0, sp.life * 2);
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    raf = requestAnimationFrame(loop);
  };

  raf = requestAnimationFrame(loop);
}

// ==========================================
// 1. 八荒聚宝祈愿（玄金尊贵殿堂抽卡界面）
// ==========================================
export function openGachaModal(
  save: SaveData,
  onOpenMinigame: () => void,
  onRefresh: () => void
): void {
  if (!save.gacha) save.gacha = createDefaultGachaState();
  const { backdrop, body } = createModal('✦ 八荒聚宝祈愿 · 先天至宝殿堂 ✦', onRefresh, true);
  let tab: 'banner' | 'history' = 'banner';

  const doPull = (count: number) => {
    const cost = count * PULL_COST_JADE;
    if ((save.immortalJade || 0) < cost) {
      showToast('仙缘玉不足！快去「问道游艺」玩小游戏赢取仙缘玉吧！');
      return;
    }
    save.immortalJade = (save.immortalJade || 0) - cost;
    const outcomes: PullOutcome[] = [];
    for (let i = 0; i < count; i++) {
      outcomes.push(executeSinglePull(save));
    }
    const hasSSR = outcomes.some((o) => o.template.grade === 'SSR');
    if (hasSSR) {
      const ssrNames = outcomes
        .filter((o) => o.template.grade === 'SSR')
        .map((o) => o.template.name)
        .join('、');
      addLog(save, `【聚宝祈愿】金光冲霄！抽出先天至宝 SSR【${ssrNames}】！`);
    }
    SaveManager.save(save);
    playGachaCinematic(
      outcomes,
      () => render(),
      (againCount) => doPull(againCount),
      (save.immortalJade || 0) >= count * PULL_COST_JADE
    );
  };

  const render = () => {
    const g = save.gacha!;
    const jade = save.immortalJade || 0;
    const ssrPool = GACHA_ARTIFACTS.filter((a) => a.grade === 'SSR');
    const upTpl = ssrPool.find((a) => a.id === g.upTargetId) || ssrPool[0];
    const leftSSR = Math.max(1, 90 - g.pitySSR);
    const leftSR = Math.max(1, 10 - g.pitySR);

    const topBar = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
        <div class="tabs" style="margin:0;border:none;padding:0;">
          <button class="tab-btn ${tab === 'banner' ? 'active' : ''}" data-gtab="banner">至宝祈愿</button>
          <button class="tab-btn ${tab === 'history' ? 'active' : ''}" data-gtab="history">祈愿记录 (${g.totalPulls}抽)</button>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <span class="gacha-jade-pill">💎 仙缘玉：<b>${jade}</b></span>
          <button class="ink-btn jade" data-go-game>玩小游戏赚玉</button>
        </div>
      </div>
    `;

    if (tab === 'history') {
      const rows =
        g.history.length === 0
          ? `<p style="font-size:13px;color:#cbbba0;">暂无祈愿记录。</p>`
          : g.history
              .map(
                (h) => `
              <div style="display:flex;justify-content:space-between;padding:6px 10px;border-bottom:1px dashed rgba(255,217,102,0.2);font-size:12px;color:#f5ebd6;">
                <span><b class="tag-pill" style="${gradeBadgeStyle(h.grade)}">${h.grade}</b> ${h.name}${
                  h.isUp ? ' <small style="color:#ffd966;">[UP命中]</small>' : ''
                }</span>
                <span style="color:#a89b84;">${new Date(h.time).toLocaleTimeString()}</span>
              </div>`
              )
              .join('');
      body.innerHTML = `${topBar}<div style="max-height:270px;overflow-y:auto;">${rows}</div>`;
    } else {
      const upSelector = ssrPool
        .map(
          (s) =>
            `<button class="ink-btn ${s.id === upTpl.id ? 'gacha-gold-btn' : 'ghost'}" style="padding:4px 10px;font-size:12px;" data-set-up="${s.id}">${s.name}</button>`
        )
        .join('');

      body.innerHTML = `
        ${topBar}
        <div class="gacha-shrine-box">
          <div class="gacha-shrine-showcase">
            <div class="gacha-halo-wrap">
              <div class="gacha-halo-ring"></div>
              ${createArtifactSvg(upTpl.effectType, 'SSR', 92)}
            </div>
            <div style="flex:1;min-width:240px;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                <span class="tag-pill" style="${gradeBadgeStyle('SSR')}">当期定轨 UP · SSR</span>
                <b style="font-size:20px;color:#ffd966;letter-spacing:2px;">${upTpl.name}</b>
              </div>
              <p style="font-size:12.5px;color:#f0e4cc;line-height:1.55;margin:0 0 8px;">${upTpl.desc}</p>
              <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
                <span style="font-size:11px;color:#cbbba0;">定轨切换：</span>
                ${upSelector}
              </div>
            </div>
          </div>

          <div class="gacha-pity-strip">
            <span>SSR 0.6% · 74抽软保底 · 距 90 抽硬保底剩 <b style="color:#ffd966;">${leftSSR}</b> 抽</span>
            <span>距 10 抽 SR+ 保底剩 <b style="color:#d4b8ff;">${leftSR}</b> 抽</span>
            <span style="color:#ff9472;font-weight:700;">${
              g.guaranteedUp ? '✦ 大保底已就绪：下次出金 100% 必中 UP！' : '小保底状态：出金 50% 概率中 UP'
            }</span>
          </div>

          <div style="display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap;margin-top:12px;">
            <button class="ink-btn gacha-silver-btn" data-pull="1" ${jade < PULL_COST_JADE ? 'disabled' : ''}>
              单抽祈愿 · 160 玉
            </button>
            <button class="ink-btn gacha-gold-btn" data-pull="10" ${jade < PULL_COST_JADE * 10 ? 'disabled' : ''}>
              ✦ 十连鸿运祈愿 · 1600 玉 ✦
            </button>
          </div>
        </div>
      `;
    }

    body.querySelectorAll('[data-gtab]').forEach((b) => {
      b.addEventListener('click', () => {
        AudioEngine.playClick();
        tab = b.getAttribute('data-gtab') as typeof tab;
        render();
      });
    });

    body.querySelector('[data-go-game]')?.addEventListener('click', () => {
      backdrop.remove();
      onOpenMinigame();
    });

    body.querySelectorAll('[data-set-up]').forEach((b) => {
      b.addEventListener('click', () => {
        g.upTargetId = b.getAttribute('data-set-up')!;
        AudioEngine.playClick();
        SaveManager.save(save);
        render();
      });
    });

    body.querySelectorAll('[data-pull]').forEach((b) => {
      b.addEventListener('click', () => doPull(Number(b.getAttribute('data-pull'))));
    });
  };

  render();
}

// ==========================================
// 2. 本命法宝阁（专属图标 / 升级 / 突破 / 6命座 / 3槽出战切换）
// ==========================================
export function openArtifactVaultModal(
  save: SaveData,
  onOpenGacha: () => void,
  onRefresh: () => void
): void {
  const { backdrop, body } = createModal('本命法宝阁 · 命座养成与三宝随切', onRefresh);
  const owned = save.ownedArtifacts || [];
  let selectedId: string | null = save.artifactLoadout?.[0] || owned[0]?.id || null;

  const render = () => {
    const loadout = save.artifactLoadout || [null, null, null];
    const sandCnt = getMaterialCount(save, 'mat_artifact_sand');
    const spiritCnt = getMaterialCount(save, 'mat_beast_spirit');
    const crystalCnt = getMaterialCount(save, 'mat_star_crystal');

    const slotBar = [0, 1, 2]
      .map((idx) => {
        const aid = loadout[idx];
        const tpl = aid ? getArtifactTemplate(aid) : undefined;
        const isActive = (save.activeArtifactSlot || 0) === idx;
        return `
          <button class="ink-btn ${isActive ? 'primary' : 'ghost'}" data-active-slot="${idx}" style="font-size:12px;">
            ${idx + 1}号宝位：${tpl ? `${tpl.name} (${tpl.grade})` : '空置'}
          </button>
        `;
      })
      .join('');

    const sortedOwned = [...(save.ownedArtifacts || [])].sort((a, b) => {
      const ta = getArtifactTemplate(a.id);
      const tb = getArtifactTemplate(b.id);
      const gw = (g?: string) => (g === 'SSR' ? 3 : g === 'SR' ? 2 : 1);
      return gw(tb?.grade) - gw(ta?.grade) || b.level - a.level;
    });

    const selOwned = sortedOwned.find((x) => x.id === selectedId) || sortedOwned[0];
    const selTpl = selOwned ? getArtifactTemplate(selOwned.id) : undefined;

    let detailHtml = '';
    if (!selOwned || !selTpl) {
      detailHtml = `
        <div class="item-card" style="padding:18px;text-align:center;">
          <p style="font-size:14px;margin:0 0 10px;">你尚未拥有任何本命法宝！前往「聚宝祈愿」免费使用开局十连仙缘玉抽取吧！</p>
          <button class="ink-btn gacha-gold-btn" data-go-gacha>前往八荒聚宝祈愿</button>
        </div>
      `;
    } else {
      const maxLv = getArtifactMaxLevel(selOwned.ascension);
      const needAscend = selOwned.level >= maxLv && selOwned.ascension < 3;
      const upCost = getUpgradeCost(selOwned);
      const ascCost = getAscendCost(selOwned);
      const canUp = !needAscend && selOwned.level < 80 && sandCnt >= upCost.sand && save.gold >= upCost.gold;
      const canAsc =
        needAscend &&
        spiritCnt >= ascCost.spirit &&
        crystalCnt >= ascCost.crystal &&
        save.gold >= ascCost.gold;
      const canActivateConst = selOwned.constellation < 6 && selOwned.shards > 0;

      const constList = selTpl.constellations
        .map((desc, idx) => {
          const unlocked = idx < selOwned.constellation;
          return `<div style="font-size:11px;padding:3px 6px;border-radius:3px;background:${
            unlocked ? 'rgba(201,146,43,0.18)' : 'rgba(31,29,26,0.04)'
          };color:${unlocked ? 'var(--ink)' : 'var(--ink-soft)'};">${unlocked ? '✦' : '○'} ${desc}</div>`;
        })
        .join('');

      detailHtml = `
        <div class="item-card" style="padding:12px;margin-bottom:10px;border-color:var(--gold);">
          <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;">
            ${createArtifactSvg(selTpl.effectType, selTpl.grade, 66)}
            <div style="flex:1;min-width:220px;">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
                <div>
                  <span class="tag-pill" style="${gradeBadgeStyle(selTpl.grade)}">${selTpl.grade}</span>
                  <b style="font-size:16px;margin-left:6px;">${selTpl.name}</b>
                  <span class="tag-pill" style="margin-left:6px;">Lv.${selOwned.level}/${maxLv} · ${selOwned.constellation}命</span>
                </div>
                <div style="display:flex;gap:5px;">
                  ${[0, 1, 2]
                    .map(
                      (slotIdx) =>
                        `<button class="ink-btn ${loadout[slotIdx] === selOwned.id ? 'jade' : 'ghost'}" style="padding:4px 8px;font-size:11px;" data-bind-slot="${slotIdx}">装入${
                          slotIdx + 1
                        }号位</button>`
                    )
                    .join('')}
                </div>
              </div>
              <p class="i-desc" style="margin:6px 0 0;">${selTpl.desc}</p>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 8px;">
            ${
              needAscend
                ? `<button class="ink-btn primary" data-ascend ${canAsc ? '' : 'disabled'}>突破上限至 Lv.${maxLv + 20}（需 妖兽器魄×${ascCost.spirit}、星辉玄晶×${ascCost.crystal}、${ascCost.gold}灵石）</button>`
                : selOwned.level < 80
                ? `<button class="ink-btn jade" data-upgrade ${canUp ? '' : 'disabled'}>升级 +1（需 器灵砂×${upCost.sand}、${upCost.gold}灵石）</button>`
                : `<button class="ink-btn" disabled>已满级 Lv.80</button>`
            }
            <button class="ink-btn primary" data-const ${canActivateConst ? '' : 'disabled'}>
              点亮命座（可用器印：${selOwned.shards}）
            </button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:4px;">${constList}</div>
        </div>
      `;
    }

    const listHtml = sortedOwned
      .map((o) => {
        const t = getArtifactTemplate(o.id);
        if (!t) return '';
        const isSel = o.id === selOwned?.id;
        return `
          <div class="item-card" style="cursor:pointer;${isSel ? 'border-color:var(--vermilion);' : ''}" data-pick-art="${o.id}">
            <div style="display:flex;gap:8px;align-items:center;">
              ${createArtifactSvg(t.effectType, t.grade, 42)}
              <div style="flex:1;min-width:0;">
                <div class="i-head">
                  <span><b class="tag-pill" style="${gradeBadgeStyle(t.grade)}">${t.grade}</b> ${t.name}</span>
                  <span class="tag-pill">${o.constellation}命</span>
                </div>
                <div class="i-desc">Lv.${o.level} · 待点亮器印 ${o.shards}</div>
              </div>
            </div>
          </div>
        `;
      })
      .join('');

    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">${slotBar}</div>
        <button class="ink-btn gacha-gold-btn" data-go-gacha>去抽法宝（${save.immortalJade || 0} 玉）</button>
      </div>
      <div class="stat-strip" style="margin-bottom:8px;font-size:11.5px;">
        <span>灵石：<b>${save.gold}</b></span>
        <span>器灵砂(抽卡掉)：<b>${sandCnt}</b></span>
        <span>妖兽器魄(打怪掉)：<b>${spiritCnt}</b></span>
        <span>星辉玄晶：<b>${crystalCnt}</b></span>
      </div>
      ${detailHtml}
      <div class="list-grid">${listHtml}</div>
    `;

    body.querySelectorAll('[data-go-gacha]').forEach((b) => {
      b.addEventListener('click', () => {
        backdrop.remove();
        onOpenGacha();
      });
    });

    body.querySelectorAll('[data-active-slot]').forEach((b) => {
      b.addEventListener('click', () => {
        save.activeArtifactSlot = Number(b.getAttribute('data-active-slot'));
        AudioEngine.playClick();
        SaveManager.save(save);
        render();
      });
    });

    body.querySelectorAll('[data-pick-art]').forEach((el) => {
      el.addEventListener('click', () => {
        selectedId = el.getAttribute('data-pick-art');
        AudioEngine.playClick();
        render();
      });
    });

    body.querySelectorAll('[data-bind-slot]').forEach((b) => {
      b.addEventListener('click', () => {
        if (!selOwned) return;
        const slotIdx = Number(b.getAttribute('data-bind-slot'));
        if (!save.artifactLoadout) save.artifactLoadout = [null, null, null];
        for (let i = 0; i < 3; i++) {
          if (save.artifactLoadout[i] === selOwned.id) save.artifactLoadout[i] = null;
        }
        save.artifactLoadout[slotIdx] = selOwned.id;
        save.activeArtifactSlot = slotIdx;
        AudioEngine.playClick();
        SaveManager.save(save);
        showToast(`已将【${selTpl?.name}】装入 ${slotIdx + 1} 号出战宝位！`);
        render();
      });
    });

    body.querySelector('[data-upgrade]')?.addEventListener('click', () => {
      if (!selOwned) return;
      const cost = getUpgradeCost(selOwned);
      if (getMaterialCount(save, 'mat_artifact_sand') < cost.sand || save.gold < cost.gold) return;
      addMaterial(save, 'mat_artifact_sand', -cost.sand);
      save.gold -= cost.gold;
      selOwned.level += 1;
      AudioEngine.playClick();
      SaveManager.save(save);
      render();
    });

    body.querySelector('[data-ascend]')?.addEventListener('click', () => {
      if (!selOwned) return;
      const cost = getAscendCost(selOwned);
      if (
        getMaterialCount(save, 'mat_beast_spirit') < cost.spirit ||
        getMaterialCount(save, 'mat_star_crystal') < cost.crystal ||
        save.gold < cost.gold
      ) {
        return;
      }
      addMaterial(save, 'mat_beast_spirit', -cost.spirit);
      addMaterial(save, 'mat_star_crystal', -cost.crystal);
      save.gold -= cost.gold;
      selOwned.ascension += 1;
      AudioEngine.playBreakthrough();
      SaveManager.save(save);
      showToast(`【${selTpl?.name}】突破成功！等级上限提升至 Lv.${getArtifactMaxLevel(selOwned.ascension)}！`);
      render();
    });

    body.querySelector('[data-const]')?.addEventListener('click', () => {
      if (!selOwned || selOwned.constellation >= 6 || selOwned.shards <= 0) return;
      selOwned.shards -= 1;
      selOwned.constellation += 1;
      AudioEngine.playBreakthrough();
      addLog(save, `本命法宝【${selTpl?.name}】点亮第 ${selOwned.constellation} 命座！`);
      SaveManager.save(save);
      showToast(`✦ 【${selTpl?.name}】第 ${selOwned.constellation} 命座激活！✦`, 3000);
      render();
    });
  };

  render();
}
