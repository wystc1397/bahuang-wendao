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
import { SaveData } from '../types/game';
import { showToast } from './Toast';

function createModal(title: string, onClose: () => void): { backdrop: HTMLDivElement; body: HTMLDivElement } {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal-panel" style="max-width:780px;">
      <div class="modal-header">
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

function gradeBadgeStyle(grade: 'R' | 'SR' | 'SSR'): string {
  if (grade === 'SSR') return 'background:#b83b2a;color:#fff6dc;border-color:#c9922b;';
  if (grade === 'SR') return 'background:#6b4ce6;color:#fff;border-color:#4428a8;';
  return 'background:#2d6fa8;color:#fff;border-color:#1c4c78;';
}

// ==========================================
// 1. 八荒聚宝祈愿（米哈游式抽卡界面）
// ==========================================
export function openGachaModal(
  save: SaveData,
  onOpenMinigame: () => void,
  onRefresh: () => void
): void {
  if (!save.gacha) save.gacha = createDefaultGachaState();
  const { backdrop, body } = createModal('八荒聚宝祈愿 · 本命法宝池', onRefresh);
  let tab: 'banner' | 'history' = 'banner';
  let lastResults: PullOutcome[] = [];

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
          <button class="tab-btn ${tab === 'banner' ? 'active' : ''}" data-gtab="banner">法宝祈愿</button>
          <button class="tab-btn ${tab === 'history' ? 'active' : ''}" data-gtab="history">祈愿记录 (${g.totalPulls}抽)</button>
        </div>
        <div style="display:flex;gap:8px;align-items:center;">
          <span class="tag-pill" style="font-size:13px;">仙缘玉：<b>${jade}</b></span>
          <button class="ink-btn jade" data-go-game>玩小游戏赚仙缘玉</button>
        </div>
      </div>
    `;

    if (tab === 'history') {
      const rows =
        g.history.length === 0
          ? `<p style="font-size:13px;color:var(--ink-soft);">暂无祈愿记录。</p>`
          : g.history
              .map(
                (h) => `
              <div style="display:flex;justify-content:space-between;padding:5px 8px;border-bottom:1px dashed var(--ink-faint);font-size:12px;">
                <span><b class="tag-pill" style="${gradeBadgeStyle(h.grade)}">${h.grade}</b> ${h.name}${
                  h.isUp ? ' <small style="color:var(--vermilion);">[UP命中]</small>' : ''
                }</span>
                <span style="color:var(--ink-soft);">${new Date(h.time).toLocaleTimeString()}</span>
              </div>`
              )
              .join('');
      body.innerHTML = `${topBar}<div style="max-height:260px;overflow-y:auto;">${rows}</div>`;
    } else {
      const upSelector = ssrPool
        .map(
          (s) =>
            `<button class="ink-btn ${s.id === upTpl.id ? 'primary' : 'ghost'}" style="padding:4px 9px;font-size:12px;" data-set-up="${s.id}">${s.name}</button>`
        )
        .join('');

      const resultHtml =
        lastResults.length > 0
          ? `
        <div style="margin-top:10px;padding:10px;background:rgba(31,29,26,0.06);border:1.5px solid var(--gold);border-radius:6px;">
          <div style="font-size:12px;font-weight:700;margin-bottom:6px;color:var(--vermilion);">✦ 本次祈愿天降法宝：</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:6px;">
            ${lastResults
              .map(
                (r) => `
              <div class="item-card" style="padding:7px;text-align:center;border-color:${
                r.template.grade === 'SSR' ? '#c9922b' : r.template.grade === 'SR' ? '#6b4ce6' : '#2d6fa8'
              };background:${r.template.grade === 'SSR' ? '#fff7e0' : '#fffdf8'};">
                <span class="tag-pill" style="${gradeBadgeStyle(r.template.grade)};margin:0 auto 4px;">${r.template.grade}</span>
                <div style="font-weight:700;font-size:12.5px;">${r.template.name}</div>
                <div style="font-size:10.5px;color:${r.isNew ? 'var(--vermilion)' : 'var(--ink-soft)'};">
                  ${r.isNew ? '新解锁!' : r.isOverflow ? `满命返 ${r.refundJade}玉` : '命座器印 +1'}
                </div>
              </div>`
              )
              .join('')}
          </div>
        </div>
      `
          : '';

      body.innerHTML = `
        ${topBar}
        <div class="item-card" style="padding:14px;border-color:var(--gold);background:linear-gradient(135deg,#fffbf0 0%,#f2e3c0 100%);">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <div>
              <span class="tag-pill" style="${gradeBadgeStyle('SSR')}">当期定轨 UP</span>
              <b style="font-size:17px;margin-left:6px;color:var(--vermilion);">${upTpl.name}</b>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
              <span style="font-size:11px;color:var(--ink-soft);">切换UP：</span>
              ${upSelector}
            </div>
          </div>
          <p class="i-desc" style="font-size:13px;margin:0 0 8px;">${upTpl.desc}</p>
          <div class="stat-strip" style="margin-bottom:10px;font-size:11.5px;">
            <span>SSR 基础 0.6% · 74抽软保底 · 距 90 抽硬保底剩 <b>${leftSSR}</b> 抽</span>
            <span>距 10 抽 SR 保底剩 <b>${leftSR}</b> 抽</span>
            <span style="color:var(--vermilion);font-weight:700;">${
              g.guaranteedUp ? '当前【大保底】：下次出金 100% 必中 UP!' : '当前【小保底】：出金 50% 概率中 UP'
            }</span>
          </div>
          <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;">
            <button class="ink-btn" data-pull="1" ${jade < PULL_COST_JADE ? 'disabled' : ''}>祈愿 1 次（160 仙缘玉）</button>
            <button class="ink-btn primary" data-pull="10" ${jade < PULL_COST_JADE * 10 ? 'disabled' : ''}>十连祈愿（1600 仙缘玉 · 必出SR+）</button>
          </div>
        </div>
        ${resultHtml}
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
      b.addEventListener('click', () => {
        const count = Number(b.getAttribute('data-pull'));
        const cost = count * PULL_COST_JADE;
        if ((save.immortalJade || 0) < cost) return;
        save.immortalJade = (save.immortalJade || 0) - cost;
        const outcomes: PullOutcome[] = [];
        for (let i = 0; i < count; i++) {
          outcomes.push(executeSinglePull(save));
        }
        lastResults = outcomes;
        const hasSSR = outcomes.some((o) => o.template.grade === 'SSR');
        if (hasSSR) {
          AudioEngine.playBreakthrough();
          const ssrNames = outcomes
            .filter((o) => o.template.grade === 'SSR')
            .map((o) => o.template.name)
            .join('、');
          addLog(save, `【聚宝祈愿】金光冲霄！抽出先天至宝 SSR【${ssrNames}】！`);
          showToast(`✦ 金光乍现！恭喜抽中 SSR【${ssrNames}】！✦`, 3800);
        } else {
          AudioEngine.playClick();
        }
        SaveManager.save(save);
        render();
      });
    });
  };

  render();
}

// ==========================================
// 2. 本命法宝阁（升级 / 突破 / 6命座 / 3槽出战切换）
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
          <button class="ink-btn primary" data-go-gacha>前往八荒聚宝祈愿</button>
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
            unlocked ? 'rgba(46,139,125,0.14)' : 'rgba(31,29,26,0.04)'
          };color:${unlocked ? 'var(--ink)' : 'var(--ink-soft)'};">${unlocked ? '✦' : '○'} ${desc}</div>`;
        })
        .join('');

      detailHtml = `
        <div class="item-card" style="padding:12px;margin-bottom:10px;border-color:var(--gold);">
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
          <p class="i-desc" style="margin:6px 0;">${selTpl.desc}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0;">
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
            <div class="i-head">
              <span><b class="tag-pill" style="${gradeBadgeStyle(t.grade)}">${t.grade}</b> ${t.name}</span>
              <span class="tag-pill">${o.constellation}命</span>
            </div>
            <div class="i-desc">Lv.${o.level} · 待点亮器印 ${o.shards}</div>
          </div>
        `;
      })
      .join('');

    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;">${slotBar}</div>
        <button class="ink-btn primary" data-go-gacha>去抽法宝（${save.immortalJade || 0} 玉）</button>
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
        // 若已在其他槽位，先清掉原槽位避免重复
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
