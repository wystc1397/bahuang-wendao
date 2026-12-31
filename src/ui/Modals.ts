import { AudioEngine } from '../core/AudioEngine';
import { PwaManager } from '../core/PwaManager';
import {
  addLog,
  addMaterial,
  advanceDays,
  computePlayerStats,
  gainExp,
  gainGold,
  getCurrentMaxExp,
  getMaterialCount,
  getRealmDisplayName,
} from '../core/GameState';
import { SaveManager } from '../core/SaveManager';
import {
  ALCHEMY_RECIPES,
  ALL_SCHOOLS,
  ARTIFACT_TEMPLATES,
  DOMAINS,
  MATERIALS,
  RARITY_LABEL,
  REALMS,
  SCHOOL_LABEL,
} from '../data/realms';
import { promoteSkillRealm, refineSkillItem, rollRandomSkill } from '../data/skills';
import { DESTINY_TRAITS, rollDestinies } from '../data/traits';
import { AdventureEvent, DomainId, SaveData, SkillItem, SkillSlot } from '../types/game';
import { showToast } from './Toast';

const SLOT_NAME: Record<SkillSlot, string> = {
  attack: '武/灵技',
  special: '绝技',
  motion: '身法',
  ultimate: '神通',
  mind_hp: '心法·经',
  mind_mp: '心法·诀',
  mind_atk: '心法·录',
  mind_def: '心法·大法',
};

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

function renderSkillCardHtml(
  sk: SkillItem,
  actionButtonsHtml: string,
  extraText = '',
  lockSlot?: SkillSlot
): string {
  const affixes = sk.affixes
    .map((a, idx) => {
      if (lockSlot) {
        return `<div class="i-affix" style="display:flex;justify-content:space-between;align-items:center;gap:4px;">
          <span>· ${a.label}</span>
          <button class="ink-btn ghost" style="padding:1px 5px;font-size:10px;" data-toggle-lock="${lockSlot}:${idx}">${
          a.locked ? '已锁🔒' : '锁定'
        }</button>
        </div>`;
      }
      return `<div class="i-affix">· ${a.label}</div>`;
    })
    .join('');
  const reqName = REALMS[sk.realmReq]?.name || '炼气';
  return `
    <div class="item-card rarity-${sk.rarity}">
      <div>
        <div class="i-head">
          <span class="rarity-${sk.rarity}">【${RARITY_LABEL[sk.rarity]}】${sk.name}</span>
          <span class="tag-pill">${SLOT_NAME[sk.slot]}</span>
        </div>
        <div class="i-desc" style="margin:4px 0;">
          ${SCHOOL_LABEL[sk.school]} · ${reqName}期 · 冷却 ${sk.cooldown}s · 耗蓝 ${sk.mpCost}
        </div>
        <div class="i-desc">${sk.desc}</div>
        ${affixes}
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:6px;flex-wrap:wrap;">
        <span style="font-size:11px;color:var(--ink-soft);">${extraText}</span>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">${actionButtonsHtml}</div>
      </div>
    </div>
  `;
}

// 1. 角色属性、功法参悟、本命法宝与储物戒面板
export function openCharacterModal(
  save: SaveData,
  onRefresh: () => void,
  initialTab: 'stats' | 'skills' | 'artifact' | 'bag' = 'stats'
): void {
  const { body } = createModal(`道友 · ${save.name}`, onRefresh);
  let tab = initialTab;

  const render = () => {
    const stats = computePlayerStats(save);
    const maxExp = getCurrentMaxExp(save);
    const daoEssence = save.daoEssence || 0;
    const tabsHtml = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:10px;border-bottom:1px solid var(--ink-faint);padding-bottom:8px;">
        <div class="tabs" style="margin:0;border:none;padding:0;">
          <button class="tab-btn ${tab === 'stats' ? 'active' : ''}" data-tab="stats">修为气运</button>
          <button class="tab-btn ${tab === 'skills' ? 'active' : ''}" data-tab="skills">功法参悟 (${save.skillBag.length})</button>
          <button class="tab-btn ${tab === 'artifact' ? 'active' : ''}" data-tab="artifact">本命法宝</button>
          <button class="tab-btn ${tab === 'bag' ? 'active' : ''}" data-tab="bag">储物戒 (${save.materials.length})</button>
        </div>
        <div class="tag-pill">道韵：<b>${daoEssence}</b></div>
      </div>
    `;

    if (tab === 'stats') {
      const traitHtml = save.innateTraits
        .map(
          (t) => `
          <div class="trait-card rarity-${t.rarity}">
            <div class="t-name rarity-${t.rarity}">${t.name}</div>
            <div class="t-desc">${t.desc}</div>
          </div>`
        )
        .join('');
      const destinyHtml =
        save.destinies.length === 0
          ? `<div style="font-size:12px;color:var(--ink-soft);">尚未获得逆天改命（突破大境界时三选一获得）</div>`
          : save.destinies
              .map((id) => {
                const d = DESTINY_TRAITS.find((x) => x.id === id);
                if (!d) return '';
                return `<div class="trait-card rarity-red"><div class="t-name rarity-red">${d.name} · ${d.tag}</div><div class="t-desc">${d.desc}</div></div>`;
              })
              .join('');

      body.innerHTML = `
        ${tabsHtml}
        <div class="stat-strip" style="margin-bottom:10px;">
          <span><b>境界</b>：${getRealmDisplayName(save)}</span>
          <span><b>修为</b>：${save.exp} / ${maxExp}</span>
          <span><b>体力</b>：${stats.hp} / ${stats.maxHp}</span>
          <span><b>灵力</b>：${stats.mp} / ${stats.maxMp}</span>
          <span><b>攻击</b>：${stats.atk}</span>
          <span><b>防御</b>：${stats.def}</span>
          <span><b>会心</b>：${stats.crit}%</span>
          <span><b>冷却缩减</b>：${stats.cdReducePct}%</span>
          <span><b>悟性</b>：${stats.comprehension}</span>
          <span><b>幸运</b>：${stats.luck}</span>
          <span><b>十二大道资质</b>：${ALL_SCHOOLS.map((sc) => `${SCHOOL_LABEL[sc].slice(0, 1)}${stats.aptitude[sc]}`).join(' ')}</span>
        </div>
        <h4 style="margin:6px 0;">化神法则领域 ${save.realmIndex >= 6 ? '（已解锁，点击切换）' : '（化神境解锁）'}</h4>
        <div class="list-grid" style="margin-bottom:10px;">
          ${DOMAINS.map((d) => {
            const active = save.equippedDomain === d.id;
            const locked = save.realmIndex < 6;
            return `
              <div class="item-card" style="${active ? 'border-color:var(--vermilion);' : ''}">
                <div class="i-head"><span>${d.name}</span>${active ? '<span class="tag-pill">已装备</span>' : ''}</div>
                <div class="i-desc">${d.desc}</div>
                <button class="ink-btn ${active ? 'jade' : 'primary'}" data-pick-domain="${d.id}" ${
              locked || active ? 'disabled' : ''
            }>${locked ? '需化神境' : active ? '当前领域' : '修习此域'}</button>
              </div>
            `;
          }).join('')}
        </div>
        <h4 style="margin:6px 0;">先天气运</h4>
        <div class="trait-grid">${traitHtml}</div>
        <h4 style="margin:10px 0 6px;">逆天改命</h4>
        <div class="trait-grid">${destinyHtml}</div>
      `;
      body.querySelectorAll('[data-pick-domain]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (save.realmIndex < 6) return;
          save.equippedDomain = btn.getAttribute('data-pick-domain') as DomainId;
          AudioEngine.playBreakthrough();
          SaveManager.save(save);
          showToast('已切换化神法则领域！战斗中可主动释放！');
          render();
        });
      });
    } else if (tab === 'skills') {
      const equippedSlots: SkillSlot[] = [
        'attack',
        'special',
        'motion',
        'ultimate',
        'mind_hp',
        'mind_mp',
        'mind_atk',
        'mind_def',
      ];
      const eqHtml = equippedSlots
        .map((slot) => {
          const sk = save.equipped[slot];
          if (!sk) {
            return `<div class="item-card"><div class="i-head"><span>${SLOT_NAME[slot]}</span><span style="color:var(--ink-soft);">未装备</span></div><div class="i-desc">可在琅琊阁购买或斩杀妖兽获取。</div></div>`;
          }
          const lockedCnt = sk.affixes.filter((a) => a.locked).length;
          const refineCost = 40 + (sk.refineCount || 0) * 20 + lockedCnt * 35;
          const canPromote = sk.realmReq < save.realmIndex;
          const promoteDao = 80 + save.realmIndex * 40;
          const btns = `
            <button class="ink-btn jade" data-refine-eq="${slot}" ${daoEssence < refineCost ? 'disabled' : ''}>参悟洗炼 (${refineCost}道韵)</button>
            ${
              canPromote
                ? `<button class="ink-btn primary" data-promote-eq="${slot}" ${
                    daoEssence < promoteDao ? 'disabled' : ''
                  }>升阶至${REALMS[save.realmIndex]?.name} (${promoteDao}道韵)</button>`
                : ''
            }
          `;
          return renderSkillCardHtml(sk, btns, `已参悟 ${sk.refineCount || 0} 次`, slot);
        })
        .join('');

      const bagHtml =
        save.skillBag.length === 0
          ? `<div style="font-size:12px;color:var(--ink-soft);">秘籍行囊为空，前往琅琊阁或秘境获取。多余功法可分解为「道韵」用于参悟洗炼！</div>`
          : save.skillBag
              .map((sk) => {
                const salvageVal = Math.max(25, Math.round(sk.price * 0.25));
                const btns = `
                  <button class="ink-btn ghost" data-salvage="${sk.uid}">分解(+${salvageVal}道韵)</button>
                  <button class="ink-btn primary" data-equip="${sk.uid}" ${
                  sk.realmReq > save.realmIndex ? 'disabled' : ''
                }>${sk.realmReq > save.realmIndex ? '境界不足' : '装备'}</button>
                `;
                return renderSkillCardHtml(sk, btns);
              })
              .join('');

      body.innerHTML = `
        ${tabsHtml}
        <h4 style="margin:0 0 8px;">当前已装备功法（消耗道韵可洗炼词条并有概率升品！）</h4>
        <div class="list-grid" style="margin-bottom:14px;">${eqHtml}</div>
        <h4 style="margin:0 0 8px;">秘籍行囊</h4>
        <div class="list-grid">${bagHtml}</div>
      `;

      body.querySelectorAll('[data-toggle-lock]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [slot, idxStr] = btn.getAttribute('data-toggle-lock')!.split(':');
          const sk = save.equipped[slot as SkillSlot];
          if (!sk) return;
          const idx = Number(idxStr);
          const af = sk.affixes[idx];
          if (!af) return;
          const lockedCnt = sk.affixes.filter((x) => x.locked).length;
          if (!af.locked && lockedCnt >= 2) {
            showToast('单本功法最多锁定 2 条词条');
            return;
          }
          af.locked = !af.locked;
          AudioEngine.playClick();
          SaveManager.save(save);
          render();
        });
      });

      body.querySelectorAll('[data-promote-eq]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const slot = btn.getAttribute('data-promote-eq') as SkillSlot;
          const sk = save.equipped[slot];
          if (!sk || sk.realmReq >= save.realmIndex) return;
          const cost = 80 + save.realmIndex * 40;
          if ((save.daoEssence || 0) < cost) return;
          save.daoEssence = (save.daoEssence || 0) - cost;
          promoteSkillRealm(sk, save.realmIndex);
          AudioEngine.playBreakthrough();
          SaveManager.save(save);
          showToast(`【${sk.name}】成功升阶至【${REALMS[save.realmIndex]?.name}期】，极品词条悉数保留！`, 3200);
          render();
        });
      });

      body.querySelectorAll('[data-refine-eq]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const slot = btn.getAttribute('data-refine-eq') as SkillSlot;
          const sk = save.equipped[slot];
          if (!sk) return;
          const lockedCnt = sk.affixes.filter((a) => a.locked).length;
          const cost = 40 + (sk.refineCount || 0) * 20 + lockedCnt * 35;
          if ((save.daoEssence || 0) < cost) return;
          save.daoEssence = (save.daoEssence || 0) - cost;
          const res = refineSkillItem(sk, stats.comprehension);
          AudioEngine.playBreakthrough();
          SaveManager.save(save);
          showToast(
            res.upgraded
              ? `顿悟天机！【${sk.name}】进阶至【${RARITY_LABEL[sk.rarity]}】且词条焕然一新！`
              : `参悟完成，【${sk.name}】词条已重铸！`,
            3000
          );
          render();
        });
      });

      body.querySelectorAll('[data-salvage]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const uid = btn.getAttribute('data-salvage')!;
          const idx = save.skillBag.findIndex((x) => x.uid === uid);
          if (idx < 0) return;
          const sk = save.skillBag[idx];
          const val = Math.max(25, Math.round(sk.price * 0.25));
          save.skillBag.splice(idx, 1);
          save.daoEssence = (save.daoEssence || 0) + val;
          AudioEngine.playClick();
          SaveManager.save(save);
          showToast(`分解【${sk.name}】，获得 ${val} 道韵`);
          render();
        });
      });

      body.querySelectorAll('[data-equip]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const uid = btn.getAttribute('data-equip')!;
          const idx = save.skillBag.findIndex((x) => x.uid === uid);
          if (idx < 0) return;
          const next = save.skillBag[idx];
          if (next.realmReq > save.realmIndex) return;
          const old = save.equipped[next.slot];
          save.equipped[next.slot] = next;
          save.skillBag.splice(idx, 1);
          if (old) save.skillBag.unshift(old);
          AudioEngine.playClick();
          SaveManager.save(save);
          showToast(`已装备【${next.name}】`);
          render();
        });
      });
    } else if (tab === 'artifact') {
      const eq = save.equippedArtifact;
      const upCost = eq ? 280 * (eq.level || 1) : 0;
      const eqHtml = eq
        ? `
          <div class="item-card rarity-${eq.rarity}" style="margin-bottom:12px;">
            <div class="i-head">
              <span class="rarity-${eq.rarity}">【${RARITY_LABEL[eq.rarity]}】${eq.name} · Lv.${eq.level}</span>
              <span class="tag-pill">已祭炼装备</span>
            </div>
            <div class="i-desc">${eq.desc}</div>
            <div class="i-affix">当前强化增益：全攻/体力 +${(eq.level - 1) * 5}%，法宝威能 +${(eq.level - 1) * 22}%</div>
            <div style="text-align:right;margin-top:6px;">
              <button class="ink-btn jade" data-upgrade-art ${save.gold < upCost ? 'disabled' : ''}>祭炼强化 (${upCost} 灵石)</button>
            </div>
          </div>
        `
        : `<p style="font-size:13px;color:var(--ink-soft);">尚未装备本命法宝，可前往城镇「宝阁」购买或在奇遇中寻得。</p>`;

      const bag = save.artifactBag || [];
      const bagHtml =
        bag.length === 0
          ? `<div style="font-size:12px;color:var(--ink-soft);">行囊中暂无其他法宝。</div>`
          : bag
              .map(
                (a, i) => `
              <div class="item-card rarity-${a.rarity}">
                <div>
                  <div class="i-head"><span class="rarity-${a.rarity}">${a.name} · Lv.${a.level}</span><span class="tag-pill">${RARITY_LABEL[a.rarity]}</span></div>
                  <div class="i-desc" style="margin-top:4px;">${a.desc}</div>
                </div>
                <button class="ink-btn primary" data-equip-art="${i}">祭炼装备</button>
              </div>`
              )
              .join('');

      body.innerHTML = `${tabsHtml}<h4 style="margin:0 0 8px;">当前本命法宝</h4>${eqHtml}<h4 style="margin:8px 0;">行囊法宝</h4><div class="list-grid">${bagHtml}</div>`;

      body.querySelector('[data-upgrade-art]')?.addEventListener('click', () => {
        if (!save.equippedArtifact || save.gold < upCost) return;
        save.gold -= upCost;
        save.equippedArtifact.level = (save.equippedArtifact.level || 1) + 1;
        AudioEngine.playBreakthrough();
        SaveManager.save(save);
        showToast(`【${save.equippedArtifact.name}】祭炼至 Lv.${save.equippedArtifact.level}！`);
        render();
      });

      body.querySelectorAll('[data-equip-art]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-equip-art'));
          const next = save.artifactBag?.[idx];
          if (!next) return;
          const old = save.equippedArtifact;
          save.equippedArtifact = next;
          save.artifactBag!.splice(idx, 1);
          if (old) save.artifactBag!.unshift(old);
          AudioEngine.playClick();
          SaveManager.save(save);
          showToast(`已装备本命法宝【${next.name}】！`);
          render();
        });
      });
    } else {
      const matHtml =
        save.materials.length === 0
          ? `<div style="font-size:12px;color:var(--ink-soft);">储物戒空空如也。</div>`
          : save.materials
              .map((entry) => {
                const m = MATERIALS[entry.id];
                if (!m) return '';
                const canUse = Boolean(m.effect);
                return `
                  <div class="item-card rarity-${m.rarity}">
                    <div>
                      <div class="i-head">
                        <span class="rarity-${m.rarity}">${m.name}</span>
                        <span class="tag-pill">×${entry.count}</span>
                      </div>
                      <div class="i-desc" style="margin-top:4px;">${m.desc}</div>
                    </div>
                    ${
                      canUse
                        ? `<button class="ink-btn jade" data-use-mat="${m.id}">服用</button>`
                        : `<span style="font-size:11px;color:var(--ink-soft);">${m.category === 'herb' ? '炼丹灵草' : '突破奇珍'}</span>`
                    }
                  </div>
                `;
              })
              .join('');

      body.innerHTML = `${tabsHtml}<div class="list-grid">${matHtml}</div>`;
      body.querySelectorAll('[data-use-mat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-use-mat')!;
          const m = MATERIALS[id];
          if (!m || getMaterialCount(save, id) <= 0) return;
          if (m.effect?.expGain) {
            addMaterial(save, id, -1);
            const g = gainExp(save, m.effect.expGain);
            showToast(`服用${m.name}，修为 +${g}`);
          } else if (m.effect?.hpRestorePct) {
            addMaterial(save, id, -1);
            save.hpRatio = Math.min(1, save.hpRatio + m.effect.hpRestorePct);
            showToast(`服用${m.name}，体力已恢复`);
          } else if (m.effect?.mpRestorePct) {
            addMaterial(save, id, -1);
            save.mpRatio = Math.min(1, save.mpRatio + m.effect.mpRestorePct);
            showToast(`服用${m.name}，灵力已恢复`);
          }
          AudioEngine.playClick();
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

// 2. 炼丹炉弹窗（阶段 2 新增）
export function openAlchemyModal(save: SaveData, onRefresh: () => void): void {
  const { body } = createModal('太上炼丹炉', onRefresh);

  const render = () => {
    const stats = computePlayerStats(save);
    const critChance = Math.min(50, Math.round(12 + stats.luck * 0.25 + stats.comprehension * 0.15));
    const cards = ALCHEMY_RECIPES.map((rec) => {
      const outMat = MATERIALS[rec.outputMaterialId];
      const ingLines = rec.ingredients
        .map((ing) => {
          const own = getMaterialCount(save, ing.id);
          const ok = own >= ing.count;
          return `<span style="color:${ok ? 'var(--jade)' : 'var(--vermilion)'};">${MATERIALS[ing.id]?.name} ${own}/${ing.count}</span>`;
        })
        .join(' · ');
      const enoughIng = rec.ingredients.every((ing) => getMaterialCount(save, ing.id) >= ing.count);
      const enoughGold = save.gold >= rec.goldCost;
      const enoughRealm = save.realmIndex >= rec.realmReq;
      const canCraft = enoughIng && enoughGold && enoughRealm;

      return `
        <div class="item-card rarity-${outMat?.rarity || 'green'}">
          <div>
            <div class="i-head">
              <span class="rarity-${outMat?.rarity || 'green'}">${rec.name}</span>
              <span class="tag-pill">${REALMS[rec.realmReq]?.name}可炼</span>
            </div>
            <div class="i-desc" style="margin:4px 0;">${rec.desc}</div>
            <div style="font-size:11px;margin-top:4px;">药材：${ingLines}</div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;">
            <span style="font-size:11px;color:var(--ink-soft);">炉火费 ${rec.goldCost} 灵石</span>
            <button class="ink-btn primary" data-craft="${rec.id}" ${canCraft ? '' : 'disabled'}>开炉炼丹</button>
          </div>
        </div>
      `;
    }).join('');

    body.innerHTML = `
      <div class="stat-strip" style="margin-bottom:10px;">
        <span>灵石：<b>${save.gold}</b></span>
        <span>青灵草：<b>${getMaterialCount(save, 'herb_qingling')}</b></span>
        <span>赤焰朱果：<b>${getMaterialCount(save, 'herb_chiyan')}</b></span>
        <span>星辰紫芝：<b>${getMaterialCount(save, 'herb_xingchen')}</b></span>
        <span>极品双倍暴击率：<b>${critChance}%</b></span>
      </div>
      <div class="list-grid">${cards}</div>
    `;

    body.querySelectorAll('[data-craft]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-craft')!;
        const rec = ALCHEMY_RECIPES.find((r) => r.id === id);
        if (!rec) return;
        if (save.gold < rec.goldCost || save.realmIndex < rec.realmReq) return;
        if (!rec.ingredients.every((ing) => getMaterialCount(save, ing.id) >= ing.count)) return;

        save.gold -= rec.goldCost;
        rec.ingredients.forEach((ing) => addMaterial(save, ing.id, -ing.count));
        const isCrit = Math.random() * 100 < critChance;
        const qty = rec.outputCount * (isCrit ? 2 : 1);
        addMaterial(save, rec.outputMaterialId, qty);
        AudioEngine.playBreakthrough();
        addLog(save, `开炉炼制【${MATERIALS[rec.outputMaterialId]?.name}】×${qty}${isCrit ? '（丹成极品双倍！）' : ''}。`);
        SaveManager.save(save);
        showToast(
          isCrit
            ? `丹成异象！双倍产出【${MATERIALS[rec.outputMaterialId]?.name}】×${qty}！`
            : `炼丹成功，获得【${MATERIALS[rec.outputMaterialId]?.name}】×${qty}`,
          2800
        );
        render();
      });
    });
  };

  render();
}

// 3. 城镇弹窗（琅琊阁 / 坊市 / 宝阁 / 客栈）
export function openTownModal(save: SaveData, townName: string, onRefresh: () => void): void {
  const { body } = createModal(`城镇 · ${townName}`, onRefresh);
  let tab: 'library' | 'market' | 'artifact' | 'inn' = 'library';

  const render = () => {
    const header = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">
        <div class="tabs" style="margin:0;border:none;padding:0;">
          <button class="tab-btn ${tab === 'library' ? 'active' : ''}" data-tab="library">琅琊阁</button>
          <button class="tab-btn ${tab === 'market' ? 'active' : ''}" data-tab="market">坊市/宝阁材</button>
          <button class="tab-btn ${tab === 'inn' ? 'active' : ''}" data-tab="inn">客栈</button>
        </div>
        <div class="tag-pill" style="font-size:13px;">灵石：<b>${save.gold}</b></div>
      </div>
    `;

    if (tab === 'library') {
      const list = save.shop.skills
        .map((sk) =>
          renderSkillCardHtml(
            sk,
            `<button class="ink-btn primary" data-buy-skill="${sk.uid}" ${save.gold < sk.price ? 'disabled' : ''}>${sk.price} 灵石</button>`,
            sk.realmReq > save.realmIndex ? '高阶秘籍' : '立即可装'
          )
        )
        .join('');
      body.innerHTML = `${header}<div class="list-grid">${list || '<p>本月功法已售罄，下月刷新。</p>'}</div>`;
      body.querySelectorAll('[data-buy-skill]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const uid = btn.getAttribute('data-buy-skill')!;
          const idx = save.shop.skills.findIndex((s) => s.uid === uid);
          if (idx < 0) return;
          const sk = save.shop.skills[idx];
          if (save.gold < sk.price) return;
          save.gold -= sk.price;
          save.skillBag.unshift(sk);
          save.shop.skills.splice(idx, 1);
          AudioEngine.playClick();
          SaveManager.save(save);
          showToast(`购得【${sk.name}】，已存入功法行囊`);
          render();
        });
      });
    } else if (tab === 'market') {
      const list = save.shop.materials
        .map((entry) => {
          const m = MATERIALS[entry.id];
          if (!m) return '';
          return `
            <div class="item-card rarity-${m.rarity}">
              <div>
                <div class="i-head">
                  <span class="rarity-${m.rarity}">${m.name}</span>
                  <span class="tag-pill">库存 ${entry.count}</span>
                </div>
                <div class="i-desc" style="margin-top:4px;">${m.desc}</div>
              </div>
              <button class="ink-btn primary" data-buy-mat="${entry.id}" ${
            save.gold < entry.price || entry.count <= 0 ? 'disabled' : ''
          }>${entry.price} 灵石购买</button>
            </div>
          `;
        })
        .join('');
      body.innerHTML = `${header}<div class="list-grid">${list}</div>`;
      body.querySelectorAll('[data-buy-mat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-buy-mat')!;
          const entry = save.shop.materials.find((x) => x.id === id);
          if (!entry || entry.count <= 0 || save.gold < entry.price) return;
          save.gold -= entry.price;
          entry.count -= 1;
          if (id === 'mat_jade_bundle') {
            save.immortalJade = (save.immortalJade || 0) + 160;
            showToast('开启仙缘玉匣，获得仙缘玉 +160！');
          } else {
            addMaterial(save, id, 1);
            showToast(`购得 ${MATERIALS[id].name}`);
          }
          AudioEngine.playClick();
          SaveManager.save(save);
          render();
        });
      });
    } else if (tab === 'artifact') {
      const arts = save.shop.artifacts || [];
      const list = arts
        .map(
          (a, idx) => `
          <div class="item-card rarity-${a.rarity}">
            <div>
              <div class="i-head">
                <span class="rarity-${a.rarity}">【${RARITY_LABEL[a.rarity]}】${a.name}</span>
              </div>
              <div class="i-desc" style="margin-top:4px;">${a.desc}</div>
            </div>
            <button class="ink-btn primary" data-buy-art="${idx}" ${save.gold < a.price ? 'disabled' : ''}>${a.price} 灵石购入</button>
          </div>`
        )
        .join('');
      body.innerHTML = `${header}<div class="list-grid">${list || '<p>本月法宝已售罄，下月刷新。</p>'}</div>`;
      body.querySelectorAll('[data-buy-art]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-buy-art'));
          const art = save.shop.artifacts?.[idx];
          if (!art || save.gold < art.price) return;
          save.gold -= art.price;
          if (!save.equippedArtifact) {
            save.equippedArtifact = { ...art };
            showToast(`购入并自动装备本命法宝【${art.name}】！`);
          } else {
            save.artifactBag = save.artifactBag || [];
            save.artifactBag.unshift({ ...art });
            showToast(`购入法宝【${art.name}】，已存入法宝行囊！`);
          }
          save.shop.artifacts!.splice(idx, 1);
          AudioEngine.playBreakthrough();
          SaveManager.save(save);
          render();
        });
      });
    } else {
      body.innerHTML = `
        ${header}
        <div class="item-card" style="padding:16px;">
          <h3 style="margin:0 0 6px;">悦来客栈 · 灵气厢房</h3>
          <p class="i-desc" style="font-size:13px;">花费 30 灵石休整 3 日，彻底恢复全部体力与灵力。</p>
          <div style="display:flex;gap:10px;margin-top:10px;flex-wrap:wrap;">
            <button class="ink-btn jade" data-rest ${save.gold < 30 ? 'disabled' : ''}>休整 3 日（30 灵石）</button>
            <button class="ink-btn" data-skip-month>闭关等待至下月刷新</button>
          </div>
        </div>
      `;
      body.querySelector('[data-rest]')?.addEventListener('click', () => {
        if (save.gold < 30) return;
        save.gold -= 30;
        save.hpRatio = 1;
        save.mpRatio = 1;
        const msg = advanceDays(save, 3);
        AudioEngine.playClick();
        showToast('精力充沛，体力与灵力已全满！');
        if (msg) showToast(msg, 3600);
        render();
      });
      body.querySelector('[data-skip-month]')?.addEventListener('click', () => {
        const daysLeft = 31 - save.day;
        const msg = advanceDays(save, daysLeft);
        AudioEngine.playClick();
        if (msg) showToast(msg, 3600);
        render();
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

// 4. 奇遇弹窗
export function openAdventureModal(
  save: SaveData,
  event: AdventureEvent,
  onStartCombat: (realm: number, title: string) => void,
  onDone: () => void
): void {
  const { backdrop, body } = createModal(`奇遇 · ${event.title}`, onDone);

  const renderChoices = () => {
    const choicesHtml = event.choices
      .map((c, idx) => {
        const lackGold = c.requirement?.minGold && save.gold < c.requirement.minGold;
        return `<button class="ink-btn" style="text-align:left;padding:10px 12px;" data-choice="${idx}" ${
          lackGold ? 'disabled' : ''
        }>${idx + 1}. ${c.text}</button>`;
      })
      .join('');
    body.innerHTML = `
      <p style="font-size:14px;line-height:1.7;margin:0 0 14px;">${event.desc}</p>
      <div style="display:flex;flex-direction:column;gap:8px;">${choicesHtml}</div>
    `;

    body.querySelectorAll('[data-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-choice'));
        const ch = event.choices[idx];
        AudioEngine.playClick();

        if (ch.outcome === 'combat') {
          backdrop.remove();
          onStartCombat(save.realmIndex, `奇遇之战 · ${event.title}`);
          return;
        }

        const realmScale = Math.pow(1.65, save.realmIndex);
        let extra = '';
        if (ch.goldDelta) {
          if (ch.goldDelta > 0) {
            const g = gainGold(save, Math.round(ch.goldDelta * realmScale));
            extra += ` 灵石 +${g}`;
          } else {
            save.gold = Math.max(0, save.gold + ch.goldDelta);
          }
        }
        if (ch.expDelta) {
          const e = gainExp(save, Math.round(ch.expDelta * realmScale));
          extra += ` 修为 +${e}`;
        }
        if (ch.outcome === 'reward_skill') {
          const sk = rollRandomSkill(save.realmIndex, computePlayerStats(save).luck + 20);
          save.skillBag.unshift(sk);
          extra += ` 获得功法【${sk.name}】！`;
        } else if (ch.outcome === 'reward_material') {
          if (Math.random() < 0.22 && !save.equippedArtifact) {
            const art = { ...ARTIFACT_TEMPLATES[0] };
            save.equippedArtifact = art;
            extra += ` 竟偶得本命法宝【${art.name}】！`;
          } else {
            const matId = Math.random() < 0.45 ? 'mat_heaven_dew' : 'herb_xingchen';
            addMaterial(save, matId, 1);
            extra += ` 获得【${MATERIALS[matId].name}】！`;
          }
        } else if (ch.outcome === 'heal' && ch.hpDeltaPct) {
          save.hpRatio = Math.min(1, save.hpRatio + ch.hpDeltaPct);
          save.mpRatio = Math.min(1, save.mpRatio + ch.hpDeltaPct);
        } else if (ch.outcome === 'risk') {
          const luck = computePlayerStats(save).luck;
          if (Math.random() * 100 < 40 + luck * 0.6) {
            const g = gainGold(save, Math.round(160 * realmScale));
            const e = gainExp(save, Math.round(160 * realmScale));
            extra = ` 身法如风，成功采得灵芝！灵石 +${g}，修为 +${e}`;
          } else {
            save.hpRatio = Math.max(0.15, save.hpRatio - 0.22);
            extra = ` 不慎惊动崖底妖兽，狼狈逃脱，体力受损。`;
          }
        }

        addLog(save, `${event.title}：${ch.resultText}${extra}`);
        SaveManager.save(save);
        body.innerHTML = `
          <p style="font-size:14px;line-height:1.7;">${ch.resultText}</p>
          ${extra ? `<p style="font-size:13px;color:var(--vermilion);font-weight:700;">${extra}</p>` : ''}
          <button class="ink-btn primary" data-ok>收下机缘</button>
        `;
        body.querySelector('[data-ok]')?.addEventListener('click', () => {
          backdrop.remove();
          onDone();
        });
      });
    });
  };

  renderChoices();
}

// 5. 全十境突破 & 逆天改命弹窗
export function openBreakthroughModal(
  save: SaveData,
  onDone: () => void,
  onStartTribulation?: (nextRealmName: string, qualityLabel: string, bonusPct: number) => void
): void {
  const { backdrop, body } = createModal('闭关突破', onDone);
  const realm = REALMS[save.realmIndex];
  const maxExp = getCurrentMaxExp(save);
  const isReady = save.exp >= maxExp;
  const isMajor = save.subStage === 2;

  if (!isReady) {
    body.innerHTML = `
      <p style="font-size:14px;">当前修为 <b>${save.exp} / ${maxExp}</b>，尚未达到【${getRealmDisplayName(save)}】圆满，请前往灵脉打坐、炼丹服药或斩妖历练。</p>
    `;
    return;
  }

  if (!isMajor) {
    const nextName = realm.subNames[save.subStage + 1];
    body.innerHTML = `
      <p style="font-size:14px;line-height:1.6;">修为已圆满！可直接冲击小境界 <b>【${nextName}】</b>，全属性将显著提升并恢复状态。</p>
      <button class="ink-btn primary" data-go>立即冲关突破</button>
    `;
    body.querySelector('[data-go]')?.addEventListener('click', () => {
      save.subStage += 1;
      save.exp = 0;
      save.hpRatio = 1;
      save.mpRatio = 1;
      AudioEngine.playBreakthrough();
      addLog(save, `闭关冲关成功，晋升至【${getRealmDisplayName(save)}】！`);
      SaveManager.save(save);
      showToast(`恭喜突破至【${getRealmDisplayName(save)}】！`, 3000);
      backdrop.remove();
      onDone();
    });
    return;
  }

  const nextRealm = REALMS[save.realmIndex + 1];
  if (!nextRealm) {
    body.innerHTML = `
      <p style="font-size:15px;line-height:1.7;color:var(--vermilion);font-weight:700;">
        ✦ 恭喜道友证道【登仙大圆满】！✦
      </p>
      <p style="font-size:13px;">你已踏碎八荒虚空，俯瞰永宁、云陌、慕仙三州，成为一代无上仙帝！</p>
    `;
    return;
  }

  const req = realm.breakthroughCost!;
  const mat = MATERIALS[req.materialId];
  const owned = getMaterialCount(save, req.materialId);
  const dewOwned = getMaterialCount(save, 'mat_heaven_dew');
  const canNormal = owned >= req.count;
  const canHeaven = canNormal && dewOwned >= 1;

  const showDestinyPicker = (qualityLabel: string, bonusPct: number) => {
    save.realmIndex += 1;
    save.subStage = 0;
    save.exp = 0;
    save.breakthroughBonusPct += bonusPct;
    save.hpRatio = 1;
    save.mpRatio = 1;
    AudioEngine.playBreakthrough();

    const choices = rollDestinies(save.destinies);
    if (choices.length === 0) {
      addLog(save, `突破至【${qualityLabel}${nextRealm.name}境】！`);
      SaveManager.save(save);
      showToast(`恭喜突破至【${qualityLabel}${nextRealm.name}境】！`, 3400);
      backdrop.remove();
      onDone();
      return;
    }

    body.innerHTML = `
      <div style="text-align:center;margin-bottom:8px;">
        <h3 style="margin:0;color:var(--vermilion);">天劫已过 · 成就【${qualityLabel}${nextRealm.name}】！</h3>
        <p style="margin:4px 0 0;font-size:12px;color:var(--ink-soft);">天地法则震荡，请选择一条「逆天改命」词条伴你仙途：</p>
      </div>
      <div class="destiny-grid">
        ${choices
          .map(
            (d) => `
          <div class="destiny-card" data-pick-destiny="${d.id}">
            <div>
              <h3>${d.name}</h3>
              <span class="tag-pill" style="margin:4px 0 6px;">${d.tag}</span>
              <p>${d.desc}</p>
            </div>
            <button class="ink-btn primary">择此天命</button>
          </div>
        `
          )
          .join('')}
      </div>
    `;
    body.querySelectorAll('[data-pick-destiny]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-pick-destiny')!;
        const picked = DESTINY_TRAITS.find((x) => x.id === id);
        if (picked) {
          save.destinies.push(picked.id);
          addLog(save, `突破至【${qualityLabel}${nextRealm.name}】，习得逆天改命【${picked.name}】！`);
          showToast(`习得逆天改命【${picked.name}】！`, 3400);
        }
        AudioEngine.playClick();
        SaveManager.save(save);
        backdrop.remove();
        onDone();
      });
    });
  };

  body.innerHTML = `
    <p style="font-size:14px;line-height:1.6;">
      即将由 <b>${getRealmDisplayName(save)}</b> 突破至大境界 <b>【${nextRealm.name}境】</b>！
    </p>
    <div class="item-card" style="margin-bottom:10px;">
      <div class="i-head">
        <span>必需突破材料：${mat.name}</span>
        <span style="color:${canNormal ? 'var(--jade)' : 'var(--vermilion)'};">拥有 ${owned} / ${req.count}</span>
      </div>
      <div class="i-desc">${mat.desc}</div>
    </div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;">
      <button class="ink-btn primary" data-bt-normal ${canNormal ? '' : 'disabled'}>
        地道突破（消耗 ${mat.name} ×${req.count}，全属性 +4%）
      </button>
      <button class="ink-btn jade" data-bt-heaven ${canHeaven ? '' : 'disabled'}>
        天道完美突破（额外消耗 天道玄露 ×1，拥有 ${dewOwned}，全属性 +16%）
      </button>
    </div>
  `;

  body.querySelector('[data-bt-normal]')?.addEventListener('click', () => {
    if (!canNormal) return;
    addMaterial(save, req.materialId, -req.count);
    if (onStartTribulation) {
      SaveManager.save(save);
      backdrop.remove();
      onStartTribulation(nextRealm.name, '地道', 0.04);
      return;
    }
    showDestinyPicker('地道', 0.04);
  });
  body.querySelector('[data-bt-heaven]')?.addEventListener('click', () => {
    if (!canHeaven) return;
    addMaterial(save, req.materialId, -req.count);
    addMaterial(save, 'mat_heaven_dew', -1);
    if (onStartTribulation) {
      SaveManager.save(save);
      backdrop.remove();
      onStartTribulation(nextRealm.name, '天道', 0.16);
      return;
    }
    showDestinyPicker('天道', 0.16);
  });
}

// 渡劫胜利后独立弹出：突破大境界 + 三选一逆天改命
export function openDestinyPickerModal(
  save: SaveData,
  qualityLabel: string,
  bonusPct: number,
  onDone: () => void
): void {
  const nextRealm = REALMS[save.realmIndex + 1];
  if (!nextRealm) {
    onDone();
    return;
  }
  save.realmIndex += 1;
  save.subStage = 0;
  save.exp = 0;
  save.breakthroughBonusPct += bonusPct;
  save.hpRatio = 1;
  save.mpRatio = 1;
  AudioEngine.playBreakthrough();

  const choices = rollDestinies(save.destinies);
  if (choices.length === 0) {
    addLog(save, `渡劫成功，晋升【${qualityLabel}${nextRealm.name}境】！`);
    SaveManager.save(save);
    showToast(`恭喜渡劫突破至【${qualityLabel}${nextRealm.name}境】！`, 3400);
    onDone();
    return;
  }

  const { backdrop, body } = createModal(`渡劫破境 · 成就【${qualityLabel}${nextRealm.name}】`, onDone);
  body.innerHTML = `
    <div style="text-align:center;margin-bottom:8px;">
      <h3 style="margin:0;color:var(--vermilion);">九重天劫已散 · 逆天改命三选一！</h3>
      <p style="margin:4px 0 0;font-size:12px;color:var(--ink-soft);">天地法则震荡，请择一条逆天改命词条伴你仙途：</p>
    </div>
    <div class="destiny-grid">
      ${choices
        .map(
          (d) => `
        <div class="destiny-card" data-pick-destiny="${d.id}">
          <div>
            <h3>${d.name}</h3>
            <span class="tag-pill" style="margin:4px 0 6px;">${d.tag}</span>
            <p>${d.desc}</p>
          </div>
          <button class="ink-btn primary">择此天命</button>
        </div>
      `
        )
        .join('')}
    </div>
  `;
  body.querySelectorAll('[data-pick-destiny]').forEach((el) => {
    el.addEventListener('click', () => {
      const id = el.getAttribute('data-pick-destiny')!;
      const picked = DESTINY_TRAITS.find((x) => x.id === id);
      if (picked) {
        save.destinies.push(picked.id);
        addLog(save, `渡劫突破至【${qualityLabel}${nextRealm.name}】，习得逆天改命【${picked.name}】！`);
        showToast(`习得逆天改命【${picked.name}】！`, 3400);
      }
      AudioEngine.playClick();
      SaveManager.save(save);
      backdrop.remove();
      onDone();
    });
  });
}

// 6. 纪事与存档设置弹窗（新增国风 BGM 独立开关）
export function openSettingsModal(save: SaveData, onReturnTitle: () => void, onImported: (next: SaveData) => void): void {
  const { backdrop, body } = createModal('仙途纪事 · 音画与存档', () => {});
  const render = () => {
    const logsHtml = save.logs.map((l) => `<div style="font-size:12px;padding:3px 0;border-bottom:1px dashed var(--ink-faint);">${l}</div>`).join('');
    body.innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <button class="ink-btn" data-bgm>${AudioEngine.bgmMuted ? '开启古风BGM' : '关闭古风BGM'}</button>
        <button class="ink-btn" data-mute>${AudioEngine.muted ? '开启战斗音效' : '静音战斗音效'}</button>
        <button class="ink-btn jade" data-export>复制存档码</button>
        <button class="ink-btn" data-import>导入存档码</button>
        <button class="ink-btn primary" data-title>返回主界面</button>
      </div>
      <div class="pwa-status-card">
        <div style="font-size:12px;line-height:1.5;">
          <strong>PWA 离线应用</strong> ·
          <span>${PwaManager.isStandalone ? '独立桌面 App 模式' : '浏览器模式'}</span> ·
          <span style="color:${PwaManager.isOnline ? 'var(--jade)' : 'var(--vermilion)'};">${PwaManager.isOnline ? '在线' : '离线运行中'}</span>
          ${PwaManager.offlineReady ? ' · <span style="color:var(--jade);">离线缓存就绪</span>' : ''}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${
            !PwaManager.isStandalone
              ? `<button class="ink-btn jade" style="padding:4px 9px;font-size:12px;" data-pwa-install>${
                  PwaManager.canNativeInstall ? '一键安装 App' : '添加到主屏幕'
                }</button>`
              : ''
          }
          <button class="ink-btn" style="padding:4px 9px;font-size:12px;" data-pwa-update>${
            PwaManager.hasUpdate ? '✦ 立即更新版本' : '检查版本更新'
          }</button>
        </div>
      </div>
      <h4 style="margin:0 0 6px;">近期修行纪事</h4>
      <div style="max-height:200px;overflow-y:auto;background:rgba(255,255,255,0.5);padding:8px;border:1px solid var(--ink-faint);border-radius:4px;">
        ${logsHtml}
      </div>
    `;

    body.querySelector('[data-bgm]')?.addEventListener('click', () => {
      AudioEngine.toggleBgm();
      render();
    });
    body.querySelector('[data-mute]')?.addEventListener('click', () => {
      AudioEngine.toggleMute();
      render();
    });
    body.querySelector('[data-export]')?.addEventListener('click', () => {
      const code = SaveManager.exportCode(save);
      if (navigator.clipboard) {
        navigator.clipboard.writeText(code).then(
          () => showToast('存档码已复制到剪贴板！'),
          () => prompt('请手动复制以下存档码：', code)
        );
      } else {
        prompt('请手动复制以下存档码：', code);
      }
    });
    body.querySelector('[data-import]')?.addEventListener('click', () => {
      const code = prompt('请粘贴之前备份的存档码：');
      if (!code) return;
      const loaded = SaveManager.importCode(code, save.slotId);
      if (!loaded) {
        showToast('存档码格式无效！');
        return;
      }
      showToast('存档导入成功！');
      backdrop.remove();
      onImported(loaded);
    });
    body.querySelector('[data-pwa-install]')?.addEventListener('click', () => {
      AudioEngine.playClick();
      PwaManager.promptInstall();
    });
    body.querySelector('[data-pwa-update]')?.addEventListener('click', () => {
      AudioEngine.playClick();
      if (PwaManager.hasUpdate) {
        PwaManager.applyUpdate();
      } else {
        PwaManager.checkForUpdate();
      }
    });
    body.querySelector('[data-title]')?.addEventListener('click', () => {
      SaveManager.save(save);
      backdrop.remove();
      onReturnTitle();
    });
  };
  render();
}
