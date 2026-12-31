import { AudioEngine } from '../core/AudioEngine';
import { REALMS } from '../data/realms';
import { MapNode, MapNodeType, SaveData } from '../types/game';
import { REGIONS, REGION_WIDTH, WORLD_HEIGHT } from '../world/MapGenerator';

const regionOf = (n: MapNode) => Math.floor(n.x / REGION_WIDTH);
const WORLD_H = WORLD_HEIGHT;

const TYPE_META: Record<MapNodeType, { label: string; color: string; icon: string }> = {
  town: { label: '城镇', color: '#b83b2a', icon: '城' },
  sect: { label: '宗门', color: '#1e5b7a', icon: '宗' },
  spirit_vein: { label: '灵脉', color: '#2e8b7d', icon: '灵' },
  beast_lair: { label: '妖巢', color: '#5e4637', icon: '妖' },
  secret_realm: { label: '秘境', color: '#6b4ce6', icon: '秘' },
  adventure: { label: '奇遇', color: '#c9922b', icon: '奇' },
  mountain: { label: '山岳', color: '#5a554c', icon: '山' },
};

export function openGlobalMapModal(
  save: SaveData,
  onSelectAndFocus: (node: MapNode, travelNow: boolean) => void
): void {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal-panel" style="max-width:820px;">
      <div class="modal-header">
        <h2>九州山河图 · ${save.mapNodes.length} 处地标</h2>
        <button class="ink-btn ghost" data-close>关闭</button>
      </div>
      <div class="modal-body"></div>
    </div>
  `;
  const close = () => {
    AudioEngine.playClick();
    backdrop.remove();
  };
  backdrop.querySelector('[data-close]')?.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  document.body.appendChild(backdrop);

  const body = backdrop.querySelector('.modal-body') as HTMLDivElement;
  let filter: 'all' | MapNodeType = 'all';
  let overview = false;
  let pickedId = save.currentNodeId;

  const render = () => {
    const nodes = save.mapNodes;
    const curNode = nodes.find((n) => n.id === save.currentNodeId) || nodes[0];
    const picked = nodes.find((n) => n.id === pickedId) || curNode;
    const region = regionOf(picked);
    const dist = Math.hypot(picked.x - curNode.x, picked.y - curNode.y);
    const travelDays = Math.max(1, Math.min(15, Math.round(dist / 130)));
    const isHere = picked.id === curNode.id;

    const npcCountHere = (save.npcs || []).filter((n) => n.alive && n.nodeId === picked.id).length;

    const filterBtns: { id: 'all' | MapNodeType; label: string }[] = [
      { id: 'all', label: '全部地标' },
      { id: 'town', label: '城镇' },
      { id: 'sect', label: '宗门' },
      { id: 'secret_realm', label: '秘境Boss' },
      { id: 'spirit_vein', label: '灵脉' },
      { id: 'beast_lair', label: '妖巢' },
      { id: 'adventure', label: '奇遇' },
    ];

    const pins = (area: number) => nodes
      .filter((n) => regionOf(n) === area && (filter === 'all' || n.type === filter))
      .map((n) => {
        const meta = TYPE_META[n.type] || TYPE_META.mountain;
        const leftPct = (5 + (n.x % REGION_WIDTH) / REGION_WIDTH * 90).toFixed(2);
        const topPct = (1 + n.y / WORLD_H * 89).toFixed(2);
        const active = n.id === picked.id;
        const isMe = n.id === save.currentNodeId;
        return `
          <button
            class="gmap-pin ${active ? 'active' : ''} ${isMe ? 'current' : ''}"
            style="left:${leftPct}%;top:${topPct}%;background:${meta.color};"
            data-gpin="${n.id}"
            title="${n.name}"
          >
            <span>${meta.icon}</span>
            <em class="gmap-label">${n.name}</em>
          </button>
        `;
      })
      .join('');

    body.innerHTML = `
      <div class="region-picker">
        ${REGIONS.map((name, i) => `<button data-region="${i}" aria-pressed="${!overview && region === i}">
          ${name}<small>${regionOf(curNode) === i ? '所在' : i >= 5 ? '随境' : ''}</small>
        </button>`).join('')}
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
        <div class="tabs" style="margin:0;border:none;padding:0;flex-wrap:wrap;">
          ${filterBtns
            .map(
              (f) =>
                `<button class="tab-btn ${filter === f.id ? 'active' : ''}" data-gflt="${f.id}">${f.label}</button>`
            )
            .join('')}
        </div>
        <button class="ink-btn" data-overview>${overview ? '查看本洲' : '九洲总览'}</button>
      </div>

      ${overview ? `<div class="gmap-overview">
        ${REGIONS.map((name,i) => `<div class="gmap-canvas region-${i}">
          <b>${name}</b>${pins(i)}
        </div>`).join('')}
      </div>` : `<div class="gmap-canvas region-${region}">${pins(region)}</div>`}

      <div class="item-card" style="margin-top:10px;padding:10px 12px;display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
        <div style="flex:1;min-width:220px;">
          <div class="i-head">
            <span>${REGIONS[region]} · ${picked.name} · <small>${REALMS[picked.realmLevel]?.name || '炼气'}区</small></span>
            <span class="tag-pill">${TYPE_META[picked.type]?.label}${npcCountHere > 0 ? ` · ${npcCountHere}位修士` : ''}</span>
          </div>
          <div class="i-desc" style="margin-top:3px;">${picked.desc}</div>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="ink-btn" data-gfocus>地图聚焦</button>
          ${
            isHere
              ? `<button class="ink-btn jade" disabled>当前所在地</button>`
              : `<button class="ink-btn primary" data-gtravel>御剑直达 (${travelDays}日)</button>`
          }
        </div>
      </div>
    `;

    body.querySelector('[data-overview]')?.addEventListener('click', () => {
      overview = !overview;
      render();
    });

    body.querySelectorAll<HTMLButtonElement>('[data-region]').forEach(btn => {
      btn.onclick = () => {
        AudioEngine.playClick();
        overview = false;
        const target = Number(btn.dataset.region);
        const local = nodes.filter(n => regionOf(n) === target);
        const match = local.find(n => n.type === filter);
        if (!match) filter = 'all';
        pickedId = (match || local.find(n => n.id === save.currentNodeId) || local[0]).id;
        render();
      };
    });

    body.querySelectorAll('[data-gflt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioEngine.playClick();
        filter = btn.getAttribute('data-gflt') as typeof filter;
        const first = nodes.find(n => (overview || regionOf(n) === region) && n.type === filter);
        if (!first && filter !== 'all') {
          overview = true;
          pickedId = nodes.find(n => n.type === filter)?.id || picked.id;
        }
        if (first && picked.type !== filter) pickedId = first.id;
        render();
      });
    });

    body.querySelectorAll('[data-gpin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioEngine.playClick();
        pickedId = btn.getAttribute('data-gpin')!;
        render();
      });
    });

    body.querySelector('[data-gfocus]')?.addEventListener('click', () => {
      AudioEngine.playClick();
      backdrop.remove();
      onSelectAndFocus(picked, false);
    });

    body.querySelector('[data-gtravel]')?.addEventListener('click', () => {
      AudioEngine.playDash();
      backdrop.remove();
      onSelectAndFocus(picked, true);
    });
  };

  render();
}
