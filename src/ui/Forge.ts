import { computePlayerStats, salvageGearItem } from '../core/GameState';
import { protectedGear, powerType, restoreBuild, saveBuild } from '../core/Progression';
import {
  EQUIP_QUALITY_META,
  EQUIP_SLOT_META,
  EQUIP_SLOTS,
  LEGENDARY_POWERS,
  gearBase,
  highGrade,
  pieceName,
  rollSingleAffix,
} from '../data/equipment';
import type { EquipItem, EquipSlot, SaveData } from '../types/game';
import { showToast } from './Toast';
import { SaveManager } from '../core/SaveManager';

export function compare(s: SaveData, item: EquipItem, before: ReturnType<typeof computePlayerStats>) {
  const next = computePlayerStats({ ...s, equippedGear: { ...s.equippedGear, [item.slot]: item } });
  const delta = (n: number) =>
    `<b style="color:${n < 0 ? 'var(--vermilion)' : 'var(--jade)'}">${n > 0 ? '+' : ''}${n}</b>`;
  return `<div class="i-desc">换装后　攻 ${delta(next.atk - before.atk)}　防 ${delta(next.def - before.def)}　生命 ${delta(next.maxHp - before.maxHp)}　会心 ${delta(next.crit - before.crit)}%</div>`;
}

export function forge(item: EquipItem, realm: number) {
  return `<details class="forge"><summary>炼器 · 强化 +${item.temper || 0} / 10　${item.locked ? '已收藏' : ''}</summary>
  <button class="ink-btn" data-lock="${item.id}">${item.locked ? '取消收藏' : '收藏保护'}</button>
  ${
    item.locked
      ? '解锁后可炼器'
      : `<button class="ink-btn" data-temper ${(item.temper || 0) >= 10 ? 'disabled' : ''}>基础 +8% · ${20 + 10 * (item.temper || 0)} 铁</button>
  ${item.realmLevel < realm ? `<button class="ink-btn" data-promote>基础升至当前境界 · 100 铁</button>` : ''}
  <p>锁定的词条不会被重铸。点击单条洗炼，保留其余词条。</p>
  ${item.affixes
    .map(
      (aff, i) => `<div class="storage-row"><span>${aff.label}</span><span>
    <button class="ink-btn" data-fix="${i}">${item.fixed?.includes(i) ? '解锁' : '锁定'}</button>
    <button class="ink-btn" data-single="${i}" ${item.fixed?.includes(i) ? 'disabled' : ''}>洗炼 · 15 铁</button></span></div>`,
    )
    .join('')}`
  }
  </details>`;
}
export function buildPanel(s: SaveData) {
  return `<div class="forge-grid"><section class="item-card">
    <h4>战利品规则</h4><p>仅处理新战利品。静默拾取会跳过光柱，仍收入行囊。自动分解在胜利时结算。</p>
    ${(['white', 'blue', 'yellow'] as const)
      .map(
        (q) => `<label class="storage-row">${EQUIP_QUALITY_META[q].name}
    <select data-rule="${q}">${Object.entries({ keep: '正常拾取', quiet: '静默拾取', salvage: '自动分解' })
      .map(
        ([key, name]) =>
          `<option value="${key}" ${(s.filters?.[q] ?? 'keep') === key ? 'selected' : ''}>${name}</option>`,
      )
      .join('')}</select></label>`,
      )
      .join('')}
    </section><section class="item-card"><h4>搭配预设</h4><p>记录装备、功法、鼎中威能与传奇宝石。预设装备不会被分解或萃取。</p>
    ${[1, 2, 3]
      .map((n) => {
        const p = s.presets?.[n];
        return `<div class="storage-row">${n} · ${p ? p.gear.length + ' 装 / ' + p.skills.length + ' 法' : '空位'}
        <span><button class="ink-btn" data-store="${n}">${p ? '覆盖' : '保存'}</button>
        ${p ? `<button class="ink-btn jade" data-apply="${n}">换装</button><button class="ink-btn" data-clear="${n}">清空</button>` : ''}</span></div>`;
      })
      .join('')}</section></div>
    <h4>乾坤鼎 · 传奇威能 ${s.powers?.length || 0}/${LEGENDARY_POWERS.length}</h4>
    <p class="i-desc">在行囊中萃取暗金或更高品质的传奇装备。攻伐、御守、辅助各选一种，同名效果不叠加。</p>
    <div class="forge-grid">${LEGENDARY_POWERS.map((l) => {
      const active = s.cube?.includes(l.key);
      return `<div class="item-card"><div class="storage-row"><b>${powerType(l.key)} · ${l.namePrefix}</b>
        <button class="ink-btn ${active ? 'jade' : ''}" data-power="${l.key}" ${s.powers?.includes(l.key) ? '' : 'disabled'}>${active ? '已启用 · 卸下' : s.powers?.includes(l.key) ? '启用' : '未萃取'}</button></div>${l.desc}</div>`;
    }).join('')}</div>`;
}
export function bindForge(body: HTMLElement, s: SaveData, slot: EquipSlot, render: () => void) {
  const item = s.equippedGear?.[slot];
  function persist() {
    const open = body.querySelector('details[open]');
    const scroll = body.querySelector('.gear-detail')?.scrollTop || 0;
    SaveManager.save(s);
    render();
    if (open) body.querySelector('details')?.setAttribute('open', '');
    const panel = body.querySelector('.gear-detail');
    if (panel) panel.scrollTop = scroll;
  }
  function spend(n: number) {
    if ((s.forgeIron || 0) < n) {
      showToast('淬炼玄铁不足');
      return false;
    }
    s.forgeIron = (s.forgeIron || 0) - n;
    return true;
  }
  body.querySelectorAll<HTMLSelectElement>('[data-rule]').forEach(
    (el) =>
      (el.onchange = () => {
        const key = el.dataset.rule as 'white' | 'blue' | 'yellow';
        (s.filters ??= {})[key] = el.value as 'keep' | 'quiet' | 'salvage';
        SaveManager.save(s);
      }),
  );
  const click = (key: string, fn: (id: string) => void) =>
    body.querySelectorAll<HTMLButtonElement>('[data-' + key + ']').forEach((el) => {
      el.onclick = () => {
        fn(el.dataset[key]!);
        persist();
      };
    });
  click('lock', (id) => {
    const g = s.gearBag?.find((g) => g.id === id) ?? item;
    if (g) g.locked = !g.locked;
  });
  click('extract', (id) => {
    const g = s.gearBag?.find((g) => g.id === id);
    if (!g?.legendaryKey || protectedGear(s, g) || s.powers?.includes(g.legendaryKey)) return;
    if (!confirm('萃取将消耗【' + g.name + '】，返还镶嵌宝石与玄铁，永久收录此威能。继续吗？')) return;
    if (salvageGearItem(s, id)) (s.powers ??= []).push(g.legendaryKey);
  });
  click('power', (key) => {
    if (!s.powers?.includes(key)) return;
    const on = s.cube?.includes(key);
    s.cube = (s.cube ?? []).filter((k) => powerType(k) !== powerType(key));
    if (!on) s.cube.push(key);
  });
  click('store', (n) => {
    if (!s.presets?.[+n] || confirm('覆盖此搭配预设？')) saveBuild(s, +n);
  });
  click('clear', (n) => {
    if (s.presets && confirm('删除搭配记录？不会删除装备。')) delete s.presets[+n];
  });
  click('apply', (n) => showToast(restoreBuild(s, +n) ? '已切换搭配' : '缺少预设装备或功法，保留原搭配'));
  click('convert', (id) => {
    const g = s.gearBag?.find((i) => i.id === id);
    if (!g?.setId || protectedGear(s, g)) return;
    const target = body.querySelector<HTMLSelectElement>(`[data-target="${id}"]`)?.value as EquipSlot;
    if (!EQUIP_SLOTS.includes(target) || target === g.slot || !spend(80)) return;
    g.slot = target;
    Object.assign(g, gearBase(g.slot, g.realmLevel, g.quality));
    g.name = (highGrade(g) ? '太古·' : '') + pieceName(g.setId, target);
  });
  if (!item || item.locked) return;
  click('promote', () => {
    if (item.realmLevel >= s.realmIndex || !spend(100)) return;
    item.realmLevel = s.realmIndex;
    Object.assign(item, gearBase(item.slot, item.realmLevel, item.quality));
  });
  click('temper', () => {
    const n = item.temper || 0;
    if (n < 10 && spend(20 + 10 * n)) item.temper = n + 1;
  });
  click('fix', (n) => {
    item.fixed = item.fixed?.includes(+n) ? item.fixed.filter((i) => i !== +n) : [...(item.fixed ?? []), +n];
  });
  click('single', (n) => {
    if (!item.fixed?.includes(+n) && spend(15))
      item.affixes[+n] = rollSingleAffix(item.realmLevel, highGrade(item));
  });
}
