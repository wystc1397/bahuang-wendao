import { portrait, sectArt } from '../art/Atlas';
import { AudioEngine } from '../core/AudioEngine';
import {
  addLog,
  addMaterial,
  advanceDays,
  computePlayerStats,
  gainExp,
  getMaterialCount,
} from '../core/GameState';
import { SaveManager } from '../core/SaveManager';
import { ARTIFACT_TEMPLATES, MATERIALS, RARITY_LABEL, REALMS, SCHOOL_LABEL } from '../data/realms';
import { rollRandomSkill } from '../data/skills';
import { generateSectTasks, SECT_RANK_INFO, SECTS } from '../data/worldSocial';
import { AuctionLot, NpcEntity, SaveData, SectRank } from '../types/game';
import { showToast } from './Toast';

function createModal(title: string, onClose: () => void): { backdrop: HTMLDivElement; body: HTMLDivElement } {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal-panel">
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

const RANK_WEIGHT: Record<SectRank, number> = {
  master: 5,
  elder: 4,
  core: 3,
  inner: 2,
  outer: 1,
  none: 0,
};

// ==========================================
// 1. 宗门大殿（加入 / 晋升 / 宗门花名册挑战夺位 / 悬赏 / 藏经阁）
// ==========================================
export function openSectModal(
  save: SaveData,
  focusSectId: string | null,
  onStartSectChallenge: (npc: NpcEntity, seizeRank: 'elder' | 'master') => void,
  onStartSectWar: (targetSectId: string) => void,
  onRefresh: () => void
): void {
  const sectState = save.sect!;
  const viewingSectId = focusSectId || sectState.sectId || SECTS[0].id;
  const sectDef = SECTS.find((s) => s.id === viewingSectId) || SECTS[0];
  const { backdrop, body } = createModal(`宗门 · ${sectDef.name}`, onRefresh);
  let tab: 'hall' | 'roster' | 'tasks' | 'vault' | 'war' = 'hall';
  let rosterPage = 0;

  const render = () => {
    const isMember = sectState.sectId === sectDef.id;
    const rankInfo = SECT_RANK_INFO[sectState.rank];
    const nextRankKey = rankInfo.next;
    const nextRankInfo = nextRankKey ? SECT_RANK_INFO[nextRankKey] : null;
    const monthKey = save.year * 12 + save.month;
    const sectMembers = (save.npcs || [])
      .filter((n) => n.alive && n.sectId === sectDef.id)
      .sort((a, b) => (RANK_WEIGHT[b.sectRank || 'outer'] || 0) - (RANK_WEIGHT[a.sectRank || 'outer'] || 0) || b.realmIndex - a.realmIndex);

    if (!isMember) {
      const joinedOther = sectState.sectId ? SECTS.find((s) => s.id === sectState.sectId)?.name : null;
      const masterNpc = sectMembers.find((m) => m.sectRank === 'master');
      body.innerHTML = `
        <div class="sect-banner">${sectArt(sectDef.id)}</div>
        <div class="item-card" style="padding:14px;">
          <h3 style="margin:0 0 6px;color:${sectDef.color};">${sectDef.name}（${sectDef.region} · 在籍弟子 ${sectMembers.length} 人）</h3>
          <p class="i-desc" style="font-size:13px;">${sectDef.desc}</p>
          <p class="i-desc">镇宗传承：<b>${SCHOOL_LABEL[sectDef.schoolFocus[0]]} / ${SCHOOL_LABEL[sectDef.schoolFocus[1]]}</b>${
        masterNpc ? ` · 现任宗主：<b>${masterNpc.name}（${REALMS[masterNpc.realmIndex]?.name}境）</b>` : ''
      }</p>
          ${
            joinedOther
              ? `<p style="font-size:12px;color:var(--vermilion);">你目前是【${joinedOther}】门人，改投本宗将清空原宗门职位与贡献。</p>`
              : ''
          }
          <div style="margin-top:10px;">
            <button class="ink-btn primary" data-join-sect>拜入【${sectDef.name}】（成为外门弟子）</button>
          </div>
        </div>
      `;
      body.querySelector('[data-join-sect]')?.addEventListener('click', () => {
        sectState.sectId = sectDef.id;
        sectState.rank = 'outer';
        sectState.contribution = 60;
        sectState.tasks = generateSectTasks(save.realmIndex);
        sectState.monthTasksRefreshed = monthKey;
        AudioEngine.playBreakthrough();
        addLog(save, `正式拜入【${sectDef.name}】，成为外门弟子！`);
        SaveManager.save(save);
        showToast(`恭喜拜入【${sectDef.name}】！`);
        render();
      });
      return;
    }

    const header = `
      ${tab === 'hall' ? `<div class="sect-banner">${sectArt(sectDef.id)}</div>` : ''}
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
        <div class="tabs" style="margin:0;border:none;padding:0;flex-wrap:wrap;">
          <button class="tab-btn ${tab === 'hall' ? 'active' : ''}" data-tab="hall">议事大殿</button>
          <button class="tab-btn ${tab === 'roster' ? 'active' : ''}" data-tab="roster">宗门花名册 (${sectMembers.length})</button>
          <button class="tab-btn ${tab === 'tasks' ? 'active' : ''}" data-tab="tasks">悬赏堂</button>
          <button class="tab-btn ${tab === 'vault' ? 'active' : ''}" data-tab="vault">藏经阁 / 聚宝楼</button>
          ${
            sectState.rank === 'master'
              ? `<button class="tab-btn ${tab === 'war' ? 'active' : ''}" data-tab="war">⚔ 宗门大战 (${
                  save.conqueredSects?.length || 0
                }/${SECTS.length - 1})</button>`
              : ''
          }
        </div>
        <div class="tag-pill">职位：<b>${rankInfo.name}</b> · 贡献：<b>${sectState.contribution}</b></div>
      </div>
    `;

    if (tab === 'hall') {
      const canPromote =
        nextRankInfo &&
        sectState.contribution >= rankInfo.reqContrib &&
        save.realmIndex >= rankInfo.reqRealm;
      const canDecree = sectState.rank === 'master' && sectState.masterDecreeUsedMonth !== monthKey;

      body.innerHTML = `
        ${header}
        <div class="item-card" style="padding:14px;margin-bottom:10px;">
          <div class="i-head">
            <span>当前职位：【${rankInfo.name}】</span>
            <span class="tag-pill">月俸：${rankInfo.salaryGold} 灵石 + ${rankInfo.salaryDao} 道韵</span>
          </div>
          <p class="i-desc" style="margin:8px 0;">${sectDef.desc}</p>
          <p class="i-desc" style="margin:0 0 8px;color:var(--jade);">提示：可在「宗门花名册」直接向现任长老或宗主发起宗门大比挑战，击败即可直接夺位！</p>
          ${
            nextRankInfo
              ? `
            <div style="font-size:12px;margin-bottom:8px;">
              常规晋升 <b>【${nextRankInfo.name}】</b> 要求：
              境界达到 <b>${REALMS[rankInfo.reqRealm]?.name}境</b>，且宗门贡献 ≥ <b>${rankInfo.reqContrib}</b>（消耗贡献）。
            </div>
            <button class="ink-btn primary" data-promote ${canPromote ? '' : 'disabled'}>贡献晋升【${nextRankInfo.name}】</button>
          `
              : `<div style="font-size:13px;color:var(--vermilion);font-weight:700;">✦ 你已登顶【${sectDef.name}】一代宗主，统领全宗 ${sectMembers.length} 位门人！</div>`
          }
        </div>
        ${
          sectState.rank === 'master'
            ? `
          <div class="item-card" style="padding:14px;">
            <div class="i-head"><span>宗主特权 · 颁布宗门令</span><span class="tag-pill">每月 1 次</span></div>
            <p class="i-desc" style="margin:6px 0;">调动全宗弟子采集灵石、灵草并举行宗门大比，立获海量修为、灵石与星辰紫芝！</p>
            <button class="ink-btn jade" data-decree ${canDecree ? '' : 'disabled'}>${
                canDecree ? '颁布宗门征集令' : '本月宗门令已颁布'
              }</button>
          </div>
        `
            : ''
        }
      `;

      body.querySelector('[data-promote]')?.addEventListener('click', () => {
        if (!canPromote || !nextRankKey || !nextRankInfo) return;
        sectState.contribution -= rankInfo.reqContrib;
        sectState.rank = nextRankKey;
        AudioEngine.playBreakthrough();
        addLog(save, `在【${sectDef.name}】晋升为【${nextRankInfo.name}】！`);
        SaveManager.save(save);
        showToast(`恭喜晋升【${nextRankInfo.name}】！月俸大幅提升！`, 3200);
        render();
      });

      body.querySelector('[data-decree]')?.addEventListener('click', () => {
        if (!canDecree) return;
        sectState.masterDecreeUsedMonth = monthKey;
        const g = Math.round(900 * Math.pow(1.4, save.realmIndex));
        const e = gainExp(save, Math.round(800 * Math.pow(1.5, save.realmIndex)));
        save.gold += g;
        addMaterial(save, 'herb_xingchen', 2);
        AudioEngine.playBreakthrough();
        addLog(save, `颁布宗主令，全宗进贡灵石 +${g}、修为 +${e}、星辰紫芝 ×2！`);
        SaveManager.save(save);
        showToast(`宗门令生效：灵石 +${g}，修为 +${e}，星辰紫芝 ×2！`, 3400);
        render();
      });
    } else if (tab === 'roster') {
      const pageSize = 12;
      const totalPages = Math.max(1, Math.ceil(sectMembers.length / pageSize));
      rosterPage = Math.max(0, Math.min(totalPages - 1, rosterPage));
      const slice = sectMembers.slice(rosterPage * pageSize, (rosterPage + 1) * pageSize);

      const cards = slice
        .map((m) => {
          const rLabel = SECT_RANK_INFO[m.sectRank || 'outer'].name;
          const canChallengeMaster = m.sectRank === 'master' && sectState.rank !== 'master';
          const canChallengeElder =
            m.sectRank === 'elder' &&
            sectState.rank !== 'elder' &&
            sectState.rank !== 'master';
          return `
            <div class="item-card">
              <div style="display:flex;gap:8px;align-items:center;">
                ${portrait(m.school, m.gender, 38)}
                <div style="flex:1;min-width:0;">
                  <div class="i-head">
                    <span>${m.name}</span>
                    <span class="tag-pill">${rLabel}</span>
                  </div>
                  <div class="i-desc">${REALMS[m.realmIndex]?.name}境 · ${SCHOOL_LABEL[m.school]} · 好感 ${m.affinity}</div>
                </div>
              </div>
              ${
                canChallengeMaster
                  ? `<button class="ink-btn primary" data-seize-master="${m.id}">宗门大比 · 挑战夺宗主</button>`
                  : canChallengeElder
                  ? `<button class="ink-btn jade" data-seize-elder="${m.id}">挑战夺长老位</button>`
                  : ''
              }
            </div>
          `;
        })
        .join('');

      body.innerHTML = `
        ${header}
        <div class="list-grid">${cards}</div>
        <div style="display:flex;justify-content:center;align-items:center;gap:12px;margin-top:10px;">
          <button class="ink-btn ghost" data-rprev ${rosterPage <= 0 ? 'disabled' : ''}>上一页</button>
          <span style="font-size:12px;">第 ${rosterPage + 1} / ${totalPages} 页（本宗共 ${sectMembers.length} 人）</span>
          <button class="ink-btn ghost" data-rnext ${rosterPage >= totalPages - 1 ? 'disabled' : ''}>下一页</button>
        </div>
      `;

      body.querySelector('[data-rprev]')?.addEventListener('click', () => {
        rosterPage--;
        render();
      });
      body.querySelector('[data-rnext]')?.addEventListener('click', () => {
        rosterPage++;
        render();
      });
      body.querySelectorAll('[data-seize-master]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const npc = sectMembers.find((x) => x.id === btn.getAttribute('data-seize-master'));
          if (!npc) return;
          backdrop.remove();
          onStartSectChallenge(npc, 'master');
        });
      });
      body.querySelectorAll('[data-seize-elder]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const npc = sectMembers.find((x) => x.id === btn.getAttribute('data-seize-elder'));
          if (!npc) return;
          backdrop.remove();
          onStartSectChallenge(npc, 'elder');
        });
      });
    } else if (tab === 'tasks') {
      const list = sectState.tasks
        .map((t) => {
          let btnHtml = `<button class="ink-btn" disabled>已达成</button>`;
          if (!t.completed) {
            if (t.kind === 'hunt') {
              btnHtml = `<span style="font-size:11px;color:var(--jade);">外出斩妖自动完成</span>`;
            } else if (t.kind === 'donate_gold') {
              btnHtml = `<button class="ink-btn primary" data-do-task="${t.id}" ${
                save.gold < t.needCount ? 'disabled' : ''
              }>捐献 ${t.needCount} 灵石</button>`;
            } else if (t.kind === 'donate_herb' && t.targetId) {
              const own = getMaterialCount(save, t.targetId);
              btnHtml = `<button class="ink-btn jade" data-do-task="${t.id}" ${
                own < t.needCount ? 'disabled' : ''
              }>上交 (${own}/${t.needCount})</button>`;
            }
          }
          return `
            <div class="item-card">
              <div>
                <div class="i-head"><span>${t.title}</span><span class="tag-pill">+${t.rewardContrib} 贡献</span></div>
                <div class="i-desc" style="margin:4px 0;">${t.desc}</div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:11px;color:var(--ink-soft);">${t.rewardGold > 0 ? `奖 ${t.rewardGold} 灵石` : '纯贡献任务'}</span>
                ${btnHtml}
              </div>
            </div>
          `;
        })
        .join('');
      body.innerHTML = `${header}<div class="list-grid">${list}</div>`;

      body.querySelectorAll('[data-do-task]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-do-task')!;
          const t = sectState.tasks.find((x) => x.id === id);
          if (!t || t.completed) return;
          if (t.kind === 'donate_gold') {
            if (save.gold < t.needCount) return;
            save.gold -= t.needCount;
          } else if (t.kind === 'donate_herb' && t.targetId) {
            if (getMaterialCount(save, t.targetId) < t.needCount) return;
            addMaterial(save, t.targetId, -t.needCount);
          }
          t.completed = true;
          sectState.contribution += t.rewardContrib;
          save.gold += t.rewardGold;
          AudioEngine.playClick();
          SaveManager.save(save);
          showToast(`任务完成！获得宗门贡献 +${t.rewardContrib}`);
          render();
        });
      });
    } else if (tab === 'war') {
      const conquered = save.conqueredSects || [];
      const rivals = SECTS.filter((s) => s.id !== sectDef.id);
      const cards = rivals
        .map((rv) => {
          const isSub = conquered.includes(rv.id);
          return `
            <div class="item-card" style="${isSub ? 'border-color:var(--jade);opacity:0.85;' : ''}">
              <div>
                <div class="i-head">
                  <span style="color:${rv.color};">${rv.name}（${rv.region}）</span>
                  <span class="tag-pill">${isSub ? '已臣服进贡' : '敌对宗门'}</span>
                </div>
                <div class="i-desc" style="margin-top:4px;">${rv.desc}</div>
              </div>
              <button class="ink-btn ${isSub ? '' : 'primary'}" data-war-target="${rv.id}" ${isSub ? 'disabled' : ''}>
                ${isSub ? '已归顺（月贡 650灵石+120道韵）' : '率本宗精英宣战讨伐！'}
              </button>
            </div>
          `;
        })
        .join('');
      body.innerHTML = `
        ${header}
        <p style="font-size:12px;color:var(--ink-soft);margin:0 0 8px;">身为宗主，你可率领本宗 3 位精英同门讨伐他宗宗主与长老！每收服 1 个宗门，每月额外进贡 650 灵石 + 120 道韵，首胜奖 320 仙缘玉！</p>
        <div class="list-grid">${cards}</div>
      `;
      body.querySelectorAll('[data-war-target]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const targetId = btn.getAttribute('data-war-target')!;
          backdrop.remove();
          onStartSectWar(targetId);
        });
      });
    } else {
      const schoolA = sectDef.schoolFocus[0];
      const schoolB = sectDef.schoolFocus[1];
      const items = [
        {
          id: 'ex_skill_a',
          name: `镇宗秘籍 · ${SCHOOL_LABEL[schoolA]}高品随机`,
          desc: `必出当前境界【${SCHOOL_LABEL[schoolA]}】玄品至仙品功法！`,
          cost: 180,
          rarity: 'purple',
        },
        {
          id: 'ex_skill_b',
          name: `镇宗秘籍 · ${SCHOOL_LABEL[schoolB]}高品随机`,
          desc: `必出当前境界【${SCHOOL_LABEL[schoolB]}】玄品至仙品功法！`,
          cost: 180,
          rarity: 'purple',
        },
        {
          id: 'ex_dew',
          name: '天道玄露 ×1',
          desc: MATERIALS.mat_heaven_dew.desc,
          cost: 260,
          rarity: 'red',
        },
        {
          id: 'ex_dao',
          name: '宗门悟道玉简（+220 道韵）',
          desc: '直接获得 220 点道韵，用于功法参悟洗炼升品！',
          cost: 150,
          rarity: 'blue',
        },
        {
          id: 'ex_art',
          name: '镇宗至宝 · 皇极仙剑',
          desc: ARTIFACT_TEMPLATES[3].desc,
          cost: 680,
          rarity: 'red',
        },
      ];

      body.innerHTML = `
        ${header}
        <div class="list-grid">
          ${items
            .map(
              (it) => `
            <div class="item-card rarity-${it.rarity}">
              <div>
                <div class="i-head"><span class="rarity-${it.rarity}">${it.name}</span></div>
                <div class="i-desc" style="margin-top:4px;">${it.desc}</div>
              </div>
              <button class="ink-btn primary" data-ex="${it.id}" ${
                sectState.contribution < it.cost ? 'disabled' : ''
              }>${it.cost} 贡献兑换</button>
            </div>
          `
            )
            .join('')}
        </div>
      `;

      body.querySelectorAll('[data-ex]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-ex')!;
          const it = items.find((x) => x.id === id);
          if (!it || sectState.contribution < it.cost) return;
          sectState.contribution -= it.cost;
          if (id === 'ex_skill_a' || id === 'ex_skill_b') {
            const sc = id === 'ex_skill_a' ? schoolA : schoolB;
            const sk = rollRandomSkill(save.realmIndex, 80, sc);
            save.skillBag.unshift(sk);
            showToast(`兑换成功！获得【${RARITY_LABEL[sk.rarity]}】${sk.name}！`);
          } else if (id === 'ex_dew') {
            addMaterial(save, 'mat_heaven_dew', 1);
            showToast('兑换成功！获得【天道玄露】×1！');
          } else if (id === 'ex_dao') {
            save.daoEssence = (save.daoEssence || 0) + 220;
            showToast('参悟宗门玉简，道韵 +220！');
          } else if (id === 'ex_art') {
            const art = { ...ARTIFACT_TEMPLATES[3] };
            save.artifactBag = save.artifactBag || [];
            if (!save.equippedArtifact) save.equippedArtifact = art;
            else save.artifactBag.unshift(art);
            showToast('兑换成功！获得仙品法宝【皇极仙剑】！');
          }
          AudioEngine.playBreakthrough();
          SaveManager.save(save);
          render();
        });
      });
    }

    body.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioEngine.playClick();
        tab = btn.getAttribute('data-tab') as typeof tab;
        render();
      });
    });
  };

  render();
}

// ==========================================
// 2. 八荒人际录（支持 360+ NPC 分页、搜索、拜师与关系网）
// ==========================================
export function openSocialModal(
  save: SaveData,
  onStartNpcDuel: (npc: NpcEntity, lethal: boolean) => void,
  onRefresh: () => void
): void {
  const { backdrop, body } = createModal('八荒人际录 · 三百六十路修士', onRefresh);
  let filter: 'here' | 'sect' | 'close' | 'all' = 'here';
  let activeNpcId: string | null = null;
  let searchQuery = '';
  let realmFilter = -1;
  let page = 0;

  const updateRelation = (npc: NpcEntity) => {
    if (npc.affinity <= -30) npc.relation = '仇敌';
    else if (npc.relation === '仇敌' && npc.affinity > -10) npc.relation = '陌生';
    else if (npc.relation === '陌生' && npc.affinity >= 35) npc.relation = '好友';
  };

  const render = () => {
    const allAlive = (save.npcs || []).filter((n) => n.alive);
    const hereCount = allAlive.filter((n) => n.nodeId === save.currentNodeId).length;
    const mySectId = save.sect?.sectId || null;
    const sectCount = mySectId ? allAlive.filter((n) => n.sectId === mySectId).length : 0;

    let list =
      filter === 'here'
        ? allAlive.filter((n) => n.nodeId === save.currentNodeId)
        : filter === 'sect'
        ? mySectId
          ? allAlive.filter((n) => n.sectId === mySectId)
          : []
        : filter === 'close'
        ? allAlive.filter((n) => n.relation !== '陌生')
        : allAlive;

    if (searchQuery.trim()) {
      const q = searchQuery.trim();
      list = list.filter((n) => n.name.includes(q) || n.title.includes(q));
    }
    if (realmFilter >= 0) {
      list = list.filter((n) => n.realmIndex === realmFilter);
    }

    const pageSize = 18;
    const totalPages = Math.max(1, Math.ceil(list.length / pageSize));
    page = Math.max(0, Math.min(totalPages - 1, page));
    const pageSlice = list.slice(page * pageSize, (page + 1) * pageSize);

    const header = `
      <div class="tabs" style="flex-wrap:wrap;margin-bottom:8px;">
        <button class="tab-btn ${filter === 'here' ? 'active' : ''}" data-flt="here">同城修士 (${hereCount})</button>
        <button class="tab-btn ${filter === 'sect' ? 'active' : ''}" data-flt="sect">本宗同门 (${sectCount})</button>
        <button class="tab-btn ${filter === 'close' ? 'active' : ''}" data-flt="close">亲友/师徒/仇敌</button>
        <button class="tab-btn ${filter === 'all' ? 'active' : ''}" data-flt="all">八荒英杰榜 (${allAlive.length})</button>
      </div>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px;">
        <input class="ink-input" id="npc-search" value="${searchQuery}" placeholder="搜索道号或宗门..." style="max-width:200px;padding:5px 9px;font-size:12px;" />
        <select class="ink-input" id="npc-realm-flt" style="max-width:130px;padding:5px 8px;font-size:12px;">
          <option value="-1" ${realmFilter === -1 ? 'selected' : ''}>全部境界</option>
          ${REALMS.map((r) => `<option value="${r.index}" ${realmFilter === r.index ? 'selected' : ''}>${r.name}境</option>`).join('')}
        </select>
        <span style="font-size:11px;color:var(--ink-soft);">共筛选出 ${list.length} 位修士</span>
      </div>
    `;

    const activeNpc = activeNpcId ? allAlive.find((n) => n.id === activeNpcId) : null;
    const detailHtml = activeNpc
      ? (() => {
          const locName = save.mapNodes.find((x) => x.id === activeNpc.nodeId)?.name || '游历中';
          const realmName = REALMS[activeNpc.realmIndex]?.subNames[activeNpc.subStage] || '炼气前期';
          const npcPartner = activeNpc.partnerNpcId
            ? allAlive.find((x) => x.id === activeNpc.partnerNpcId)
            : null;
          const canBond =
            activeNpc.affinity >= 60 &&
            activeNpc.relation !== '道侣' &&
            activeNpc.relation !== '师父' &&
            activeNpc.relation !== '仇敌';
          const canMaster =
            activeNpc.realmIndex > save.realmIndex &&
            activeNpc.affinity >= 55 &&
            activeNpc.relation !== '师父' &&
            activeNpc.relation !== '仇敌';
          const canDual = activeNpc.relation === '道侣' || activeNpc.affinity >= 55;
          const canCompanion =
            activeNpc.relation === '道侣' || activeNpc.relation === '师父' || activeNpc.relation === '结义';
          const isCompanion = save.companionNpcId === activeNpc.id;
          return `
            <div class="item-card" style="padding:12px;margin-bottom:12px;border-color:var(--vermilion);">
              <div style="display:flex;gap:12px;align-items:center;margin-bottom:8px;">
                ${portrait(activeNpc.school, activeNpc.gender, 56)}
                <div style="flex:1;">
                  <div class="i-head">
                    <span style="font-size:15px;">${activeNpc.name}（${activeNpc.gender} · ${activeNpc.personality}）</span>
                    <span class="tag-pill">${activeNpc.relation} · 好感 ${activeNpc.affinity}</span>
                  </div>
                  <div class="i-desc" style="margin-top:4px;">
                    境界：<b>${realmName}</b> · 流派：<b>${SCHOOL_LABEL[activeNpc.school]}</b> · 身份：${activeNpc.title} · 现居：${locName}
                    ${
                      npcPartner
                        ? `<br/><span style="color:var(--vermilion);">❤ 已有道侣：${npcPartner.name}（${REALMS[npcPartner.realmIndex]?.name}境，动其必遭复仇！）</span>`
                        : ''
                    }
                  </div>
                </div>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                <button class="ink-btn" data-act="chat">闲聊论道 (1日)</button>
                <button class="ink-btn" data-act="gift" ${save.gold < 80 ? 'disabled' : ''}>赠礼 (80灵石)</button>
                <button class="ink-btn jade" data-act="dual" ${canDual ? '' : 'disabled'}>双修共进 (5日)</button>
                ${
                  canCompanion
                    ? `<button class="ink-btn ${isCompanion ? 'primary' : 'jade'}" data-act="companion">${
                        isCompanion ? '✦ 同行助战中（点此取消）' : '邀为同行助战队友'
                      }</button>`
                    : ''
                }
                ${canMaster ? `<button class="ink-btn jade" data-act="apprentice">拜师学艺</button>` : ''}
                ${
                  canBond
                    ? `<button class="ink-btn primary" data-act="partner">结为道侣</button>
                       <button class="ink-btn" data-act="swear">义结金兰</button>`
                    : ''
                }
                <button class="ink-btn" data-act="spar">切磋比武</button>
                <button class="ink-btn ghost" data-act="steal">暗中偷窃</button>
                <button class="ink-btn primary" data-act="kill">约战夺宝(死斗)</button>
              </div>
            </div>
          `;
        })()
      : '';

    const cardsHtml =
      pageSlice.length === 0
        ? `<p style="font-size:13px;color:var(--ink-soft);">当前筛选条件下暂无修士，可切换「八荒英杰榜」或调整筛选条件。</p>`
        : pageSlice
            .map((n) => {
              const realmName = REALMS[n.realmIndex]?.name || '炼气';
              const locName = save.mapNodes.find((x) => x.id === n.nodeId)?.name || '游历';
              const relColor =
                n.relation === '仇敌'
                  ? 'var(--vermilion)'
                  : n.relation === '道侣'
                  ? '#b83b6e'
                  : n.relation === '师父'
                  ? '#c9922b'
                  : 'var(--jade)';
              return `
                <div class="item-card" style="cursor:pointer;" data-pick-npc="${n.id}">
                  <div style="display:flex;gap:8px;align-items:center;">
                    ${portrait(n.school, n.gender, 38)}
                    <div style="flex:1;min-width:0;">
                      <div class="i-head">
                        <span>${n.name} <small style="color:var(--ink-soft);">(${n.personality})</small></span>
                        <span class="tag-pill" style="color:${relColor};border-color:${relColor};">${n.relation}</span>
                      </div>
                      <div class="i-desc">${realmName}境 · ${SCHOOL_LABEL[n.school]} · ${n.title}</div>
                    </div>
                  </div>
                  <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--ink-soft);">
                    <span>位于：${locName}</span>
                    <span>好感：${n.affinity}</span>
                  </div>
                </div>
              `;
            })
            .join('');

    const pagerHtml =
      totalPages > 1
        ? `
      <div style="display:flex;justify-content:center;align-items:center;gap:12px;margin-top:10px;">
        <button class="ink-btn ghost" data-prev ${page <= 0 ? 'disabled' : ''}>上一页</button>
        <span style="font-size:12px;">第 ${page + 1} / ${totalPages} 页</span>
        <button class="ink-btn ghost" data-next ${page >= totalPages - 1 ? 'disabled' : ''}>下一页</button>
      </div>
    `
        : '';

    body.innerHTML = `${header}${detailHtml}<div class="list-grid">${cardsHtml}</div>${pagerHtml}`;

    const searchEl = body.querySelector('#npc-search') as HTMLInputElement;
    searchEl?.addEventListener('change', () => {
      searchQuery = searchEl.value;
      page = 0;
      render();
    });
    const realmEl = body.querySelector('#npc-realm-flt') as HTMLSelectElement;
    realmEl?.addEventListener('change', () => {
      realmFilter = Number(realmEl.value);
      page = 0;
      render();
    });

    body.querySelector('[data-prev]')?.addEventListener('click', () => {
      page--;
      render();
    });
    body.querySelector('[data-next]')?.addEventListener('click', () => {
      page++;
      render();
    });

    body.querySelectorAll('[data-flt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioEngine.playClick();
        filter = btn.getAttribute('data-flt') as typeof filter;
        page = 0;
        render();
      });
    });

    body.querySelectorAll('[data-pick-npc]').forEach((el) => {
      el.addEventListener('click', () => {
        AudioEngine.playClick();
        activeNpcId = el.getAttribute('data-pick-npc');
        render();
      });
    });

    body.querySelectorAll('[data-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!activeNpc) return;
        const act = btn.getAttribute('data-act');
        AudioEngine.playClick();

        if (act === 'chat') {
          const gain = 10 + Math.floor(Math.random() * 10);
          activeNpc.affinity = Math.min(100, activeNpc.affinity + gain);
          updateRelation(activeNpc);
          const e = gainExp(save, 55 * Math.pow(1.45, Math.min(activeNpc.realmIndex, save.realmIndex + 1)));
          advanceDays(save, 1);
          showToast(`与【${activeNpc.name}】品茗论道，好感 +${gain}，修为 +${e}`);
        } else if (act === 'gift') {
          if (save.gold < 80) return;
          save.gold -= 80;
          activeNpc.affinity = Math.min(100, activeNpc.affinity + 24);
          updateRelation(activeNpc);
          SaveManager.save(save);
          showToast(`赠予【${activeNpc.name}】80 灵石，对方大喜，好感 +24！`);
        } else if (act === 'dual') {
          const e = gainExp(save, 190 * Math.pow(1.6, Math.max(save.realmIndex, activeNpc.realmIndex)));
          save.hpRatio = 1;
          save.mpRatio = 1;
          activeNpc.affinity = Math.min(100, activeNpc.affinity + 12);
          advanceDays(save, 5);
          AudioEngine.playBreakthrough();
          addLog(save, `与【${activeNpc.name}】双修五日，阴阳调和，修为暴涨 +${e}！`);
          showToast(`双修圆满！修为 +${e}，状态全满！`, 3000);
        } else if (act === 'companion') {
          if (save.companionNpcId === activeNpc.id) {
            save.companionNpcId = null;
            showToast(`已取消【${activeNpc.name}】同行助战`);
          } else {
            save.companionNpcId = activeNpc.id;
            showToast(`【${activeNpc.name}】已加入同行助战，将在所有战斗中与你并肩作战！`, 3200);
          }
          SaveManager.save(save);
        } else if (act === 'apprentice') {
          activeNpc.relation = '师父';
          AudioEngine.playBreakthrough();
          addLog(save, `你行拜师大礼，拜【${activeNpc.title}·${activeNpc.name}】为师！`);
          SaveManager.save(save);
          showToast(`拜师成功！师父【${activeNpc.name}】每月将飞剑传功并有机会赐下秘籍！`, 3400);
        } else if (act === 'partner') {
          activeNpc.relation = '道侣';
          AudioEngine.playBreakthrough();
          addLog(save, `你与【${activeNpc.name}】互许终生，正式结为仙途道侣！`);
          SaveManager.save(save);
          showToast(`恭喜与【${activeNpc.name}】结为道侣！每月可能收到对方馈赠！`, 3200);
        } else if (act === 'swear') {
          activeNpc.relation = '结义';
          AudioEngine.playBreakthrough();
          addLog(save, `你与【${activeNpc.name}】撮土为香，义结金兰！`);
          SaveManager.save(save);
          showToast(`恭喜与【${activeNpc.name}】义结金兰！`);
        } else if (act === 'steal') {
          const luck = computePlayerStats(save).luck;
          const success = Math.random() * 100 < 32 + luck * 0.5 - Math.max(0, activeNpc.realmIndex - save.realmIndex) * 15;
          if (success) {
            const loot = Math.round(120 * Math.pow(1.5, activeNpc.realmIndex));
            save.gold += loot;
            addMaterial(save, 'herb_chiyan', 1);
            SaveManager.save(save);
            showToast(`妙手空空！顺走【${activeNpc.name}】${loot} 灵石与赤焰朱果！`);
          } else {
            activeNpc.affinity = Math.max(-100, activeNpc.affinity - 55);
            activeNpc.relation = '仇敌';
            addLog(save, `偷窃【${activeNpc.name}】失手被当场擒获，二人结下死仇！`);
            SaveManager.save(save);
            showToast(`偷窃失手！【${activeNpc.name}】勃然大怒，与你结为仇敌！`, 3200);
          }
        } else if (act === 'spar' || act === 'kill') {
          backdrop.remove();
          onStartNpcDuel(activeNpc, act === 'kill');
          return;
        }
        render();
      });
    });
  };

  render();
}

// ==========================================
// 3. 八荒季度拍卖会（与 360 位 NPC 实时举牌竞价）
// ==========================================
export function openAuctionModal(save: SaveData, onRefresh: () => void): void {
  const { body } = createModal('八荒仙城 · 季度拍卖会', onRefresh);
  const lots = save.auctionLots || [];
  let biddingLot: AuctionLot | null = null;
  let currentBid = 0;
  let currentHolder = '无';
  let round = 0;
  let bidLog: string[] = [];

  const getRivalName = (): string => {
    const alive = (save.npcs || []).filter((n) => n.alive);
    if (alive.length === 0) return '神秘金丹散修';
    return alive[Math.floor(Math.random() * alive.length)].name;
  };

  const render = () => {
    if (!biddingLot) {
      const cards = lots
        .map(
          (lot) => `
          <div class="item-card rarity-${lot.rarity}">
            <div>
              <div class="i-head">
                <span class="rarity-${lot.rarity}">${lot.name}</span>
                <span class="tag-pill">${lot.sold ? '已成交' : `起拍 ${lot.basePrice}`}</span>
              </div>
              <div class="i-desc" style="margin-top:4px;">${lot.desc}</div>
            </div>
            <button class="ink-btn primary" data-bid-start="${lot.id}" ${lot.sold ? 'disabled' : ''}>
              ${lot.sold ? '已拍出' : '参与竞拍'}
            </button>
          </div>
        `
        )
        .join('');

      body.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <span style="font-size:12px;color:var(--ink-soft);">每逢 3/6/9/12 月刷新压轴珍宝，与八荒修士同台竞价！</span>
          <span class="tag-pill">我的灵石：<b>${save.gold}</b></span>
        </div>
        <div class="list-grid">${cards}</div>
      `;

      body.querySelectorAll('[data-bid-start]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-bid-start')!;
          const lot = lots.find((l) => l.id === id);
          if (!lot || lot.sold) return;
          AudioEngine.playClick();
          biddingLot = lot;
          currentBid = lot.basePrice;
          currentHolder = getRivalName();
          round = 1;
          bidLog = [`拍卖师落槌开拍【${lot.name}】！`, `【${currentHolder}】率先举牌出价 ${currentBid} 灵石！`];
          render();
        });
      });
      return;
    }

    const step10 = Math.max(20, Math.round(currentBid * 0.12));
    const step25 = Math.max(50, Math.round(currentBid * 0.28));
    const bid10 = currentBid + step10;
    const bid25 = currentBid + step25;

    const finalize = (won: boolean) => {
      if (!biddingLot) return;
      biddingLot.sold = true;
      if (won) {
        save.gold -= currentBid;
        if (biddingLot.kind === 'skill' && biddingLot.skill) {
          save.skillBag.unshift(biddingLot.skill);
        } else if (biddingLot.kind === 'material' && biddingLot.materialId) {
          addMaterial(save, biddingLot.materialId, biddingLot.materialCount || 1);
        } else if (biddingLot.kind === 'artifact' && biddingLot.artifact) {
          save.artifactBag = save.artifactBag || [];
          if (!save.equippedArtifact) save.equippedArtifact = { ...biddingLot.artifact };
          else save.artifactBag.unshift({ ...biddingLot.artifact });
        }
        AudioEngine.playBreakthrough();
        addLog(save, `在八荒拍卖会以 ${currentBid} 灵石力压群雄，拍得【${biddingLot.name}】！`);
        showToast(`恭喜拍得【${biddingLot.name}】！`, 3200);
      } else {
        addLog(save, `拍卖会【${biddingLot.name}】被【${currentHolder}】以 ${currentBid} 灵石拍走。`);
        showToast(`【${biddingLot.name}】被 ${currentHolder} 拍走了！`);
      }
      SaveManager.save(save);
      biddingLot = null;
      render();
    };

    const playerBid = (price: number, intimidate: boolean) => {
      if (save.gold < price || !biddingLot) return;
      AudioEngine.playClick();
      currentBid = price;
      currentHolder = save.name;
      bidLog.unshift(`你举牌加价至 ${currentBid} 灵石！`);
      round += 1;

      const maxNpcWilling = biddingLot.basePrice * (intimidate ? 1.55 : 1.95);
      if (round > 3 || currentBid >= maxNpcWilling || Math.random() < (intimidate ? 0.55 : 0.3)) {
        bidLog.unshift(`全场鸦雀无声，三次倒数落槌！`);
        finalize(true);
        return;
      }
      const rival = getRivalName();
      currentBid = Math.round(currentBid * (1.12 + Math.random() * 0.08));
      currentHolder = rival;
      bidLog.unshift(`【${rival}】冷哼一声，抬价至 ${currentBid} 灵石！`);
      render();
    };

    body.innerHTML = `
      <div class="item-card rarity-${biddingLot.rarity}" style="padding:14px;">
        <div class="i-head">
          <span class="rarity-${biddingLot.rarity}" style="font-size:16px;">正在竞拍：${biddingLot.name}</span>
          <span class="tag-pill">我的灵石：<b>${save.gold}</b></span>
        </div>
        <p class="i-desc" style="margin:6px 0;">${biddingLot.desc}</p>
        <div class="stat-strip" style="margin:8px 0;">
          <span>当前最高价：<b>${currentBid} 灵石</b></span>
          <span>当前领拍者：<b>${currentHolder}</b></span>
          <span>竞价轮次：<b>第 ${round} / 3 轮</b></span>
        </div>
        <div style="max-height:110px;overflow-y:auto;font-size:12px;background:rgba(255,255,255,0.5);padding:8px;border-radius:4px;margin-bottom:10px;">
          ${bidLog.map((l) => `<div>· ${l}</div>`).join('')}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="ink-btn primary" data-b10 ${save.gold < bid10 ? 'disabled' : ''}>加价至 ${bid10} 灵石</button>
          <button class="ink-btn jade" data-b25 ${save.gold < bid25 ? 'disabled' : ''}>霸气加价 ${bid25} 灵石(震慑)</button>
          <button class="ink-btn ghost" data-giveup>放弃竞拍</button>
        </div>
      </div>
    `;

    body.querySelector('[data-b10]')?.addEventListener('click', () => playerBid(bid10, false));
    body.querySelector('[data-b25]')?.addEventListener('click', () => playerBid(bid25, true));
    body.querySelector('[data-giveup]')?.addEventListener('click', () => finalize(false));
  };

  render();
}
