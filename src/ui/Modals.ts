import { AudioEngine } from '../core/AudioEngine';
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
import { MATERIALS, RARITY_LABEL, REALMS, SCHOOL_LABEL } from '../data/realms';
import { rollRandomSkill } from '../data/skills';
import { DESTINY_TRAITS, rollDestinies } from '../data/traits';
import { AdventureEvent, SaveData, SkillItem, SkillSlot } from '../types/game';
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

function renderSkillCardHtml(sk: SkillItem, actionLabel: string, btnAttr: string, extraText = ''): string {
  const affixes = sk.affixes.map((a) => `<div class="i-affix">· ${a.label}</div>`).join('');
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
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;">
        <span style="font-size:11px;color:var(--ink-soft);">${extraText}</span>
        <button class="ink-btn primary" ${btnAttr}>${actionLabel}</button>
      </div>
    </div>
  `;
}

// 1. 角色属性、功法与背包面板
export function openCharacterModal(save: SaveData, onRefresh: () => void, initialTab: 'stats' | 'skills' | 'bag' = 'stats'): void {
  const { body } = createModal(`道友 · ${save.name}`, onRefresh);
  let tab = initialTab;

  const render = () => {
    const stats = computePlayerStats(save);
    const maxExp = getCurrentMaxExp(save);
    const tabsHtml = `
      <div class="tabs">
        <button class="tab-btn ${tab === 'stats' ? 'active' : ''}" data-tab="stats">修为与气运</button>
        <button class="tab-btn ${tab === 'skills' ? 'active' : ''}" data-tab="skills">功法搭配 (${save.skillBag.length})</button>
        <button class="tab-btn ${tab === 'bag' ? 'active' : ''}" data-tab="bag">储物戒 (${save.materials.length})</button>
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
          <span><b>剑/火/雷资质</b>：${stats.aptitude.sword} / ${stats.aptitude.fire} / ${stats.aptitude.thunder}</span>
        </div>
        <h4 style="margin:6px 0;">先天气运</h4>
        <div class="trait-grid">${traitHtml}</div>
        <h4 style="margin:10px 0 6px;">逆天改命</h4>
        <div class="trait-grid">${destinyHtml}</div>
      `;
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
          return `
            <div class="item-card rarity-${sk.rarity}">
              <div>
                <div class="i-head">
                  <span class="rarity-${sk.rarity}">${sk.name}</span>
                  <span class="tag-pill">${SLOT_NAME[slot]}</span>
                </div>
                <div class="i-desc">${SCHOOL_LABEL[sk.school]} · ${RARITY_LABEL[sk.rarity]}</div>
                ${sk.affixes.map((a) => `<div class="i-affix">· ${a.label}</div>`).join('')}
              </div>
            </div>
          `;
        })
        .join('');

      const bagHtml =
        save.skillBag.length === 0
          ? `<div style="font-size:12px;color:var(--ink-soft);">功法秘籍背包为空，前往城镇琅琊阁或秘境获取吧。</div>`
          : save.skillBag
              .map((sk) =>
                renderSkillCardHtml(
                  sk,
                  sk.realmReq > save.realmIndex ? '境界不足' : '装备',
                  `data-equip="${sk.uid}" ${sk.realmReq > save.realmIndex ? 'disabled' : ''}`,
                  `售卖可得 ${Math.round(sk.price * 0.4)} 灵石`
                )
              )
              .join('');

      body.innerHTML = `
        ${tabsHtml}
        <h4 style="margin:0 0 8px;">当前已参悟装备</h4>
        <div class="list-grid" style="margin-bottom:14px;">${eqHtml}</div>
        <h4 style="margin:0 0 8px;">秘籍行囊（点击装备替换）</h4>
        <div class="list-grid">${bagHtml}</div>
      `;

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
    } else {
      const matHtml =
        save.materials.length === 0
          ? `<div style="font-size:12px;color:var(--ink-soft);">储物戒空空如也。</div>`
          : save.materials
              .map((entry) => {
                const m = MATERIALS[entry.id];
                if (!m) return '';
                const canUse = m.id === 'pill_exp_1' || m.id === 'pill_hp_1' || m.id === 'pill_mp_1';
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
                        : `<span style="font-size:11px;color:var(--ink-soft);">突破/珍稀材料</span>`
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

// 2. 城镇弹窗（坊市 / 琅琊阁 / 客栈）
export function openTownModal(save: SaveData, townName: string, onRefresh: () => void): void {
  const { body } = createModal(`城镇 · ${townName}`, onRefresh);
  let tab: 'market' | 'library' | 'inn' = 'library';

  const render = () => {
    const header = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <div class="tabs" style="margin:0;border:none;padding:0;">
          <button class="tab-btn ${tab === 'library' ? 'active' : ''}" data-tab="library">琅琊阁（功法）</button>
          <button class="tab-btn ${tab === 'market' ? 'active' : ''}" data-tab="market">坊市（丹药材料）</button>
          <button class="tab-btn ${tab === 'inn' ? 'active' : ''}" data-tab="inn">客栈休整</button>
        </div>
        <div class="tag-pill" style="font-size:13px;">灵石：<b>${save.gold}</b></div>
      </div>
    `;

    if (tab === 'library') {
      const list = save.shop.skills
        .map((sk) =>
          renderSkillCardHtml(
            sk,
            `${sk.price} 灵石购买`,
            `data-buy-skill="${sk.uid}" ${save.gold < sk.price ? 'disabled' : ''}`,
            sk.realmReq > save.realmIndex ? '高阶秘籍（突破后可装）' : '立即可装备'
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
          addMaterial(save, id, 1);
          AudioEngine.playClick();
          SaveManager.save(save);
          showToast(`购得 ${MATERIALS[id].name}`);
          render();
        });
      });
    } else {
      body.innerHTML = `
        ${header}
        <div class="item-card" style="padding:16px;">
          <h3 style="margin:0 0 6px;">悦来客栈 · 灵气厢房</h3>
          <p class="i-desc" style="font-size:13px;">花费 30 灵石休整 3 日，彻底恢复全部体力与灵力，抚平暗伤。</p>
          <div style="display:flex;gap:10px;margin-top:10px;">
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

// 3. 奇遇弹窗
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

        let extra = '';
        if (ch.goldDelta) {
          if (ch.goldDelta > 0) {
            const g = gainGold(save, ch.goldDelta);
            extra += ` 灵石 +${g}`;
          } else {
            save.gold = Math.max(0, save.gold + ch.goldDelta);
          }
        }
        if (ch.expDelta) {
          const e = gainExp(save, ch.expDelta);
          extra += ` 修为 +${e}`;
        }
        if (ch.outcome === 'reward_skill') {
          const sk = rollRandomSkill(save.realmIndex, computePlayerStats(save).luck + 20);
          save.skillBag.unshift(sk);
          extra += ` 获得功法【${sk.name}】！`;
        } else if (ch.outcome === 'reward_material') {
          const matId = Math.random() < 0.45 ? 'mat_heaven_dew' : 'pill_exp_1';
          addMaterial(save, matId, 1);
          extra += ` 获得【${MATERIALS[matId].name}】！`;
        } else if (ch.outcome === 'heal' && ch.hpDeltaPct) {
          save.hpRatio = Math.min(1, save.hpRatio + ch.hpDeltaPct);
          save.mpRatio = Math.min(1, save.mpRatio + ch.hpDeltaPct);
        } else if (ch.outcome === 'risk') {
          const luck = computePlayerStats(save).luck;
          if (Math.random() * 100 < 40 + luck * 0.6) {
            const g = gainGold(save, 160);
            const e = gainExp(save, 160);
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

// 4. 境界突破 & 逆天改命弹窗
export function openBreakthroughModal(save: SaveData, onDone: () => void): void {
  const { backdrop, body } = createModal('闭关突破', onDone);
  const realm = REALMS[save.realmIndex];
  const maxExp = getCurrentMaxExp(save);
  const isReady = save.exp >= maxExp;
  const isMajor = save.subStage === 2;

  if (!isReady) {
    body.innerHTML = `
      <p style="font-size:14px;">当前修为 <b>${save.exp} / ${maxExp}</b>，尚未达到【${getRealmDisplayName(save)}】圆满，请前往灵脉打坐或斩妖历练。</p>
    `;
    return;
  }

  // 小境界直接突破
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

  // 大境界突破
  const nextRealm = REALMS[save.realmIndex + 1];
  if (!nextRealm || !nextRealm.implemented) {
    body.innerHTML = `
      <p style="font-size:14px;line-height:1.7;">道友已臻 <b>【金丹后期大圆满】</b>！阶段 1（永宁州篇）的最高境界已达成，后续阶段 2 将开放具灵、元婴直至登仙境。</p>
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
    showDestinyPicker('地道', 0.04);
  });
  body.querySelector('[data-bt-heaven]')?.addEventListener('click', () => {
    if (!canHeaven) return;
    addMaterial(save, req.materialId, -req.count);
    addMaterial(save, 'mat_heaven_dew', -1);
    showDestinyPicker('天道', 0.16);
  });
}

// 5. 纪事与存档设置弹窗
export function openSettingsModal(save: SaveData, onReturnTitle: () => void, onImported: (next: SaveData) => void): void {
  const { backdrop, body } = createModal('仙途纪事 · 存档备份', () => {});
  const render = () => {
    const logsHtml = save.logs.map((l) => `<div style="font-size:12px;padding:3px 0;border-bottom:1px dashed var(--ink-faint);">${l}</div>`).join('');
    body.innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
        <button class="ink-btn" data-mute>${AudioEngine.muted ? '开启音效' : '静音音效'}</button>
        <button class="ink-btn jade" data-export>复制存档码</button>
        <button class="ink-btn" data-import>导入存档码</button>
        <button class="ink-btn primary" data-title>返回主界面</button>
      </div>
      <h4 style="margin:0 0 6px;">近期修行纪事</h4>
      <div style="max-height:200px;overflow-y:auto;background:rgba(255,255,255,0.5);padding:8px;border:1px solid var(--ink-faint);border-radius:4px;">
        ${logsHtml}
      </div>
    `;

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
    body.querySelector('[data-title]')?.addEventListener('click', () => {
      SaveManager.save(save);
      backdrop.remove();
      onReturnTitle();
    });
  };
  render();
}
