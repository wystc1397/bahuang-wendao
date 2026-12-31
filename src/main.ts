import { collectGear, rewardRift } from './core/Progression';
import './styles/ink.css';
import './styles/cultivation.css';
import { portrait, skillArt, beastArt, sectArt, gemArt } from './art/Atlas';
import { preloadGameAssets } from './art/Preloader';
import { CombatConfig, CombatEngine, CombatHudSnapshot, CombatResult } from './combat/CombatEngine';
import { AudioEngine } from './core/AudioEngine';
import { PwaManager } from './core/PwaManager';
import {
  addGem,
  addLog,
  addMaterial,
  advanceDays,
  checkEnemyAmbush,
  computePlayerStats,
  createNewSave,
  gainExp,
  gainGold,
  getCurrentMaxExp,
  getRealmDisplayName,
  progressSectHuntTasks,
  triggerRevengeOnKill,
} from './core/GameState';
import { SaveManager } from './core/SaveManager';
import { DIFFICULTY_TIERS, EQUIP_QUALITY_META, GEM_DEFS, GEM_TIER_NAMES } from './data/equipment';
import { ADVENTURE_EVENTS } from './data/events';
import { MATERIALS, RARITY_LABEL, REALMS } from './data/realms';
import { rollInnateTraits } from './data/traits';
import { SECT_RANK_INFO, SECTS } from './data/worldSocial';
import { ElementSchool, InnateTrait, MapNode, NpcEntity, SaveData } from './types/game';
import {
  openAdventureModal,
  openAlchemyModal,
  openBreakthroughModal,
  openCharacterModal,
  openDestinyPickerModal,
  openSettingsModal,
  openTownModal,
} from './ui/Modals';
import { openCodexAndAchievementModal, openTowerModal, openRiftModal } from './ui/EndgameModals';
import { openEquipmentModal } from './ui/EquipmentModals';
import { openArtifactVaultModal, openGachaModal } from './ui/GachaModals';
import { openGlobalMapModal } from './ui/GlobalMapModal';
import { openMinigameHubModal } from './ui/MinigameModals';
import { openAuctionModal, openSectModal, openSocialModal } from './ui/SocialModals';
import { showToast } from './ui/Toast';
import { WorldMapView } from './world/MapRenderer';

const app = document.getElementById('app') as HTMLDivElement;

let currentSave: SaveData | null = null;
let mapView: WorldMapView | null = null;
let combatEngine: CombatEngine | null = null;
let selectedNode: MapNode | null = null;

function cleanupViews(): void {
  if (mapView) {
    mapView.destroy();
    mapView = null;
  }
  if (combatEngine) {
    combatEngine.destroy();
    combatEngine = null;
  }
}

// ==========================================
// 1. 标题与创角抽先天气运界面（十二流派）
// ==========================================
function renderTitleScreen(): void {
  cleanupViews();
  const slots = SaveManager.listSlots();
  let chosenSchool: ElementSchool = 'sword';
  let rolledTraits: InnateTrait[] = rollInnateTraits();
  let daoName = '青云散人';

  const schools: { id: ElementSchool; label: string }[] = [
    { id: 'sword', label: '剑修·飞剑' },
    { id: 'blade', label: '刀修·吸血' },
    { id: 'spear', label: '枪修·破甲' },
    { id: 'fist', label: '拳修·爆盾' },
    { id: 'palm', label: '掌修·内伤' },
    { id: 'finger', label: '指修·点穴' },
    { id: 'fire', label: '火修·灼烧' },
    { id: 'water', label: '水修·冰冻' },
    { id: 'thunder', label: '雷修·暴击' },
    { id: 'wind', label: '风修·龙卷' },
    { id: 'wood', label: '木修·召唤' },
    { id: 'earth', label: '土修·岩傀' },
  ];

  const draw = () => {
    const slotsHtml = slots
      .map((s, idx) => {
        const slotId = idx + 1;
        if (!s) {
          return `<div class="item-card" style="padding:7px 9px;"><div class="i-head"><span>存档 ${slotId}</span><span style="color:var(--ink-soft);">空</span></div></div>`;
        }
        return `
          <div class="item-card" style="padding:7px 9px;">
            <div class="i-head">
              <span>${s.name} · ${getRealmDisplayName(s)}</span>
              <span style="font-size:11px;color:var(--ink-soft);">${s.year}年${s.month}月</span>
            </div>
            <div style="display:flex;gap:6px;margin-top:4px;">
              <button class="ink-btn primary" style="flex:1;padding:4px 8px;font-size:12px;" data-load-slot="${slotId}">继续仙途</button>
              <button class="ink-btn ghost" style="padding:4px 8px;font-size:11px;" data-del-slot="${slotId}">删档</button>
            </div>
          </div>
        `;
      })
      .join('');

    const traitsHtml = rolledTraits
      .map(
        (t) => `
        <div class="trait-card rarity-${t.rarity}">
          <div class="t-name rarity-${t.rarity}">【${RARITY_LABEL[t.rarity]}】${t.name}</div>
          <div class="t-desc">${t.desc}</div>
        </div>
      `
      )
      .join('');

    const schoolBtns = schools
      .map(
        (sc) =>
          `<button class="ink-btn ${chosenSchool === sc.id ? 'primary' : ''}" style="padding:5px 9px;font-size:12px;" data-school="${sc.id}" aria-pressed="${chosenSchool === sc.id}">${skillArt(sc.id, 34)}${sc.label}</button>`
      )
      .join('');

    app.innerHTML = `
      <div class="screen title-screen">
        <div class="title-layout">
          <div class="title-left">
            ${sectArt('sect_qingyun')}
            <div>
              <div class="game-logo">
                <div class="seal-badge" style="margin:0;width:48px;height:48px;font-size:26px;">道</div>
                <div>
                  <h1>八荒问道</h1>
                  <div class="sub">十重境界 · 十二流派</div>
                </div>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              <div style="font-size:12px;font-weight:700;">已有存档</div>
              ${slotsHtml}
            </div>
          </div>

          <div class="title-right">
            <div>
              <div class="hero-preview-box">
                ${portrait(chosenSchool, '男', 116)}
                <div style="flex:1;">
                  <div class="form-row" style="margin-bottom:6px;">
                    <label style="font-size:13px;font-weight:700;">道号</label>
                    <input class="ink-input" id="inp-name"  maxlength="10" placeholder="输入道号" />
                  </div>
                  <div class="chosen-path">${schools.find(sc => sc.id === chosenSchool)?.label}</div>
                </div>
              </div>
              <div class="school-grid">${schoolBtns}</div>
              <div class="trait-head">先天气运<button class="ink-btn" id="btn-reroll">重掷气运</button></div>
              <div class="trait-grid">${traitsHtml}</div>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                ${
                  PwaManager.isStandalone
                    ? `<span class="tag-pill" style="background:rgba(45,106,91,0.12);color:var(--jade);border-color:var(--jade);">✓ 独立 App · 离线就绪</span>`
                    : `<button class="ink-btn ghost" id="btn-pwa-install" style="padding:5px 10px;font-size:12px;">${
                        PwaManager.canNativeInstall ? '⬇ 安装到桌面' : '📱 添加到主屏幕'
                      }</button>
                       <span style="font-size:11px;color:var(--ink-soft);">支持 PWA 全屏离线畅玩</span>`
                }
              </div>
              <button class="ink-btn primary" id="btn-start" style="padding:9px 22px;font-size:15px;">踏入仙途</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const nameInput = document.getElementById('inp-name') as HTMLInputElement;
    nameInput.value = daoName;
    nameInput?.addEventListener('input', () => {
      daoName = nameInput.value;
    });

    document.getElementById('btn-reroll')?.addEventListener('click', () => {
      AudioEngine.unlock();
      AudioEngine.playClick();
      rolledTraits = rollInnateTraits();
      draw();
    });

    app.querySelectorAll('[data-school]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioEngine.unlock();
        AudioEngine.playClick();
        chosenSchool = btn.getAttribute('data-school') as ElementSchool;
        draw();
      });
    });

    app.querySelectorAll('[data-load-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        AudioEngine.unlock();
        AudioEngine.playClick();
        const slotId = Number(btn.getAttribute('data-load-slot'));
        const loaded = SaveManager.load(slotId);
        if (loaded) {
          currentSave = loaded;
          renderWorldScreen();
        }
      });
    });

    app.querySelectorAll('[data-del-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slotId = Number(btn.getAttribute('data-del-slot'));
        if (confirm(`确定要删除存档 ${slotId} 吗？`)) {
          SaveManager.deleteSlot(slotId);
          renderTitleScreen();
        }
      });
    });

    document.getElementById('btn-pwa-install')?.addEventListener('click', () => {
      AudioEngine.unlock();
      AudioEngine.playClick();
      PwaManager.promptInstall();
    });

    document.getElementById('btn-start')?.addEventListener('click', () => {
      AudioEngine.unlock();
      AudioEngine.playBreakthrough();
      const emptyIdx = slots.findIndex((x) => x === null);
      const targetSlot = emptyIdx >= 0 ? emptyIdx + 1 : 1;
      currentSave = createNewSave(targetSlot, daoName, chosenSchool, rolledTraits);
      renderWorldScreen();
    });
  };

  draw();
}

// ==========================================
// 2. 九州水墨大地图界面
// ==========================================
function renderWorldScreen(): void {
  if (!currentSave) return renderTitleScreen();
  cleanupViews();
  const save = currentSave;
  selectedNode = save.mapNodes.find((n) => n.id === save.currentNodeId) || save.mapNodes[0];

  app.innerHTML = `
    <div class="screen">
      <canvas class="world-canvas" id="world-canvas"></canvas>

      <div class="hud-top">
        <div class="hud-group">
          <div class="hud-card" id="world-player-hud"></div>
        </div>
        <div class="hud-group">
          <div class="hud-card" id="world-time-hud" style="text-align:right;"></div>
          <select class="ink-btn" id="btn-difficulty" aria-label="战斗难度">
            ${DIFFICULTY_TIERS.map(tier => `<option value="${tier.level}">难度 · ${tier.name}</option>`).join('')}
          </select>
          <button class="ink-btn jade" id="btn-global-map">全局地图</button>
          <button class="ink-btn" id="btn-settings">纪事/存档</button>
        </div>
      </div>

      <div class="hud-bottom">
        <div class="drawer-wrap">
          <div class="drawer-menu" id="main-drawer">
            <button class="ink-btn" id="btn-char">人物</button>
            <button class="ink-btn" id="btn-skills">功法</button>
            <button class="ink-btn" id="btn-artifact">法宝阁</button>
            <button class="ink-btn jade" id="btn-alchemy">炼丹</button>
            <button class="ink-btn" id="btn-sect">宗门</button>
            <button class="ink-btn" id="btn-social">人际</button>
            <button class="ink-btn primary" id="btn-rift">太虚幻境</button>
            <button class="ink-btn primary" id="btn-tower">镇妖塔</button>
            <button class="ink-btn jade" id="btn-codex">图鉴成就</button>
            <button class="ink-btn" id="btn-bag">储物</button>
          </div>
          <div class="hud-actions">
            <button class="ink-btn" id="btn-drawer-toggle">✦ 百宝匣</button>
            <button class="ink-btn jade" id="btn-equipment">⚔ 仙装</button>
            <button class="ink-btn primary" id="btn-gacha">祈愿</button>
            <button class="ink-btn jade" id="btn-minigame">游艺</button>
            <button class="ink-btn primary" id="btn-breakthrough">突破</button>
            <button class="ink-btn ghost" id="btn-center">定位</button>
          </div>
        </div>
        <div class="node-inspector" id="node-inspector"></div>
      </div>
    </div>
  `;

  const canvas = document.getElementById('world-canvas') as HTMLCanvasElement;
  mapView = new WorldMapView(canvas, save, (node) => {
    AudioEngine.playClick();
    selectedNode = node;
    refreshWorldHud();
  });

  const refreshWorldHud = () => {
    if (!currentSave) return;
    const s = currentSave;
    const stats = computePlayerStats(s);
    const maxExp = getCurrentMaxExp(s);
    const canBt = s.exp >= maxExp;

    const pHud = document.getElementById('world-player-hud');
    if (pHud) {
      const sectName = s.sect?.sectId ? SECTS.find((x) => x.id === s.sect?.sectId)?.name : null;
      const rankLabel = s.sect?.sectId ? SECT_RANK_INFO[s.sect.rank].name : null;
      const mainSchool = s.equipped.attack?.school || 'sword';
      pHud.innerHTML = `
        <div class="hud-hero-row">
          ${portrait(mainSchool, '男', 42)}
          <div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <b style="font-size:14px;">${s.name}</b>
              <span class="tag-pill">${getRealmDisplayName(s)}</span>
              ${sectName ? `<span class="tag-pill">${sectName}·${rankLabel}</span>` : ''}
              <span style="font-size:12px;color:var(--gold);font-weight:700;">灵石 ${s.gold}</span>
              <span style="font-size:12px;color:#6b4ce6;font-weight:700;">仙缘玉 ${s.immortalJade || 0}</span>
              ${s.equippedArtifact ? `<span class="tag-pill rarity-${s.equippedArtifact.rarity}">${s.equippedArtifact.name}</span>` : ''}
            </div>
            <div class="bar-wrap">
              <span>体</span>
              <div class="bar-track"><div class="bar-fill bar-hp" style="width:${Math.round((stats.hp / stats.maxHp) * 100)}%"></div></div>
              <span>${stats.hp}/${stats.maxHp}</span>
              <span style="margin-left:4px;">灵</span>
              <div class="bar-track"><div class="bar-fill bar-mp" style="width:${Math.round((stats.mp / stats.maxMp) * 100)}%"></div></div>
              <span>${stats.mp}/${stats.maxMp}</span>
            </div>
            <div class="bar-wrap">
              <span>修</span>
              <div class="bar-track" style="width:168px;"><div class="bar-fill bar-exp" style="width:${Math.min(100, Math.round((s.exp / maxExp) * 100))}%"></div></div>
              <span>${s.exp}/${maxExp}${canBt ? ' (可突破!)' : ''}</span>
            </div>
          </div>
        </div>
      `;
    }

    const tHud = document.getElementById('world-time-hud');
    if (tHud) {
      tHud.innerHTML = `
        <div style="font-size:13px;font-weight:700;">${s.year} 年 ${s.month} 月 ${s.day} 日</div>
        <div style="font-size:11px;color:var(--ink-soft);">${s.monthlyBuff?.name || '八荒 · 晴'}</div>
      `;
    }

    const btBtn = document.getElementById('btn-breakthrough') as HTMLButtonElement;
    if (btBtn) {
      btBtn.textContent = canBt ? '境界突破!' : '突破';
      btBtn.style.boxShadow = canBt ? '0 0 12px rgba(184,59,42,0.65)' : '';
    }

    const difficulty = document.querySelector<HTMLSelectElement>('#btn-difficulty')!;
    const tier = DIFFICULTY_TIERS[s.difficulty ?? 0] ?? DIFFICULTY_TIERS[0];
    difficulty.value = String(tier.level);
    difficulty.style.borderColor = difficulty.style.color = tier.color;
    difficulty.title = tier.desc;

    const insp = document.getElementById('node-inspector');
    if (insp && selectedNode) {
      const curNode = s.mapNodes.find((n) => n.id === s.currentNodeId) || s.mapNodes[0];
      const isHere = selectedNode.id === curNode.id;
      const dist = Math.hypot(selectedNode.x - curNode.x, selectedNode.y - curNode.y);
      const travelDays = Math.max(1, Math.min(15, Math.round(dist / 130)));
      const realmLabel = REALMS[selectedNode.realmLevel]?.name || '炼气';

      let actionBtn = '';
      if (!isHere) {
        actionBtn = `<button class="ink-btn primary" data-travel>御剑前往（耗时 ${travelDays} 日）</button>`;
      } else if (selectedNode.type === 'town') {
        actionBtn = `
          <button class="ink-btn jade" data-open-auction>八荒拍卖会</button>
          <button class="ink-btn primary" data-enter-town>进入${selectedNode.name}</button>
        `;
      } else if (selectedNode.type === 'sect') {
        actionBtn = `<button class="ink-btn primary" data-enter-sect>步入${selectedNode.name}大殿</button>`;
      } else if (selectedNode.type === 'spirit_vein') {
        actionBtn = `<button class="ink-btn jade" data-cultivate>灵脉打坐修炼（耗时 8 日）</button>`;
      } else if (selectedNode.type === 'beast_lair') {
        actionBtn = `<button class="ink-btn primary" data-fight-lair>入巢斩妖（3关连战 · 含Boss）</button>`;
      } else if (selectedNode.type === 'secret_realm') {
        actionBtn = `<button class="ink-btn primary" data-fight-boss>闯山海秘境（4关递进 · 终极妖王）</button>`;
      } else if (selectedNode.type === 'adventure') {
        actionBtn = selectedNode.cleared
          ? `<button class="ink-btn" disabled>本月机缘已探索（下月刷新）</button>`
          : `<button class="ink-btn jade" data-explore-adv>探查奇遇（耗时 3 日）</button>`;
      }

      insp.innerHTML = `
        ${selectedNode.sectId ? sectArt(selectedNode.sectId) : ''}
        <h3>${selectedNode.bossId || selectedNode.speciesId ? beastArt(selectedNode.bossId || selectedNode.speciesId!, 42) : ''}${selectedNode.name} <span class="tag-pill">${realmLabel}${selectedNode.frontier === undefined ? "区" : " · 随境"}</span></h3>
        <p>${selectedNode.desc}</p>
        ${selectedNode.rewardHint ? `<p style="color:var(--vermilion);font-weight:600;margin-bottom:8px;">✦ ${selectedNode.rewardHint}</p>` : ''}
        <div style="display:flex;gap:8px;justify-content:flex-end;">${actionBtn}</div>
      `;

      insp.querySelector('[data-travel]')?.addEventListener('click', () => {
        if (!selectedNode) return;
        AudioEngine.playDash();
        s.currentNodeId = selectedNode.id;
        const msg = advanceDays(s, travelDays);
        mapView?.updateSave(s);
        mapView?.selectNodeById(selectedNode.id);
        showToast(`抵达【${selectedNode.name}】`);
        if (msg) showToast(msg, 3600);
        const ambusher = checkEnemyAmbush(s);
        if (ambusher) {
          showToast(`仇敌【${ambusher.name}】半路拦杀寻仇！`, 3000);
          startNpcDuel(ambusher, true);
          return;
        }
        refreshWorldHud();
      });

      insp.querySelector('[data-enter-town]')?.addEventListener('click', () => {
        if (!selectedNode) return;
        AudioEngine.playClick();
        openTownModal(s, selectedNode.name, refreshWorldHud);
      });

      insp.querySelector('[data-open-auction]')?.addEventListener('click', () => {
        AudioEngine.playClick();
        openAuctionModal(s, refreshWorldHud);
      });

      insp.querySelector('[data-enter-sect]')?.addEventListener('click', () => {
        if (!selectedNode) return;
        AudioEngine.playClick();
        openSectModal(s, selectedNode.sectId || null, startSectChallenge, startSectWar, refreshWorldHud);
      });

      insp.querySelector('[data-cultivate]')?.addEventListener('click', () => {
        if (!selectedNode) return;
        AudioEngine.playClick();
        const base = 95 * Math.pow(2.1, selectedNode.realmLevel) * (1 + stats.comprehension * 0.008);
        const gained = gainExp(s, base);
        s.hpRatio = Math.min(1, s.hpRatio + 0.35);
        s.mpRatio = Math.min(1, s.mpRatio + 0.5);
        const msg = advanceDays(s, 8);
        addLog(s, `在${selectedNode.name}闭关吐纳 8 日，修为 +${gained}。`);
        showToast(`闭关吐纳完成，修为 +${gained}！`);
        if (msg) showToast(msg, 3600);
        refreshWorldHud();
      });

      insp.querySelector('[data-fight-lair]')?.addEventListener('click', () => {
        if (!selectedNode) return;
        AudioEngine.playClick();
        startCombat({
          realmLevel: selectedNode.frontier === undefined ? selectedNode.realmLevel : s.realmIndex,
          frontier: selectedNode.frontier,
          speciesId: selectedNode.speciesId,
          totalStages: 3,
          waveCount: 2,
          title: selectedNode.name,
        });
      });

      insp.querySelector('[data-fight-boss]')?.addEventListener('click', () => {
        if (!selectedNode) return;
        AudioEngine.playClick();
        startCombat({
          realmLevel: selectedNode.frontier === undefined ? selectedNode.realmLevel : s.realmIndex,
          frontier: selectedNode.frontier,
          speciesId: selectedNode.speciesId,
          totalStages: 4,
          finalBossId: selectedNode.bossId,
          title: selectedNode.name,
        });
      });

      insp.querySelector('[data-explore-adv]')?.addEventListener('click', () => {
        if (!selectedNode) return;
        AudioEngine.playClick();
        selectedNode.cleared = true;
        const msg = advanceDays(s, 3);
        if (msg) showToast(msg, 3600);
        const evt = ADVENTURE_EVENTS[Math.floor(Math.random() * ADVENTURE_EVENTS.length)];
        openAdventureModal(
          s,
          evt,
          (realm, title) => startCombat({ realmLevel: realm, waveCount: 1, title }),
          refreshWorldHud
        );
      });
    }
  };

  const startNpcDuel = (npc: NpcEntity, lethal: boolean) => {
    startCombat({
      realmLevel: npc.realmIndex,
      title: lethal ? `生死夺宝 · ${npc.name}` : `修士切磋 · ${npc.name}`,
      duelNpc: {
        id: npc.id,
        name: npc.name,
        title: npc.title,
        realmIndex: npc.realmIndex,
        school: npc.school,
        gender: npc.gender,
        lethal,
      },
    });
  };

  const startSectChallenge = (npc: NpcEntity, seizeRank: 'elder' | 'master') => {
    startCombat({
      realmLevel: npc.realmIndex,
      title: seizeRank === 'master' ? `宗门大比 · 夺宗主位 (${npc.name})` : `宗门大比 · 夺长老位 (${npc.name})`,
      duelNpc: {
        id: npc.id,
        name: npc.name,
        title: npc.title,
        realmIndex: npc.realmIndex,
        school: npc.school,
        gender: npc.gender,
        lethal: false,
        seizeRank,
      },
    });
  };

  const startSectWar = (targetSectId: string) => {
    const targetDef = SECTS.find((x) => x.id === targetSectId);
    if (!targetDef) return;
    const enemyNpcs = (save.npcs || [])
      .filter((n) => n.alive && n.sectId === targetSectId)
      .sort((a, b) => b.realmIndex - a.realmIndex)
      .slice(0, 4);
    const allyNpcs = (save.npcs || [])
      .filter((n) => n.alive && n.sectId === save.sect?.sectId)
      .sort((a, b) => b.realmIndex - a.realmIndex)
      .slice(0, 3);
    startCombat({
      realmLevel: enemyNpcs[0]?.realmIndex || save.realmIndex,
      title: `宗门大战 · 讨伐${targetDef.name}`,
      sectWar: {
        targetSectId,
        targetSectName: targetDef.name,
        enemies: enemyNpcs.map((e, i) => ({
          name: e.name,
          title: e.title,
          realmIndex: e.realmIndex,
          school: e.school,
          gender: e.gender,
          isMaster: i === 0,
        })),
        allies: allyNpcs.map((a) => ({ name: a.name, school: a.school, gender: a.gender, realmIndex: a.realmIndex })),
      },
    });
  };

  const startTowerFloor = (floor: number) => {
    startCombat({
      realmLevel: Math.min(9, Math.floor((floor - 1) / 2)),
      title: `镇妖仙塔 · 第 ${floor} 层`,
      towerFloor: floor,
    });
  };

  const startTribulation = (nextRealmName: string, qualityLabel: string, bonusPct: number) => {
    startCombat({
      realmLevel: save.realmIndex,
      title: `${nextRealmName}天劫 · 斩灭心魔`,
      tribulation: { nextRealmName, qualityLabel, bonusPct },
    });
  };

  const drawerEl = document.getElementById('main-drawer');
  const closeDrawer = () => drawerEl?.classList.remove('open');
  document.getElementById('btn-drawer-toggle')?.addEventListener('click', () => {
    AudioEngine.playClick();
    drawerEl?.classList.toggle('open');
  });

  document.getElementById('btn-equipment')?.addEventListener('click', () => {
    AudioEngine.playClick();
    closeDrawer();
    openEquipmentModal(save, refreshWorldHud);
  });

  document.querySelector<HTMLSelectElement>('#btn-difficulty')!.addEventListener('change', function () {
    const tier = DIFFICULTY_TIERS[Number(this.value)];
    if (!tier) return;
    AudioEngine.playClick();
    save.difficulty = tier.level;
    SaveManager.save(save);
    showToast(`已切换至【${tier.name} · ${tier.tag}】 ${tier.desc}`, 3400);
    refreshWorldHud();
  });

  document.getElementById('btn-char')?.addEventListener('click', () => {
    AudioEngine.playClick();
    closeDrawer();
    openCharacterModal(save, refreshWorldHud, 'stats');
  });
  document.getElementById('btn-skills')?.addEventListener('click', () => {
    AudioEngine.playClick();
    closeDrawer();
    openCharacterModal(save, refreshWorldHud, 'skills');
  });
  const openGacha = () =>
    openGachaModal(
      save,
      () => openMinigameHubModal(save, refreshWorldHud),
      refreshWorldHud
    );

  document.getElementById('btn-artifact')?.addEventListener('click', () => {
    AudioEngine.playClick();
    closeDrawer();
    openArtifactVaultModal(save, openGacha, refreshWorldHud);
  });
  document.getElementById('btn-gacha')?.addEventListener('click', () => {
    AudioEngine.playClick();
    closeDrawer();
    openGacha();
  });
  document.getElementById('btn-minigame')?.addEventListener('click', () => {
    AudioEngine.playClick();
    closeDrawer();
    openMinigameHubModal(save, refreshWorldHud);
  });
  document.getElementById('btn-alchemy')?.addEventListener('click', () => {
    AudioEngine.playClick();
    closeDrawer();
    openAlchemyModal(save, refreshWorldHud);
  });
  document.getElementById('btn-sect')?.addEventListener('click', () => {
    AudioEngine.playClick();
    closeDrawer();
    openSectModal(save, save.sect?.sectId || null, startSectChallenge, startSectWar, refreshWorldHud);
  });
  document.getElementById('btn-social')?.addEventListener('click', () => {
    AudioEngine.playClick();
    closeDrawer();
    openSocialModal(save, startNpcDuel, refreshWorldHud);
  });
  document.getElementById('btn-rift')?.addEventListener('click',()=>{
    closeDrawer();
    openRiftModal(save,startCombat,refreshWorldHud);
  });
  document.getElementById('btn-tower')?.addEventListener('click', () => {
    AudioEngine.playClick();
    closeDrawer();
    openTowerModal(save, startTowerFloor, refreshWorldHud);
  });
  document.getElementById('btn-codex')?.addEventListener('click', () => {
    AudioEngine.playClick();
    closeDrawer();
    openCodexAndAchievementModal(save, refreshWorldHud);
  });
  document.getElementById('btn-bag')?.addEventListener('click', () => {
    AudioEngine.playClick();
    closeDrawer();
    openCharacterModal(save, refreshWorldHud, 'bag');
  });
  document.getElementById('btn-breakthrough')?.addEventListener('click', () => {
    AudioEngine.playClick();
    closeDrawer();
    openBreakthroughModal(save, refreshWorldHud, startTribulation);
  });
  document.getElementById('btn-center')?.addEventListener('click', () => {
    AudioEngine.playClick();
    mapView?.centerOnCurrent();
  });
  document.getElementById('btn-global-map')?.addEventListener('click', () => {
    AudioEngine.playClick();
    openGlobalMapModal(save, (node, action) => {
      selectedNode = node;
      if (action === 'teleport' && node.id !== save.currentNodeId) {
        save.currentNodeId = node.id;
        mapView?.updateSave(save, true);
        mapView?.focusNode(node.id);
        SaveManager.save(save);
        showToast(`已传送至【${node.name}】`);
      } else if (action === 'travel' && node.id !== save.currentNodeId) {
        const curNode = save.mapNodes.find((n) => n.id === save.currentNodeId) || save.mapNodes[0];
        const dist = Math.hypot(node.x - curNode.x, node.y - curNode.y);
        const travelDays = Math.max(1, Math.min(15, Math.round(dist / 130)));
        save.currentNodeId = node.id;
        const msg = advanceDays(save, travelDays);
        mapView?.updateSave(save);
        mapView?.focusNode(node.id);
        showToast(`御剑抵达【${node.name}】`);
        if (msg) showToast(msg, 3600);
        const ambusher = checkEnemyAmbush(save);
        if (ambusher) {
          showToast(`仇敌【${ambusher.name}】半路拦杀寻仇！`, 3000);
          startNpcDuel(ambusher, true);
          return;
        }
      } else {
        mapView?.focusNode(node.id);
      }
      refreshWorldHud();
    });
  });
  document.getElementById('btn-settings')?.addEventListener('click', () => {
    AudioEngine.playClick();
    openSettingsModal(save, renderTitleScreen, (imported) => {
      currentSave = imported;
      renderWorldScreen();
    });
  });

  refreshWorldHud();
}

// ==========================================
// 3. 横屏即时弹幕战斗界面
// ==========================================
function startCombat(config: CombatConfig): void {
  if (!currentSave) return;
  cleanupViews();
  const save = currentSave;

  const atkName = save.equipped.attack?.name || '武技';
  const spName = save.equipped.special?.name || '绝技';
  const moName = save.equipped.motion?.name || '身法';
  const ultName = save.equipped.ultimate?.name || '神通';

  app.innerHTML = `
    <div class="screen">
      <canvas class="combat-canvas" id="combat-canvas"></canvas>

      <div class="hud-top">
        <div class="hud-group">
          <div class="hud-card" id="combat-player-hud"></div>
        </div>
        <div class="hud-group">
          <span class="hud-card" id="combat-wave-text" style="font-size:12px;font-weight:700;">${config.title}</span>
          <button class="ink-btn primary" id="btn-next-stage" style="display:none;box-shadow:0 0 12px rgba(45,227,126,0.75);">进入下一关 →</button>
          <button class="ink-btn jade" id="btn-switch-art" style="display:none;">切宝</button>
          ${
            save.equippedDomain
              ? `<button class="ink-btn primary" id="btn-domain">法则领域</button>`
              : ''
          }
          <button class="ink-btn" id="btn-auto-atk">自动普攻: 关</button>
          <button class="ink-btn ghost" id="btn-retreat">撤退</button>
        </div>
      </div>

      <div class="combat-boss-bar" id="combat-boss-bar" style="display:none;">
        <div class="b-title">
          <span id="boss-name"></span>
          <span id="boss-hp-num"></span>
        </div>
        <div class="b-track"><div class="b-fill" id="boss-hp-fill" style="width:100%;"></div></div>
      </div>

      <div class="combat-controls">
        <div class="skill-pad">
          <div class="potion-bar">
            <button class="potion-btn" id="btn-hp-pill">血丹<span class="p-cnt" id="cnt-hp-pill">0</span></button>
            <button class="potion-btn" id="btn-mp-pill">蓝丹<span class="p-cnt" id="cnt-mp-pill">0</span></button>
          </div>
          <button class="skill-btn ultimate" id="btn-ult">
            ${save.equipped.ultimate ? skillArt(save.equipped.ultimate.school) : ''}
            <span>${ultName.slice(0, 4)}</span>
            <span class="s-sub" id="ult-sub">0/8</span>
            <div class="cd-mask" id="cd-ult" style="display:none;"></div>
          </button>
          <button class="skill-btn motion" id="btn-motion">
            ${save.equipped.motion ? skillArt(save.equipped.motion.school) : ''}
            <span>${moName.slice(0, 3)}</span>
            <span class="s-sub">身法</span>
            <div class="cd-mask" id="cd-motion" style="display:none;"></div>
          </button>
          <button class="skill-btn special" id="btn-special">
            ${save.equipped.special ? skillArt(save.equipped.special.school) : ''}
            <span>${spName.slice(0, 3)}</span>
            <span class="s-sub">绝技</span>
            <div class="cd-mask" id="cd-special" style="display:none;"></div>
          </button>
          <button class="skill-btn attack" id="btn-attack">
            ${save.equipped.attack ? skillArt(save.equipped.attack.school) : ''}
            <span>${atkName.slice(0, 3)}</span>
            <span class="s-sub">按住连发</span>
          </button>
        </div>
      </div>
    </div>
  `;

  const canvas = document.getElementById('combat-canvas') as HTMLCanvasElement;
  const pHud = document.getElementById('combat-player-hud')!;
  const waveEl = document.getElementById('combat-wave-text')!;
  const bossBar = document.getElementById('combat-boss-bar')!;
  const bossNameEl = document.getElementById('boss-name')!;
  const bossHpNumEl = document.getElementById('boss-hp-num')!;
  const bossHpFillEl = document.getElementById('boss-hp-fill')!;

  const cdSp = document.getElementById('cd-special')!;
  const cdMo = document.getElementById('cd-motion')!;
  const cdUlt = document.getElementById('cd-ult')!;
  const ultSub = document.getElementById('ult-sub')!;
  const btnUlt = document.getElementById('btn-ult')!;
  const cntHp = document.getElementById('cnt-hp-pill')!;
  const cntMp = document.getElementById('cnt-mp-pill')!;
  const btnAuto = document.getElementById('btn-auto-atk')!;
  const btnDomain = document.getElementById('btn-domain') as HTMLButtonElement | null;
  const btnSwitchArt = document.getElementById('btn-switch-art') as HTMLButtonElement | null;
  const btnNextStage = document.getElementById('btn-next-stage') as HTMLButtonElement | null;

  const heroSchool = save.equipped.attack?.school || 'sword';
  const onHudUpdate = (hud: CombatHudSnapshot) => {
    pHud.innerHTML = `
      <div class="hud-hero-row">
        ${portrait(heroSchool, '男', 36)}
        <div>
          <div class="bar-wrap" style="margin:0;">
            <span>体</span>
            <div class="bar-track" style="width:110px;"><div class="bar-fill bar-hp" style="width:${Math.round((hud.hp / hud.maxHp) * 100)}%"></div></div>
            <span>${hud.hp}/${hud.maxHp}${hud.shield > 0 ? ` <b style="color:var(--gold);">盾+${hud.shield}</b>` : ''}</span>
          </div>
          <div class="bar-wrap">
            <span>灵</span>
            <div class="bar-track" style="width:110px;"><div class="bar-fill bar-mp" style="width:${Math.round((hud.mp / hud.maxMp) * 100)}%"></div></div>
            <span>${hud.mp}/${hud.maxMp}</span>
          </div>
        </div>
      </div>
    `;
    if (btnSwitchArt) {
      if (hud.activeArtifactName) {
        btnSwitchArt.style.display = 'inline-block';
        btnSwitchArt.textContent = hud.canSwitchArtifact
          ? `切宝·${hud.activeArtifactName}`
          : `宝·${hud.activeArtifactName}`;
        btnSwitchArt.disabled = !hud.canSwitchArtifact;
      } else {
        btnSwitchArt.style.display = 'none';
      }
    }
    if (btnDomain) {
      btnDomain.disabled = hud.cdDomain > 0;
      btnDomain.textContent = hud.domainActive
        ? `${hud.domainName?.slice(0, 4)}·开启中`
        : hud.cdDomain > 0
        ? `领域 ${hud.cdDomain.toFixed(0)}s`
        : `${hud.domainName?.slice(0, 4) || '法则领域'}`;
    }
    waveEl.textContent = hud.waveText;
    waveEl.closest('.hud-top')?.classList.toggle('has-boss', Boolean(hud.bossName && hud.bossMaxHp));
    if (btnNextStage) {
      btnNextStage.style.display = hud.portalReady ? 'inline-flex' : 'none';
      if (hud.portalLabel) btnNextStage.textContent = `✦ ${hud.portalLabel}`;
    }
    cntHp.textContent = String(hud.hpPills);
    cntMp.textContent = String(hud.mpPills);
    btnAuto.textContent = hud.autoAttack ? '自动普攻: 开' : '自动普攻: 关';

    if (hud.bossName && hud.bossMaxHp) {
      bossBar.style.display = 'block';
      bossNameEl.textContent = `${hud.bossName} · ${hud.bossTitle || ''}`;
      bossHpNumEl.textContent = `${hud.bossHp}/${hud.bossMaxHp}`;
      bossHpFillEl.style.width = `${Math.round(((hud.bossHp || 0) / hud.bossMaxHp) * 100)}%`;
    } else {
      bossBar.style.display = 'none';
    }

    cdSp.style.display = hud.cdSpecial > 0 ? 'flex' : 'none';
    cdSp.textContent = hud.cdSpecial.toFixed(1);
    cdMo.style.display = hud.cdMotion > 0 ? 'flex' : 'none';
    cdMo.textContent = hud.cdMotion.toFixed(1);
    cdUlt.style.display = hud.cdUltimate > 0 ? 'flex' : 'none';
    cdUlt.textContent = hud.cdUltimate.toFixed(1);
    ultSub.textContent = hud.ultReady ? '可释放' : `${hud.ultCharge}/${hud.ultNeed}`;
    btnUlt.classList.toggle('ready', hud.ultReady);
  };

  const onFinish = (res: CombatResult) => {
    if (res.usedHpPills > 0) addMaterial(save, 'pill_hp_1', -res.usedHpPills);
    if (res.usedMpPills > 0) addMaterial(save, 'pill_mp_1', -res.usedMpPills);

    save.hpRatio = res.victory ? Math.max(0.2, res.hpRatio) : 0.25;
    save.mpRatio = res.victory ? Math.max(0.2, res.mpRatio) : 0.3;

    const expActual = gainExp(save, res.expGained);
    const goldActual = gainGold(save, res.goldGained);
    const matLines: string[] = [];
    for (const dm of res.droppedMaterials) {
      addMaterial(save, dm.id, dm.count);
      matLines.push(`${MATERIALS[dm.id]?.name || dm.id} ×${dm.count}`);
    }
    if (res.droppedSkill) {
      save.skillBag.unshift(res.droppedSkill);
    }

    // 自动点亮山海经 Boss 图鉴
    if (res.defeatedBossIds && res.defeatedBossIds.length > 0) {
      save.defeatedBosses = save.defeatedBosses || [];
      for (const bid of res.defeatedBossIds) {
        if (!save.defeatedBosses.includes(bid)) save.defeatedBosses.push(bid);
      }
    }

    let socialNote = '';
    if (res.victory) {
      if (config.tribulation) {
        const trib = config.tribulation;
        SaveManager.save(save);
        renderWorldScreen();
        openDestinyPickerModal(save, trib.qualityLabel, trib.bonusPct, () => renderWorldScreen());
        return;
      } else if (config.sectWar) {
        save.conqueredSects = save.conqueredSects || [];
        if (!save.conqueredSects.includes(config.sectWar.targetSectId)) {
          save.conqueredSects.push(config.sectWar.targetSectId);
          save.immortalJade = (save.immortalJade || 0) + 320;
          socialNote = `宗门大战大捷！【${config.sectWar.targetSectName}】已正式臣服纳贡！首胜奖 320 仙缘玉！`;
          addLog(save, socialNote);
        }
      } else if (config.towerFloor) {
        const fl = config.towerFloor;
        if (fl > (save.towerFloor || 0)) {
          save.towerFloor = fl;
          const isMs = fl % 5 === 0;
          const jadeReward = isMs ? 640 : 160;
          save.immortalJade = (save.immortalJade || 0) + jadeReward;
          if (isMs) addMaterial(save, 'mat_heaven_dew', 1);
          socialNote = `首通镇妖仙塔第 ${fl} 层！获赏 ${jadeReward} 仙缘玉${isMs ? ' + 天道玄露 ×1' : ''}！`;
          addLog(save, socialNote);
        }
      } else if (config.duelNpc) {
        const npc = save.npcs?.find((n) => n.id === config.duelNpc!.id);
        if (npc) {
          if (config.duelNpc.seizeRank && save.sect) {
            const targetRank = config.duelNpc.seizeRank;
            save.sect.rank = targetRank;
            if (targetRank === 'master') {
              npc.sectRank = 'elder';
              npc.title = npc.title.replace('宗主', '太上长老');
            } else {
              npc.sectRank = 'core';
              npc.title = npc.title.replace('长老', '真传');
            }
            const label = SECT_RANK_INFO[targetRank].name;
            socialNote = `宗门大比力压【${npc.name}】！你当场夺得【${label}】之位，威震全宗！`;
            addLog(save, socialNote);
          } else if (config.duelNpc.lethal) {
            npc.alive = false;
            const lootGold = npc.gold;
            save.gold += lootGold;
            addMaterial(save, 'herb_xingchen', 1);
            const avengers = triggerRevengeOnKill(save, npc);
            socialNote = `你斩杀了【${npc.name}】，搜刮储物袋获得 ${lootGold} 灵石与星辰紫芝 ×1！${
              avengers.length > 0 ? `（警告：${avengers.join('、')}已对你立下血仇！）` : ''
            }`;
            addLog(save, socialNote);
          } else {
            npc.affinity = Math.min(100, npc.affinity + 12);
            socialNote = `以武会友！你击败了【${npc.name}】，对方心悦诚服，好感 +12！`;
            addLog(save, socialNote);
          }
        }
      } else {
        const doneTasks = progressSectHuntTasks(save);
        if (doneTasks > 0) {
          socialNote = `已自动完成宗门除魔悬赏，宗门贡献已入账！`;
        }
      }
    }

    if (res.victory && config.rift) socialNote = rewardRift(save,config.rift,res.droppedGear);
    if (res.seals) save.seals=(save.seals??3)+res.seals;
    const loot = collectGear(save,res.droppedGear);
    res.droppedGear=loot.kept;
    if (res.victory && res.droppedGems.length > 0) {
      for (const gm of res.droppedGems) {
        addGem(save, gm.color, gm.tier, 1);
      }
    }

    const gearLinesHtml =
      res.victory && res.droppedGear.length > 0
        ? `<div style="margin:6px 0;padding:7px 9px;background:rgba(31,29,26,0.06);border-radius:5px;">
            <div style="font-size:12px;font-weight:700;margin-bottom:4px;">⚔ 仙装战利品 (${res.droppedGear.length}件，已入行囊)：</div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${res.droppedGear
                .map((g) => {
                  const q = EQUIP_QUALITY_META[g.quality];
                  return `<span class="tag-pill" style="border-color:${q.color};color:${q.color};font-weight:700;">[${q.name}] ${g.name}</span>`;
                })
                .join('')}
            </div>
          </div>`
        : '';

    const gemLinesHtml =
      res.victory && res.droppedGems.length > 0
        ? `<div style="margin:6px 0;font-size:12px;font-weight:700;">
            ◆ 宝石掉落：${res.droppedGems
              .map((gm) => {
                const def = GEM_DEFS[gm.color];
                return `<span style="color:${def.hex};margin-right:6px;">${gemArt(gm.color)}${GEM_TIER_NAMES[gm.tier]}·${def.name.slice(0, 2)}</span>`;
              })
              .join('')}
          </div>`
        : '';

    const monthMsg = advanceDays(save, 2);
    addLog(
      save,
      `${config.title}${res.victory ? '大获全胜' : '重伤撤退'}：修为 +${expActual}，灵石 +${goldActual}${
        res.droppedGear.length > 0 ? `，爆出仙装 ×${res.droppedGear.length}` : ''
      }${res.droppedSkill ? `，获功法【${res.droppedSkill.name}】` : ''}。`
    );
    SaveManager.save(save);

    const diffName = DIFFICULTY_TIERS[res.difficultyLevel]?.name || '凡尘';
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-panel" style="max-width:520px;">
        <div class="modal-header">
          <h2>${res.victory ? '✦ 凯旋而归 ✦' : '重伤暂避'}</h2>
        </div>
        <div class="modal-body">
          <p style="font-size:14px;margin-top:0;">
            ${res.victory ? '道友仙法纵横，此战大获全胜！' : '敌势凶猛，你施展保命身法撤回大地图，建议前往客栈休整。'}
          </p>
          <div class="stat-strip" style="margin-bottom:10px;">
            <span>难度 <b>${diffName}</b></span>
            <span>修为 <b>+${expActual}</b></span>
            <span>灵石 <b>+${goldActual}</b></span>
            ${res.maxCombo >= 5 ? `<span>最高连杀 <b>🔥${res.maxCombo}</b></span>` : ''}
          </div>
          <div class="stat-strip">
            <span>耗时 ${res.duration.toFixed(1)} 秒</span><span>击杀 ${res.kills}</span>
            <span>有效伤害 ${Math.round(res.damage)}</span><span>秒伤 ${Math.round(res.damage/res.duration)}</span>
            <span>单次最高 ${Math.round(res.peak)}</span>
            <span>每分钟 · 修为 ${Math.round(60*expActual/res.duration)} / 灵石 ${Math.round(60*goldActual/res.duration)} / 装备 ${(60*(loot.count+loot.kept.length)/res.duration).toFixed(1)}</span>
            ${loot.count?`<span>自动分解 ${loot.count} 件 · 玄铁 +${loot.iron}</span>`:''}
            ${res.seals?`<span>太虚令 +${res.seals}</span>`:''}
            ${config.rift?.limit && res.duration>=config.rift.limit?'<span>幻境超时</span>':''}
          </div>
          ${socialNote ? `<p style="font-size:13px;color:var(--vermilion);font-weight:700;">${socialNote}</p>` : ''}
          ${gearLinesHtml}
          ${gemLinesHtml}
          ${
            matLines.length > 0
              ? `<p style="font-size:12.5px;color:var(--jade);font-weight:700;">天材地宝/灵草掉落：${matLines.join('、')}</p>`
              : ''
          }
          ${
            res.droppedSkill
              ? `<p style="font-size:12.5px;color:var(--vermilion);font-weight:700;">秘籍掉落：【${RARITY_LABEL[res.droppedSkill.rarity]}】${res.droppedSkill.name}（已入行囊）</p>`
              : ''
          }
          ${monthMsg ? `<p style="font-size:12px;color:var(--ink-soft);">${monthMsg}</p>` : ''}
          <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;">
            ${
              res.victory && (res.droppedGear.length > 0 || res.droppedGems.length > 0)
                ? `<button class="ink-btn jade" id="btn-combat-gear">⚔ 立即查看仙装</button>`
                : ''
            }
            <button class="ink-btn primary" id="btn-combat-back">返回八荒大地图</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    document.getElementById('btn-combat-gear')?.addEventListener('click', () => {
      AudioEngine.playClick();
      backdrop.remove();
      renderWorldScreen();
      openEquipmentModal(save, () => renderWorldScreen());
    });
    document.getElementById('btn-combat-back')?.addEventListener('click', () => {
      AudioEngine.playClick();
      backdrop.remove();
      renderWorldScreen();
    });
  };

  combatEngine = new CombatEngine(canvas, save, config, onHudUpdate, onFinish);

  const btnAtk = document.getElementById('btn-attack')!;
  btnAtk.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    AudioEngine.unlock();
    btnAtk.classList.add('pressed');
    combatEngine?.setHoldingAttack(true);
  });
  const endAtk = () => {
    btnAtk.classList.remove('pressed');
    combatEngine?.setHoldingAttack(false);
  };
  btnAtk.addEventListener('pointerup', endAtk);
  btnAtk.addEventListener('pointercancel', endAtk);
  btnAtk.addEventListener('pointerleave', endAtk);

  document.getElementById('btn-special')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    AudioEngine.unlock();
    combatEngine?.triggerSpecial();
  });
  document.getElementById('btn-motion')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    AudioEngine.unlock();
    combatEngine?.triggerMotion();
  });
  btnUlt.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    AudioEngine.unlock();
    combatEngine?.triggerUltimate();
  });
  document.getElementById('btn-hp-pill')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    combatEngine?.useHpPill();
  });
  document.getElementById('btn-mp-pill')?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    combatEngine?.useMpPill();
  });
  btnAuto.addEventListener('click', () => {
    AudioEngine.playClick();
    combatEngine?.toggleAutoAttack();
  });
  btnDomain?.addEventListener('click', () => {
    AudioEngine.unlock();
    combatEngine?.triggerDomain();
  });
  btnSwitchArt?.addEventListener('click', () => {
    AudioEngine.unlock();
    combatEngine?.switchArtifact();
  });
  btnNextStage?.addEventListener('click', () => {
    AudioEngine.unlock();
    combatEngine?.enterNextStage();
  });
  document.getElementById('btn-retreat')?.addEventListener('click', () => {
    combatEngine?.retreat();
  });
}

PwaManager.init();
void preloadGameAssets(renderTitleScreen);
