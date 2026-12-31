import { AudioEngine } from '../core/AudioEngine';
import {
  addGearSocket,
  combineAllGems,
  combineGems,
  computePlayerStats,
  equipGearItem,
  rerollGearItem,
  salvageGearByQualities,
  salvageGearItem,
  socketGem,
  unequipGearSlot,
  unsocketGem,
} from '../core/GameState';
import { SaveManager } from '../core/SaveManager';
import {
  EQUIP_QUALITY_META,
  EQUIP_SET_IDS,
  EQUIP_SETS,
  EQUIP_SLOT_META,
  EQUIP_SLOTS,
  GEM_COLORS,
  GEM_DEFS,
  GEM_TIER_NAMES,
  getGemEffectText,
} from '../data/equipment';
import { EquipItem, EquipQuality, EquipSlot, GemColor, SaveData } from '../types/game';
import { showToast } from './Toast';

function createEquipBackdrop(title: string, onClose: () => void) {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal-panel" style="max-width:780px;">
      <div class="modal-head">
        <h3>${title}</h3>
        <button class="ink-btn ghost" data-close>关闭</button>
      </div>
      <div class="modal-body"></div>
    </div>
  `;
  const close = () => {
    backdrop.remove();
    onClose();
  };
  backdrop.querySelector('[data-close]')?.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  document.body.appendChild(backdrop);
  return { backdrop, body: backdrop.querySelector('.modal-body') as HTMLDivElement, close };
}

const QUALITY_ORDER: Record<EquipQuality, number> = {
  primal: 6,
  set: 5,
  orange: 4,
  yellow: 3,
  blue: 2,
  white: 1,
};

function renderItemDetails(item: EquipItem): string {
  const q = EQUIP_QUALITY_META[item.quality];
  const slotMeta = EQUIP_SLOT_META[item.slot];
  const baseParts: string[] = [];
  if (item.baseAtk) baseParts.push(`攻击 +${item.baseAtk}`);
  if (item.baseHp) baseParts.push(`生命 +${item.baseHp}`);
  if (item.baseDef) baseParts.push(`防御 +${item.baseDef}`);

  const affixesHtml = item.affixes
    .map((a) => `<span class="tag-pill" style="font-size:10.5px;">${a.label}</span>`)
    .join(' ');

  const socketsHtml = Array.from({ length: item.maxSockets }, (_, idx) => {
    const gem = item.gems[idx];
    if (gem) {
      const def = GEM_DEFS[gem.color];
      return `<span class="gem-socket filled" style="border-color:${def.hex};color:${def.hex};" data-unsocket="${item.slot}:${idx}" title="点击无损拆卸">◆ ${GEM_TIER_NAMES[gem.tier]}${def.name.slice(0, 2)}</span>`;
    }
    return `<span class="gem-socket empty">◇ 空槽</span>`;
  }).join(' ');

  return `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
      <strong style="color:${q.color};font-size:13.5px;">${slotMeta.icon} ${item.name}</strong>
      <span class="tag-pill" style="border-color:${q.color};color:${q.color};font-size:10.5px;">${q.name} · ${slotMeta.name}</span>
    </div>
    <div style="font-size:11.5px;color:var(--ink-soft);margin:3px 0;">基础：${baseParts.join(' · ') || '—'}</div>
    <div style="display:flex;gap:4px;flex-wrap:wrap;margin:4px 0;">${affixesHtml}</div>
    ${
      item.legendaryDesc
        ? `<div style="font-size:11.5px;color:#d95f18;font-weight:700;margin:3px 0;">★ ${item.legendaryDesc}</div>`
        : ''
    }
    ${
      item.setId
        ? `<div style="font-size:11.5px;color:#1b8a4b;font-weight:700;margin:3px 0;">✦ 所属套装：【${EQUIP_SETS[item.setId].name}】</div>`
        : ''
    }
    ${
      item.maxSockets > 0
        ? `<div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin-top:5px;">
            <span style="font-size:11px;color:var(--ink-soft);">凹槽(${item.gems.length}/${item.maxSockets})：</span>
            ${socketsHtml}
          </div>`
        : `<div style="font-size:11px;color:var(--ink-soft);margin-top:4px;">凹槽：无（可消耗玄铁打孔）</div>`
    }
  `;
}

export function openEquipmentModal(save: SaveData, onDone: () => void): void {
  const { body } = createEquipBackdrop('⚔ 仙装宝阁 · 暗黑套装与宝石镶嵌', () => {
    SaveManager.save(save);
    onDone();
  });

  let tab: 'equipped' | 'bag' | 'gems' | 'sets' = 'equipped';
  let socketingSlot: EquipSlot | null = null;

  const render = () => {
    const stats = computePlayerStats(save);
    const iron = save.forgeIron || 0;
    const bagCount = save.gearBag?.length || 0;
    const gemTotal = (save.gemBag || []).reduce((acc, g) => acc + g.count, 0);

    const headerStats = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding:7px 10px;background:rgba(31,29,26,0.06);border-radius:6px;margin-bottom:10px;font-size:12px;">
        <div>
          <strong>淬炼玄铁：</strong><span style="color:var(--vermilion);font-weight:700;">${iron}</span> ·
          <strong>掉宝率(MF)：</strong><span style="color:#c9922b;font-weight:700;">+${stats.mfPct}%</span> ·
          <strong>暴伤：</strong>${stats.critDmgPct}% ·
          <strong>吸血：</strong>${stats.lifestealPct}%
        </div>
        <div class="tab-bar" style="margin:0;">
          <button class="ink-btn ${tab === 'equipped' ? 'primary' : ''}" data-tab="equipped">全身仙装</button>
          <button class="ink-btn ${tab === 'bag' ? 'primary' : ''}" data-tab="bag">行囊 (${bagCount})</button>
          <button class="ink-btn ${tab === 'gems' ? 'primary' : ''}" data-tab="gems">宝石工坊 (${gemTotal})</button>
          <button class="ink-btn ${tab === 'sets' ? 'primary' : ''}" data-tab="sets">六大套装</button>
        </div>
      </div>
    `;

    let content = '';

    if (tab === 'equipped') {
      const slotsHtml = EQUIP_SLOTS.map((slot) => {
        const meta = EQUIP_SLOT_META[slot];
        const item = save.equippedGear?.[slot];
        if (!item) {
          return `
            <div class="item-card" style="padding:10px;border-style:dashed;opacity:0.75;">
              <div style="font-size:13px;font-weight:700;">${meta.icon} ${meta.name}</div>
              <div style="font-size:11.5px;color:var(--ink-soft);margin-top:4px;">空位 · 刷怪击杀精英/Boss 可爆全套神装！</div>
            </div>
          `;
        }
        const q = EQUIP_QUALITY_META[item.quality];
        const canSocket = item.gems.length < item.maxSockets && (save.gemBag?.length || 0) > 0;
        let pickerHtml = '';
        if (socketingSlot === slot) {
          const sortedGems = [...(save.gemBag || [])].sort((a, b) => b.tier - a.tier);
          pickerHtml = `
            <div style="margin-top:8px;padding:7px;background:rgba(45,106,91,0.08);border:1px solid var(--jade);border-radius:5px;">
              <div style="font-size:11.5px;font-weight:700;margin-bottom:5px;">选择要镶嵌到【${item.name}】的宝石：</div>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                ${
                  sortedGems.length === 0
                    ? `<span style="font-size:11px;color:var(--ink-soft);">暂无可用宝石</span>`
                    : sortedGems
                        .map((g) => {
                          const def = GEM_DEFS[g.color];
                          const eff = getGemEffectText(g.color, g.tier, slot);
                          return `<button class="ink-btn" style="padding:4px 8px;font-size:11px;border-color:${def.hex};color:${def.hex};" data-do-socket="${slot}:${g.color}:${g.tier}">◆ ${GEM_TIER_NAMES[g.tier]}${def.name.slice(0, 2)} ×${g.count}（${eff}）</button>`;
                        })
                        .join('')
                }
              </div>
            </div>
          `;
        }
        return `
          <div class="item-card" style="padding:10px;border-left:4px solid ${q.color};">
            ${renderItemDetails(item)}
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px;">
              ${
                canSocket
                  ? `<button class="ink-btn jade" style="padding:3px 8px;font-size:11.5px;" data-open-socket="${slot}">镶嵌宝石</button>`
                  : ''
              }
              ${
                item.maxSockets < 3
                  ? `<button class="ink-btn" style="padding:3px 8px;font-size:11.5px;" data-add-socket="${slot}">打孔 (40玄铁)</button>`
                  : ''
              }
              <button class="ink-btn" style="padding:3px 8px;font-size:11.5px;" data-reroll="${slot}">洗炼词条 (25玄铁)</button>
              <button class="ink-btn ghost" style="padding:3px 8px;font-size:11.5px;" data-unequip="${slot}">卸下</button>
            </div>
            ${pickerHtml}
          </div>
        `;
      }).join('');

      const activeSetEntries = EQUIP_SET_IDS.filter((id) => (stats.activeSets[id] || 0) > 0);
      const setSummaryHtml =
        activeSetEntries.length === 0
          ? `<div style="font-size:12px;color:var(--ink-soft);">尚未穿戴绿装套装件。刷取高难度精英怪与 Boss 可快速凑齐 2/4/6 件质变特效！</div>`
          : activeSetEntries
              .map((id) => {
                const def = EQUIP_SETS[id];
                const cnt = stats.activeSets[id] || 0;
                return `
                  <div class="item-card" style="padding:8px 10px;border-left:4px solid ${def.color};">
                    <div style="font-weight:700;color:${def.color};font-size:13px;">✦ ${def.name} (${cnt}/6)</div>
                    <div style="font-size:11.5px;color:${cnt >= 2 ? '#1b8a4b' : 'var(--ink-soft)'};">${cnt >= 2 ? '✓' : '○'} 2件：${def.bonus2}</div>
                    <div style="font-size:11.5px;color:${cnt >= 4 ? '#1b8a4b' : 'var(--ink-soft)'};">${cnt >= 4 ? '✓' : '○'} 4件：${def.bonus4}</div>
                    <div style="font-size:11.5px;color:${cnt >= 6 ? '#1b8a4b' : 'var(--ink-soft)'};">${cnt >= 6 ? '✓' : '○'} 6件：${def.bonus6}</div>
                  </div>
                `;
              })
              .join('');

      content = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:8px;margin-bottom:10px;">
          ${slotsHtml}
        </div>
        <h4 style="margin:6px 0;">当前激活套装效果</h4>
        <div style="display:flex;flex-direction:column;gap:6px;">${setSummaryHtml}</div>
      `;
    } else if (tab === 'bag') {
      const sorted = [...(save.gearBag || [])].sort(
        (a, b) => QUALITY_ORDER[b.quality] - QUALITY_ORDER[a.quality] || b.realmLevel - a.realmLevel
      );
      const listHtml =
        sorted.length === 0
          ? `<div class="item-card" style="padding:14px;text-align:center;color:var(--ink-soft);">行囊空空如也，快去挑战苦难秘境或镇妖仙塔爆满地光柱吧！</div>`
          : sorted
              .map((item) => {
                const q = EQUIP_QUALITY_META[item.quality];
                return `
                  <div class="item-card" style="padding:9px 10px;border-left:4px solid ${q.color};">
                    ${renderItemDetails(item)}
                    <div style="display:flex;gap:6px;margin-top:7px;">
                      <button class="ink-btn primary" style="padding:3px 10px;font-size:11.5px;" data-equip="${item.id}">穿戴</button>
                      <button class="ink-btn ghost" style="padding:3px 10px;font-size:11.5px;" data-salvage="${item.id}">分解 (+${q.salvageIron}玄铁)</button>
                    </div>
                  </div>
                `;
              })
              .join('');

      content = `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <button class="ink-btn" data-salvage-bulk="wb">一键分解白/蓝装</button>
          <button class="ink-btn" data-salvage-bulk="wby">一键分解白/蓝/黄装</button>
          <span style="font-size:11px;color:var(--ink-soft);align-self:center;">（分解自动无损返还镶嵌宝石）</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:8px;max-height:360px;overflow-y:auto;">
          ${listHtml}
        </div>
      `;
    } else if (tab === 'gems') {
      const sortedGems = [...(save.gemBag || [])].sort(
        (a, b) => GEM_COLORS.indexOf(a.color) - GEM_COLORS.indexOf(b.color) || b.tier - a.tier
      );
      const gemCards =
        sortedGems.length === 0
          ? `<div class="item-card" style="padding:12px;color:var(--ink-soft);">暂无宝石库存，击杀精英怪与 Boss 可直接掉落各阶宝石！</div>`
          : sortedGems
              .map((g) => {
                const def = GEM_DEFS[g.color];
                const canCombine = g.tier < 6 && g.count >= 3;
                return `
                  <div class="item-card" style="padding:9px 10px;border-left:4px solid ${def.hex};">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                      <strong style="color:${def.hex};">◆ ${GEM_TIER_NAMES[g.tier]} · ${def.name}</strong>
                      <span class="tag-pill">库存 ×${g.count}</span>
                    </div>
                    <div style="font-size:11px;color:var(--ink-soft);margin-top:4px;line-height:1.5;">
                      武器：${def.weaponLabel(g.tier)}<br/>
                      防具：${def.armorLabel(g.tier)}<br/>
                      饰品：${def.jewelryLabel(g.tier)}
                    </div>
                    ${
                      canCombine
                        ? `<button class="ink-btn jade" style="margin-top:6px;padding:3px 9px;font-size:11.5px;" data-combine="${g.color}:${g.tier}">3合1 升阶 → ${GEM_TIER_NAMES[g.tier + 1]}</button>`
                        : g.tier >= 6
                        ? `<div style="font-size:11px;color:#c9922b;margin-top:4px;font-weight:700;">★ 已达满阶洪荒神石</div>`
                        : `<div style="font-size:11px;color:var(--ink-soft);margin-top:4px;">凑齐 3 颗可升阶至 ${GEM_TIER_NAMES[g.tier + 1]}</div>`
                    }
                  </div>
                `;
              })
              .join('');

      content = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
          <span style="font-size:12px;color:var(--ink-soft);">同色同阶 3 颗合成 1 颗高阶宝石（凡石→灵晶→宝玉→仙髓→圣钻→洪荒神石），镶嵌随时免费拆装！</span>
          <button class="ink-btn primary" data-combine-all>✦ 一键全部 3合1 升阶</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px;max-height:360px;overflow-y:auto;">
          ${gemCards}
        </div>
      `;
    } else {
      const setsHtml = EQUIP_SET_IDS.map((id) => {
        const def = EQUIP_SETS[id];
        const worn = stats.activeSets[id] || 0;
        return `
          <div class="item-card" style="padding:10px;border-left:4px solid ${def.color};">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="color:${def.color};font-size:14px;">✦ ${def.name}</strong>
              <span class="tag-pill">适配：${def.schoolHint} · 已穿 ${worn}/6</span>
            </div>
            <div style="font-size:12px;margin-top:5px;line-height:1.6;">
              <div><strong>2件套：</strong>${def.bonus2}</div>
              <div><strong>4件套：</strong>${def.bonus4}</div>
              <div><strong>6件套：</strong>${def.bonus6}</div>
            </div>
          </div>
        `;
      }).join('');
      content = `<div style="display:flex;flex-direction:column;gap:8px;max-height:390px;overflow-y:auto;">${setsHtml}</div>`;
    }

    body.innerHTML = headerStats + content;

    body.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioEngine.playClick();
        tab = btn.getAttribute('data-tab') as typeof tab;
        socketingSlot = null;
        render();
      });
    });

    body.querySelectorAll('[data-open-socket]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioEngine.playClick();
        const sl = btn.getAttribute('data-open-socket') as EquipSlot;
        socketingSlot = socketingSlot === sl ? null : sl;
        render();
      });
    });

    body.querySelectorAll('[data-do-socket]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [sl, color, tierStr] = btn.getAttribute('data-do-socket')!.split(':');
        const item = save.equippedGear?.[sl as EquipSlot];
        if (item && socketGem(save, item, color as GemColor, Number(tierStr))) {
          AudioEngine.playLootDrop('orange');
          showToast(`成功镶嵌【${GEM_TIER_NAMES[Number(tierStr)]}·${GEM_DEFS[color as GemColor].name}】！`);
          socketingSlot = null;
          render();
        }
      });
    });

    body.querySelectorAll('[data-unsocket]').forEach((el) => {
      el.addEventListener('click', () => {
        const [sl, idxStr] = el.getAttribute('data-unsocket')!.split(':');
        const item = save.equippedGear?.[sl as EquipSlot];
        if (item && unsocketGem(save, item, Number(idxStr))) {
          AudioEngine.playClick();
          showToast('已无损拆下宝石，退回宝石工坊！');
          render();
        }
      });
    });

    body.querySelectorAll('[data-add-socket]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sl = btn.getAttribute('data-add-socket') as EquipSlot;
        const item = save.equippedGear?.[sl];
        if (!item) return;
        if (addGearSocket(save, item)) {
          AudioEngine.playLootDrop('set');
          showToast(`【${item.name}】成功打孔（当前 ${item.maxSockets} 槽）！`);
          render();
        } else {
          showToast('淬炼玄铁不足（需要 40 玄铁）！');
        }
      });
    });

    body.querySelectorAll('[data-reroll]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sl = btn.getAttribute('data-reroll') as EquipSlot;
        const item = save.equippedGear?.[sl];
        if (!item) return;
        if (rerollGearItem(save, item)) {
          AudioEngine.playClick();
          showToast(`已重铸【${item.name}】的全部随机词条！`);
          render();
        } else {
          showToast('淬炼玄铁不足（需要 25 玄铁）！');
        }
      });
    });

    body.querySelectorAll('[data-unequip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sl = btn.getAttribute('data-unequip') as EquipSlot;
        if (unequipGearSlot(save, sl)) {
          AudioEngine.playClick();
          render();
        }
      });
    });

    body.querySelectorAll('[data-equip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-equip')!;
        if (equipGearItem(save, id)) {
          AudioEngine.playClick();
          showToast('已穿戴仙装！');
          render();
        }
      });
    });

    body.querySelectorAll('[data-salvage]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-salvage')!;
        const gain = salvageGearItem(save, id);
        if (gain > 0) {
          AudioEngine.playClick();
          showToast(`分解成功，获得淬炼玄铁 +${gain}！`);
          render();
        }
      });
    });

    body.querySelectorAll('[data-salvage-bulk]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-salvage-bulk');
        const quals: EquipQuality[] = mode === 'wb' ? ['white', 'blue'] : ['white', 'blue', 'yellow'];
        const res = salvageGearByQualities(save, quals);
        if (res.count === 0) {
          showToast('行囊中没有符合条件的装备可分解');
          return;
        }
        AudioEngine.playClick();
        showToast(`一键分解 ${res.count} 件装备，获得淬炼玄铁 +${res.iron}！`);
        render();
      });
    });

    body.querySelectorAll('[data-combine]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [color, tierStr] = btn.getAttribute('data-combine')!.split(':');
        if (combineGems(save, color as GemColor, Number(tierStr))) {
          AudioEngine.playLootDrop('set');
          showToast(`合成成功！获得【${GEM_TIER_NAMES[Number(tierStr) + 1]}·${GEM_DEFS[color as GemColor].name}】！`);
          render();
        }
      });
    });

    body.querySelector('[data-combine-all]')?.addEventListener('click', () => {
      const merges = combineAllGems(save);
      if (merges === 0) {
        showToast('暂无可 3合1 升阶的宝石');
        return;
      }
      AudioEngine.playLootDrop('primal');
      showToast(`✦ 一键完成 ${merges} 次宝石升阶！`);
      render();
    });
  };

  render();
}
