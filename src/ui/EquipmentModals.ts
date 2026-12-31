import { bindForge, buildPanel, compare, forge } from './Forge';
import { protectedGear } from '../core/Progression';
import { paintPortrait, itemArt } from '../art/Outfit';
import { gearArt, setArt, gemArt } from '../art/Atlas';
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
  EQUIP_SLOTS,
  EQUIP_QUALITY_META,
  EQUIP_SET_IDS,
  EQUIP_SETS,
  EQUIP_SLOT_META,
  GEM_COLORS,
  GEM_DEFS,
  GEM_TIER_NAMES,
  getGemEffectText,
} from '../data/equipment';
import { EquipItem, EquipQuality, EquipSlot, EquipSetId, GemColor, SaveData } from '../types/game';
import { showToast } from './Toast';

function createEquipBackdrop(title: string, onClose: () => void) {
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
  chaos: 8, ancient: 7, primal: 6,
  set: 5,
  orange: 4,
  yellow: 3,
  blue: 2,
  white: 1,
};

function renderItemDetails(item: EquipItem, worn = false): string {
  const q = EQUIP_QUALITY_META[item.quality];
  const slotMeta = EQUIP_SLOT_META[item.slot];
  const baseParts: string[] = [];
  if (item.baseAtk) baseParts.push(`攻击 +${item.baseAtk}`);
  if (item.baseHp) baseParts.push(`生命 +${item.baseHp}`);
  if (item.baseDef) baseParts.push(`防御 +${item.baseDef}`);

  const affixesHtml = item.affixes
    .map((a,i) => `<span class="tag-pill" style="font-size:10.5px;${QUALITY_ORDER[item.quality]>=6?'border-color:#c08b35;color:#905611;':''}">${item.fixed?.includes(i)?'锁 · ':''}${a.label}</span>`)
    .join(' ');

  const socketsHtml = Array.from({ length: item.maxSockets }, (_, idx) => {
    const gem = item.gems[idx];
    if (gem) {
      const def = GEM_DEFS[gem.color];
      return `<span class="gem-socket filled" style="border-color:${def.hex};color:${def.hex};" ${worn ? `data-unsocket="${item.slot}:${idx}" title="点击无损拆卸"` : ''}>${gemArt(gem.color, 16)}${GEM_TIER_NAMES[gem.tier]}${def.name.slice(0, 2)}</span>`;
    }
    return `<span class="gem-socket empty">◇ 空槽</span>`;
  }).join(' ');

  return `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
      <strong style="color:${q.color};font-size:13.5px;">${itemArt(item)} ${item.name}${item.temper?' +'+item.temper:''}</strong>
      <span class="tag-pill" style="border-color:${q.color};color:${q.color};font-size:10.5px;">${q.name} · ${slotMeta.name}</span>
    </div>
    ${item.quality==='chaos'?'<div class="i-desc">混沌回响 · 每 8 秒前 2 秒命中伤害 +60%，同名不叠加</div>':item.quality==='ancient'?'<div class="i-desc">远古印记 · 精英与首领增伤 +10%</div>':''}
    <div style="font-size:11.5px;color:var(--ink-soft);margin:3px 0;">基础：${baseParts.join(' · ') || '—'}</div>
    <div style="display:flex;gap:4px;flex-wrap:wrap;margin:4px 0;">${affixesHtml}</div>
    ${
      item.legendaryDesc
        ? `<div style="font-size:11.5px;color:#d95f18;font-weight:700;margin:3px 0;">★ ${item.legendaryDesc}</div>`
        : ''
    }
    ${
      item.setId
        ? `<div style="font-size:11.5px;color:#1b8a4b;font-weight:700;margin:3px 0;">${setArt(item.setId, 24)}所属套装：【${EQUIP_SETS[item.setId].name}】</div>`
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

const figure = '<canvas class="robe" width="768" height="768" aria-label="全身装扮"></canvas>';

function wardrobe(save: SaveData, selected: EquipSlot) {
  const armor = save.equippedGear?.armor;
  const buttons = (slots: EquipSlot[]) => slots.map(slot => {
    const item = save.equippedGear?.[slot];
    const quality = item && EQUIP_QUALITY_META[item.quality];
    const name = EQUIP_SLOT_META[slot].name;
    return `<button class="gear-slot ${item ? 'occupied' : ''}" data-select-slot="${slot}"
        aria-pressed="${slot === selected}" aria-label="${name} · ${item?.name || '空位'}"
        style="--quality:${quality?.beamColor || '#8a9695'}">
      ${item ? itemArt(item, 42) : gearArt(slot, 42)}
      <span>${name}</span>
      <i>${item?.gems.map(g => `<b style="background:${GEM_DEFS[g.color].hex}"></b>`).join('') || ''}</i>
    </button>`;
  }).join('');
  return `<div class="wardrobe">
    ${figure}
    <div class="gear-side">${buttons(['weapon','armor','boots','offhand','shoulder','legs'])}</div>
    <div class="gear-side">${buttons(['helm','amulet','ring','wrist','belt','ring2'])}</div>
    <span class="robe-title">${armor?.name || '本门道袍'}</span>
  </div>`;
}

export function openEquipmentModal(save: SaveData, onDone: () => void): void {
  const { body } = createEquipBackdrop('仙装宝阁', () => {
    SaveManager.save(save);
    onDone();
  });

  let filter = '';
  let page = 0;
  const pageSize = 24;
  let tab: 'equipped' | 'bag' | 'gems' | 'sets' | 'build' = 'equipped';
  let selected: EquipSlot = 'weapon';
  let preview: EquipSetId = EQUIP_SET_IDS[0];
  let socketingSlot: EquipSlot | null = null;

  const render = () => {
    const stats = computePlayerStats(save);
    const iron = save.forgeIron || 0;
    const bagCount = save.gearBag?.length || 0;
    const gemTotal = (save.gemBag || []).reduce((acc, g) => acc + g.count, 0);

    const headerStats = `
      <div class="gear-tabs">
          <button class="ink-btn ${tab === 'equipped' ? 'primary' : ''}" data-tab="equipped">全身仙装</button>
          <button class="ink-btn ${tab === 'bag' ? 'primary' : ''}" data-tab="bag">行囊 (${bagCount})</button>
          <button class="ink-btn ${tab === 'gems' ? 'primary' : ''}" data-tab="gems">宝石工坊 (${gemTotal})</button>
          <button class="ink-btn ${tab === 'sets' ? 'primary' : ''}" data-tab="sets">套装图鉴</button>
          <button class="ink-btn ${tab==='build'?'primary':''}" data-tab="build">乾坤鼎·预设</button>
        <span>玄铁 <b>${iron}</b></span>
      </div>
    `;

    let content = '';

    if (tab === 'equipped') {
      const details = (slot: EquipSlot) => {
        const meta = EQUIP_SLOT_META[slot];
        const item = save.equippedGear?.[slot];
        if (!item) {
          return `
            <div class="item-card" style="padding:10px;border-style:dashed;opacity:0.75;">
              <div style="font-size:13px;font-weight:700;">${gearArt(slot)} ${meta.name}</div>
              <div style="font-size:11.5px;color:var(--ink-soft);margin-top:4px;">此处尚未穿戴仙装。</div>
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
                          return `<button class="ink-btn" style="padding:4px 8px;font-size:11px;border-color:${def.hex};color:${def.hex};" data-do-socket="${slot}:${g.color}:${g.tier}">${gemArt(g.color)}${GEM_TIER_NAMES[g.tier]}${def.name.slice(0, 2)} ×${g.count}（${eff}）</button>`;
                        })
                        .join('')
                }
              </div>
            </div>
          `;
        }
        return `
          <div class="item-card" style="padding:10px;border-left:4px solid ${q.color};">
            ${renderItemDetails(item, true)}${forge(item,save.realmIndex)}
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
              <button class="ink-btn" style="padding:3px 8px;font-size:11.5px;" data-reroll="${slot}" ${item.locked||item.affixes.every((_,i)=>item.fixed?.includes(i))?'disabled':''}>洗炼词条 (25玄铁)</button>
              <button class="ink-btn ghost" style="padding:3px 8px;font-size:11.5px;" data-unequip="${slot}">卸下</button>
            </div>
            ${pickerHtml}
          </div>
        `;
      };

      const activeSetEntries = EQUIP_SET_IDS.filter((id) => (stats.activeSets[id] || 0) > 0);
      const setSummaryHtml =
        activeSetEntries.length === 0
          ? `<div style="font-size:12px;color:var(--ink-soft);">集齐同套的 2、4、6 件仙装，逐级激活套装效果。</div>`
          : activeSetEntries
              .map((id) => {
                const def = EQUIP_SETS[id];
                const cnt = stats.activeSets[id] || 0;
                return `
                  <div class="item-card" style="padding:8px 10px;border-left:4px solid ${def.color};">
                    <div style="font-weight:700;color:${def.color};font-size:13px;">${setArt(id)}${def.name} (${cnt}/6)</div>
                    <div style="font-size:11.5px;color:${cnt >= 2 ? '#1b8a4b' : 'var(--ink-soft)'};">${cnt >= 2 ? '✓' : '○'} 2件：${def.bonus2}</div>
                    <div style="font-size:11.5px;color:${cnt >= 4 ? '#1b8a4b' : 'var(--ink-soft)'};">${cnt >= 4 ? '✓' : '○'} 4件：${def.bonus4}</div>
                    <div style="font-size:11.5px;color:${cnt >= 6 ? '#1b8a4b' : 'var(--ink-soft)'};">${cnt >= 6 ? '✓' : '○'} 6件：${def.bonus6}</div>
                  </div>
                `;
              })
              .join('');

      const options = (save.gearBag || []).filter(item => item.slot === selected);
      content = `
        <div class="gear-layout">
          ${wardrobe(save, selected)}
          <section class="gear-detail">
            <div class="gear-stats">
              <span>攻击 <b>${stats.atk}</b></span><span>防御 <b>${stats.def}</b></span><span>体力 <b>${stats.maxHp}</b></span>
              <span>掉宝 <b>+${stats.mfPct}%</b></span><span>暴伤 <b>${stats.critDmgPct}%</b></span><span>吸血 <b>${stats.lifestealPct}%</b></span>
            </div>
            ${details(selected)}
            <h4>可替换 · ${EQUIP_SLOT_META[selected].name}（${options.length}）</h4>
            ${options.length ? options.map(item => `
              <div class="item-card gear-option">
                ${renderItemDetails(item)}${compare(save,item,stats)}
                <div style="display:flex;justify-content:flex-end;gap:6px">
                  <button class="ink-btn" data-try="${item.id}" aria-pressed="false">试穿</button>
                  <button class="ink-btn primary" data-equip="${item.id}">穿戴</button>
                </div>
              </div>`).join('') : '<div class="i-desc">行囊中暂无同部位仙装。</div>'}
          </section>
        </div>
        <h4 class="set-heading">套装共鸣</h4>
        ${setSummaryHtml}
      `;
    } else if (tab === 'bag') {
      const sorted = (save.gearBag || []).filter(g=>!filter || g.slot===filter || g.quality===filter || (filter==='locked' && protectedGear(save,g))).sort(
        (a, b) => QUALITY_ORDER[b.quality] - QUALITY_ORDER[a.quality] || b.realmLevel - a.realmLevel
      );
      const pages = Math.max(1,Math.ceil(sorted.length/pageSize));
      page = Math.min(page,pages-1);
      const listHtml =
        sorted.length === 0
          ? `<div class="item-card" style="padding:14px;text-align:center;color:var(--ink-soft);">没有符合条件的装备。</div>`
          : sorted.slice(page*pageSize,(page+1)*pageSize)
              .map((item) => {
                const q = EQUIP_QUALITY_META[item.quality];
                return `
                  <div class="item-card" style="padding:9px 10px;border-left:4px solid ${q.color};">
                    ${renderItemDetails(item)}${compare(save,item,stats)}
                    <div class="craft-actions">
                      <button class="ink-btn" data-lock="${item.id}">${item.locked?'取消收藏':'收藏'}</button>
                      ${item.legendaryKey && !save.powers?.includes(item.legendaryKey) && !protectedGear(save,item)?`<button class="ink-btn" data-extract="${item.id}">萃取</button>`:''}
                      ${item.setId && !protectedGear(save,item)?`<select data-target="${item.id}">${EQUIP_SLOTS.filter(x=>x!==item.slot).map(x=>`<option value="${x}">${EQUIP_SLOT_META[x].name}</option>`).join('')}</select><button class="ink-btn" data-convert="${item.id}">转换 · 80 铁</button>`:''}
                      <button class="ink-btn primary" style="padding:3px 10px;font-size:11.5px;" data-equip="${item.id}">穿戴</button>
                      <button class="ink-btn ghost" style="padding:3px 10px;font-size:11.5px;" data-salvage="${item.id}" ${protectedGear(save,item)?'disabled':''}>分解 (+${q.salvageIron}玄铁)</button>
                    </div>
                  </div>
                `;
              })
              .join('');

      content = `
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
           ${pages>1?`<button class="ink-btn" data-page="-1" ${page?'':'disabled'}>上页</button>${page+1}/${pages}<button class="ink-btn" data-page="1" ${page+1<pages?'':'disabled'}>下页</button>`:''}
          <select data-filter><option value="">全部装备</option><option value="locked">收藏与预设</option>
          ${EQUIP_SLOTS.map(k=>`<option value="${k}">${EQUIP_SLOT_META[k].name}</option>`).join('')}
          ${Object.entries(EQUIP_QUALITY_META).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('')}</select>
          <button class="ink-btn" data-salvage-bulk="wb">一键分解白/蓝装</button>
          <button class="ink-btn" data-salvage-bulk="wby">一键分解白/蓝/黄装</button>
          <span style="font-size:11px;color:var(--ink-soft);align-self:center;">批量分解作用于整个行囊，保护收藏与预设，返还宝石</span>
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
                      <strong style="display:flex;align-items:center;font-size:13px;">
                        ${gemArt(g.color, 40)}
                        <span><small style="display:block;color:var(--ink-soft);">${GEM_TIER_NAMES[g.tier]}</small>${def.name}</span>
                      </strong>
                      <span class="tag-pill" style="white-space:nowrap;">库存 ×${g.count}</span>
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
    } else if (tab==='build') {
      content=buildPanel(save);
    } else {
      const def = EQUIP_SETS[preview];
      const worn = stats.activeSets[preview] || 0;
      content = `<div class="gear-layout">
        <div class="wardrobe">
          ${figure}
          <span class="robe-title">${def.name} · 试穿</span>
        </div>
        <section class="gear-detail">
          <button class="ink-btn jade" data-focus>${save.focusSet===preview?'取消追踪':'追踪此套装'}</button>
          <span class="i-desc">套装掉落时 60% 定向 · 当前${save.focusSet?EQUIP_SETS[save.focusSet].name:'未追踪'}</span>
          <div class="set-choices">${EQUIP_SET_IDS.map(id => `
            <button data-preview="${id}" aria-pressed="${preview === id}">
              ${setArt(id, 40)}${EQUIP_SETS[id].name}
            </button>`).join('')}
          </div>
          <h4>${def.name} · 已穿 ${worn}/6</h4>
          <div class="i-desc">适配流派 · ${def.schoolHint}</div>
          ${[def.bonus2, def.bonus4, def.bonus6].map((bonus, i) => {
            const count = (i + 1) * 2;
            return `<p class="set-power ${worn >= count ? 'unlocked' : ''}"><b>${count} 件 ${worn >= count ? '✓' : ''}</b>${bonus}</p>`;
          }).join('')}
        </section>
      </div>`;
    }

    body.innerHTML = headerStats + content;
    bindForge(body,save,selected,render);
    const dropdown=body.querySelector<HTMLSelectElement>('[data-filter]');
    if(dropdown){dropdown.value=filter;dropdown.onchange=()=>{filter=dropdown.value;page=0;render()}}
    body.querySelectorAll<HTMLButtonElement>('[data-page]').forEach(btn=>btn.onclick=()=>{
      page+=Number(btn.dataset.page);
      render();
    });
    body.querySelector('[data-focus]')?.addEventListener('click',()=>{
      save.focusSet=save.focusSet===preview?undefined:preview;
      SaveManager.save(save);
      render();
    });
    const previewButton = body.querySelector<HTMLElement>('[data-preview][aria-pressed=true]');
    if(previewButton)previewButton.parentElement!.scrollTop=previewButton.offsetTop-previewButton.parentElement!.offsetTop;
    const portrait = body.querySelector<HTMLCanvasElement>('.robe');
    if (portrait) paintPortrait(portrait, save.equippedGear ?? {}, tab === 'sets' ? preview : undefined);

    const title = body.querySelector('.robe-title');
    const originalTitle = title?.textContent || '';
    const trials = body.querySelectorAll<HTMLButtonElement>('[data-try]');
    trials.forEach(btn => btn.addEventListener('click', () => {
      const item = save.gearBag?.find(it => it.id === btn.dataset.try);
      if (!item || !portrait || !title) return;
      const trying = btn.getAttribute('aria-pressed') !== 'true';
      trials.forEach(other => {
        const active = other === btn && trying;
        other.setAttribute('aria-pressed', String(active));
        other.textContent = active ? '还原' : '试穿';
      });
      title.textContent = trying ? '试穿 · ' + item.name : originalTitle;
      paintPortrait(portrait, trying ? { ...save.equippedGear, [item.slot]: item } : save.equippedGear ?? {});
    }));

    body.querySelectorAll('[data-select-slot]').forEach(btn => {
      btn.addEventListener('click', () => {
        AudioEngine.playClick();
        selected = btn.getAttribute('data-select-slot') as EquipSlot;
        socketingSlot = null;
        render();
      });
    });

    body.querySelectorAll('[data-preview]').forEach(btn => {
      btn.addEventListener('click', () => {
        AudioEngine.playClick();
        preview = btn.getAttribute('data-preview') as EquipSetId;
        render();
      });
    });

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
          showToast(`已重铸【${item.name}】的未锁定词条！`);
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
          socketingSlot = null;
          AudioEngine.playClick();
          render();
        }
      });
    });

    body.querySelectorAll('[data-equip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-equip')!;
        const item = save.gearBag?.find(g => g.id === id);
        if (item && equipGearItem(save, id)) {
          selected = item.slot;
          socketingSlot = null;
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
