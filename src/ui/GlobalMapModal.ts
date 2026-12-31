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

type MapAction = 'focus' | 'travel' | 'teleport';

export function openGlobalMapModal(
  save: SaveData,
  onSelectAndFocus: (node: MapNode, action: MapAction) => void
): void {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal-panel global-map" style="max-width:820px;">
      <div class="modal-header">
        <h2>九州山河图 · ${save.mapNodes.length} 处地标</h2>
        <button class="ink-btn ghost" data-close>关闭</button>
      </div>
      <div class="modal-body"></div>
      <div class="map-actions">
        <select data-destination aria-label="传送目的地">
          ${REGIONS.map((name, i) => `<optgroup label="${name}">
            ${save.mapNodes.filter(n => regionOf(n) === i).map(n =>
              `<option value="${n.id}">${name} · ${n.name}</option>`).join('')}
          </optgroup>`).join('')}
        </select>
        <button class="ink-btn" data-gfocus>地图聚焦</button>
        <button class="ink-btn" data-gtravel></button>
        <button class="ink-btn primary" data-teleport>立即传送</button>
      </div>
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
  const destination = backdrop.querySelector<HTMLSelectElement>('[data-destination]')!;
  const travel = backdrop.querySelector<HTMLButtonElement>('[data-gtravel]')!;
  const teleport = backdrop.querySelector<HTMLButtonElement>('[data-teleport]')!;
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

    destination.value = picked.id;
    travel.disabled = teleport.disabled = isHere;
    travel.textContent = isHere ? '御剑直达' : `御剑直达 · ${travelDays}日`;
    teleport.textContent = isHere ? '当前所在地' : '立即传送';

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
            <em class="gmap-label ${Number(leftPct) > 78 ? 'label-left' : ''}">${n.name}</em>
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
  };

  destination.onchange = () => {
    pickedId = destination.value;
    filter = 'all';
    overview = false;
    render();
    body.scrollTop = 0;
  };

  function select(action: MapAction) {
    const node = save.mapNodes.find(n => n.id === pickedId);
    if (!node) return;
    if (action === 'focus') AudioEngine.playClick();
    else AudioEngine.playDash();
    backdrop.remove();
    onSelectAndFocus(node, action);
  }
  backdrop.querySelector<HTMLButtonElement>('[data-gfocus]')!.onclick = () => select('focus');
  travel.onclick = () => select('travel');
  teleport.onclick = () => select('teleport');
  render();
}
