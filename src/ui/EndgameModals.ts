import { FRONTIERS, frontierBoss, frontierPool } from '../data/frontier';
import { beastArt } from '../art/Atlas';
import { createArtifactSvg } from '../art/Sprites';
import { AudioEngine } from '../core/AudioEngine';
import { addLog } from '../core/GameState';
import { SaveManager } from '../core/SaveManager';
import { GACHA_ARTIFACTS } from '../data/gachaArtifacts';
import { MONSTERS } from '../data/monsters';
import { DESTINY_TRAITS } from '../data/traits';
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

// ==========================================
// 1. 无尽爬塔 · 镇妖仙塔
// ==========================================
export function openTowerModal(
  save: SaveData,
  onStartTowerFloor: (floor: number) => void,
  onRefresh: () => void
): void {
  const { backdrop, body } = createModal('镇妖仙塔 · 无尽神兽试炼', onRefresh);
  const cleared = save.towerFloor || 0;
  const nextFloor = cleared + 1;
  const allBosses = Object.values(MONSTERS).filter((m) => m.isBoss);
  const nextBoss = allBosses[(nextFloor - 1) % allBosses.length];
  const isMilestone = nextFloor % 5 === 0;

  body.innerHTML = `
    <div class="item-card" style="padding:16px;border-color:var(--gold);margin-bottom:12px;">
      <div class="i-head">
        <span style="font-size:17px;color:var(--vermilion);">当前最高通关：第 ${cleared} 层</span>
        <span class="tag-pill">无限层数 · 检验极限 BD</span>
      </div>
      <p class="i-desc" style="font-size:13px;margin:8px 0;">
        镇妖仙塔封印着二十位太古山海神兽。每首次攻破 1 层必奖 <b>160 仙缘玉（1 抽）</b>；每逢 5 的倍数层额外爆出 <b>480 仙缘玉 + 天道玄露 ×1</b>！
      </p>
      <div class="stat-strip" style="margin:10px 0;">
        <span>下一挑战：<b>第 ${nextFloor} 层</b></span>
        <span>镇守神兽：<b>${nextBoss.name}</b>${isMilestone ? ' + 副神兽双 Boss!' : ''}</span>
        <span>首通奖励：<b style="color:#6b4ce6;">${isMilestone ? '640 仙缘玉 + 天道玄露' : '160 仙缘玉'}</b></span>
      </div>
      <div style="display:flex;gap:10px;justify-content:flex-end;">
        ${
          cleared > 0
            ? `<button class="ink-btn" data-replay>重刷第 ${cleared} 层（刷修为/器魄）</button>`
            : ''
        }
        <button class="ink-btn gacha-gold-btn" data-climb>登塔挑战第 ${nextFloor} 层！</button>
      </div>
    </div>
  `;

  body.querySelector('[data-climb]')?.addEventListener('click', () => {
    AudioEngine.playClick();
    backdrop.remove();
    onStartTowerFloor(nextFloor);
  });
  body.querySelector('[data-replay]')?.addEventListener('click', () => {
    AudioEngine.playClick();
    backdrop.remove();
    onStartTowerFloor(cleared);
  });
}

// ==========================================
// 2. 八荒全图鉴 & 成就殿堂（领海量仙缘玉）
// ==========================================
interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  rewardJade: number;
  check: (s: SaveData) => boolean;
}

const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'ach_zhuji', title: '筑基成道', desc: '突破至筑基境', rewardJade: 320, check: (s) => s.realmIndex >= 1 },
  { id: 'ach_jindan', title: '金丹大道', desc: '突破至金丹境', rewardJade: 480, check: (s) => s.realmIndex >= 3 },
  { id: 'ach_huashen', title: '化神领域', desc: '突破至化神境并解锁法则领域', rewardJade: 800, check: (s) => s.realmIndex >= 6 },
  { id: 'ach_dengxian', title: '羽化登仙', desc: '突破至登仙境，俯瞰八荒', rewardJade: 1600, check: (s) => s.realmIndex >= 9 },
  { id: 'ach_ssr', title: '欧皇降世', desc: '拥有至少 1 件 SSR 先天至宝', rewardJade: 320, check: (s) => (s.ownedArtifacts || []).some((a) => a.id.startsWith('ssr_')) },
  { id: 'ach_all_ssr', title: '先天四宝齐聚', desc: '集齐全部 4 件 SSR 本命法宝', rewardJade: 1600, check: (s) => (s.ownedArtifacts || []).filter((a) => a.id.startsWith('ssr_')).length >= 4 },
  { id: 'ach_partner', title: '神仙眷侣', desc: '与任意修士结为道侣', rewardJade: 320, check: (s) => (s.npcs || []).some((n) => n.alive && n.relation === '道侣') },
  { id: 'ach_master_npc', title: '名师高徒', desc: '成功拜一位高阶大能为师', rewardJade: 320, check: (s) => (s.npcs || []).some((n) => n.alive && n.relation === '师父') },
  { id: 'ach_sect_master', title: '一代宗主', desc: '成为任意宗门的宗主', rewardJade: 640, check: (s) => s.sect?.rank === 'master' },
  { id: 'ach_unify_sects', title: '一统八荒十宗', desc: '率宗门讨伐并收服至少 3 个其他宗门', rewardJade: 1600, check: (s) => (s.conqueredSects?.length || 0) >= 3 },
  { id: 'ach_tower_5', title: '镇妖初成', desc: '通关镇妖仙塔第 5 层', rewardJade: 480, check: (s) => (s.towerFloor || 0) >= 5 },
  { id: 'ach_tower_15', title: '仙塔霸主', desc: '通关镇妖仙塔第 15 层', rewardJade: 1600, check: (s) => (s.towerFloor || 0) >= 15 },
];

export function openCodexAndAchievementModal(save: SaveData, onRefresh: () => void): void {
  const { body } = createModal('八荒全图鉴 · 成就殿堂', onRefresh);
  let province = 0;
  let tab: 'mob' | 'ach' | 'artifact' | 'boss' | 'destiny' = 'ach';

  const render = () => {
    const claimed = save.claimedAchievements || [];
    const ownedArts = save.ownedArtifacts || [];
    const defeatedBosses = save.defeatedBosses || [];
    const bosses = [
      ...FRONTIERS.map((_, i) => frontierBoss(i, save.realmIndex)),
      ...Object.values(MONSTERS).filter(m => m.isBoss),
    ];
    const groups = [
      ...FRONTIERS.map((area,i) => ({ name: area.name, mobs: frontierPool(i, save.realmIndex) })),
      { name: '中土五州', mobs: Object.values(MONSTERS).filter(m => !m.isBoss) },
    ];
    const mobCount = groups.reduce((sum, group) => sum + group.mobs.length, 0);

    const header = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
        <div class="tabs" style="margin:0;border:none;padding:0;flex-wrap:wrap;">
          <button class="tab-btn ${tab === 'ach' ? 'active' : ''}" data-ctab="ach">成就领玉 (${claimed.length}/${ACHIEVEMENTS.length})</button>
          <button class="tab-btn ${tab === 'artifact' ? 'active' : ''}" data-ctab="artifact">法宝图鉴 (${ownedArts.length}/${GACHA_ARTIFACTS.length})</button>
          <button class="tab-btn ${tab === 'boss' ? 'active' : ''}" data-ctab="boss">神兽图鉴 (${bosses.filter(b => defeatedBosses.includes(b.id)).length}/${bosses.length})</button>
          <button class="tab-btn ${tab === 'mob' ? 'active' : ''}" data-ctab="mob">妖兽图鉴 (${mobCount})</button>
          <button class="tab-btn ${tab === 'destiny' ? 'active' : ''}" data-ctab="destiny">天命图鉴 (${save.destinies.length}/${DESTINY_TRAITS.length})</button>
        </div>
        <span class="tag-pill">仙缘玉：<b>${save.immortalJade || 0}</b></span>
      </div>
    `;

    if (tab === 'ach') {
      const cards = ACHIEVEMENTS.map((a) => {
        const done = a.check(save);
        const isClaimed = claimed.includes(a.id);
        return `
          <div class="item-card" style="${done && !isClaimed ? 'border-color:var(--gold);background:#fff9eb;' : ''}">
            <div>
              <div class="i-head">
                <span>${a.title}</span>
                <span class="tag-pill" style="color:#6b4ce6;">+${a.rewardJade} 仙缘玉</span>
              </div>
              <div class="i-desc" style="margin-top:4px;">${a.desc}</div>
            </div>
            <button class="ink-btn ${done && !isClaimed ? 'primary' : ''}" data-claim-ach="${a.id}" ${
          done && !isClaimed ? '' : 'disabled'
        }>${isClaimed ? '已领取' : done ? '领取仙缘玉' : '未达成'}</button>
          </div>
        `;
      }).join('');
      body.innerHTML = `${header}<div class="list-grid">${cards}</div>`;

      body.querySelectorAll('[data-claim-ach]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-claim-ach')!;
          const a = ACHIEVEMENTS.find((x) => x.id === id);
          if (!a || !a.check(save) || claimed.includes(id)) return;
          save.claimedAchievements = [...claimed, id];
          save.immortalJade = (save.immortalJade || 0) + a.rewardJade;
          AudioEngine.playBreakthrough();
          addLog(save, `达成成就【${a.title}】，领取仙缘玉 +${a.rewardJade}！`);
          SaveManager.save(save);
          showToast(`成就【${a.title}】达成！仙缘玉 +${a.rewardJade}！`, 3000);
          render();
        });
      });
    } else if (tab === 'artifact') {
      const cards = GACHA_ARTIFACTS.map((tpl) => {
        const own = ownedArts.find((x) => x.id === tpl.id);
        return `
          <div class="item-card" style="opacity:${own ? 1 : 0.52};">
            <div style="display:flex;gap:8px;align-items:center;">
              ${createArtifactSvg(tpl.effectType, tpl.grade, 42)}
              <div>
                <div class="i-head"><span>[${tpl.grade}] ${tpl.name}</span><span class="tag-pill">${own ? `${own.constellation}命` : '未获得'}</span></div>
                <div class="i-desc">${tpl.desc}</div>
              </div>
            </div>
          </div>
        `;
      }).join('');
      body.innerHTML = `${header}<div class="list-grid">${cards}</div>`;
    } else if (tab === 'mob') {
      const active = groups[province];
      body.innerHTML = `${header}
        <div class="region-picker bestiary-tabs">
          ${groups.map((group, i) => `<button data-province="${i}" aria-pressed="${province === i}">${group.name} · ${group.mobs.length}</button>`).join('')}
        </div>
        <div class="bestiary">
          ${active.mobs.map(m => `<div class="item-card">
            ${beastArt(m.id, 82)}
            <strong>${m.name}</strong>
            <small>${m.behavior === 'charger' ? '冲锋' : m.behavior === 'ranged' ? '远攻' : '近战'} · 体力 ${m.hp}</small>
          </div>`).join('')}
        </div>`;
      body.querySelectorAll<HTMLButtonElement>('[data-province]').forEach(btn => {
        btn.onclick = () => { province = Number(btn.dataset.province); render(); };
      });
    } else if (tab === 'boss') {
      const cards = bosses
        .map((b) => {
          const met = defeatedBosses.includes(b.id);
          const lord = FRONTIERS.find(f => f.boss.id === b.id)?.boss;
          if (lord) return `
            <article class="item-card lord-entry">
              ${beastArt(b.id, 108)}
              <div>
                <div class="i-head">${b.name}<span class="tag-pill">${met ? '已讨伐' : '未击败'}</span></div>
                <div class="i-desc">${b.title} · 随境</div>
                <strong style="color:${lord.color}">${lord.skills.join(' · ')}</strong>
                <div class="i-desc">${lord.hint}</div>
              </div>
            </article>`;
          return `
            <div class="item-card" style="border-color:${met ? b.accentColor : 'var(--ink-faint)'};">
              <div class="i-head">
                <span>${beastArt(b.id)}${b.name}</span>
                <span class="tag-pill">${met ? '已讨伐' : '未击败'}</span>
              </div>
              <div class="i-desc">${b.title || ''} · 血量 ${b.hp}</div>
            </div>
          `;
        })
        .join('');
      body.innerHTML = `${header}<div class="list-grid">${cards}</div>`;
    } else {
      const cards = DESTINY_TRAITS.map((d) => {
        const has = save.destinies.includes(d.id);
        return `
          <div class="item-card" style="opacity:${has ? 1 : 0.55};">
            <div class="i-head"><span>${d.name}</span><span class="tag-pill">${has ? '已觉醒' : d.tag}</span></div>
            <div class="i-desc">${d.desc}</div>
          </div>
        `;
      }).join('');
      body.innerHTML = `${header}<div class="list-grid">${cards}</div>`;
    }

    body.querySelectorAll('[data-ctab]').forEach((b) => {
      b.addEventListener('click', () => {
        AudioEngine.playClick();
        tab = b.getAttribute('data-ctab') as typeof tab;
        render();
      });
    });
  };

  render();
}
