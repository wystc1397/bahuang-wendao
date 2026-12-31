import { events, jewelDefs, jewelPower, realms, rollRift } from '../core/Progression';
import type { CombatConfig } from '../combat/CombatEngine';
import { GEM_COLORS } from '../data/equipment';
import { REALMS } from '../data/realms';
import { FRONTIERS, frontierBoss, frontierPool } from '../data/frontier';
import { beastArt, gemArt } from '../art/Atlas';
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

export function openRiftModal(save: SaveData, start:(config:CombatConfig)=>void, refresh:()=>void) {
  const {backdrop,body}=createModal('太虚幻境 · 道果与星砂',refresh);
  const next=(save.riftFloor??0)+1;
  let tab=0, floor=next;
  function render(){
    const tokens=save.seals??3;
    const dust=save.dust??0;
    const points=save.fruitPoints??0;
    body.innerHTML=`<div class="gear-tabs">
      ${['太虚幻境','传奇宝石','道果'].map((name,i)=>`<button class="ink-btn ${i===tab?'primary':''}" data-rift-tab="${i}">${name}</button>`).join('')}
      <span>太虚令 ${tokens} · 星砂 ${dust} · 道果 ${points}</span></div>`;
    if(tab===0) {
      body.innerHTML+=`<div class="rift-banner"><strong>最高通关 · ${next-1} 层</strong>
        <p>当前境界 · ${REALMS[save.realmIndex].name}　清剿两波妖潮，踏入传送阵挑战守护者。青阵回灵，红阵蚀骨。</p>
        <label>挑战层数 <select data-floor>${Array.from({length:next},(_,i)=>`<option ${floor===next-i?'selected':''}>${next-i}</option>`).join('')}</select></label>
        <button class="ink-btn jade" data-rift="normal" ${tokens?'':'disabled'}>普通 · 1 令</button>
        <button class="ink-btn primary" data-rift="timed" ${tokens?'':'disabled'}>限时 180 秒 · 1 令</button>
      </div>
      <p class="i-desc">初始赠送 3 令。幻境外击败首领必得，精英有概率掉落。入场扣令，失败不退。限时胜利额外获得 3 星砂。</p>
      <p class="i-desc">通关必得太古或更高品质装备、玄铁和未收集的传奇宝石，集齐后改为星砂。第 3 层起可得远古仙器，第 5 层起击败隐藏双王必得混沌神器。</p>
      <div class="forge-grid">${realms.map(([name,rule])=>`<div class="item-card"><b>${name}</b> · ${rule}</div>`).join('')}</div>`;
    } else if(tab===1){
      body.innerHTML+=`<p class="i-desc">幻境通关收集，最多激活 3 颗。每级效力 +0.2，25 / 50 / 100 级额外 +5，最高 150 级。</p>
      <div class="forge-grid">${Object.entries(jewelDefs).map(([key,[name,desc]],i)=>{
        const lv=save.jewels?.[key]??0, active=save.socketed?.includes(key);
        const cost=1+Math.floor(lv/25);
        const value=jewelPower(save,key);
        const effect=key==='gold'?`寻宝 +${(2*value).toFixed(1)}%，移速 +${(value/2).toFixed(1)}%`:
          (key==='kill'?'满连杀 +':key==='life'?'恢复上限的 ':'+')+(key==='time'?value/2:value).toFixed(1)+'%';
        return `<section class="item-card"><b>${gemArt(GEM_COLORS[i%5],24)} ${name} · ${lv?'Lv.'+lv:'未获得'}</b>
          <p>${desc} ${lv?effect:''}</p>
          ${lv?`<button class="ink-btn ${active?'jade':''}" data-jewel="${key}">${active?'已激活 · 卸下':'激活'}</button>
          <button class="ink-btn" data-up="${key}" ${dust<cost||lv>=150?'disabled':''}>${lv>=150?'满级':'升级 · '+cost+' 星砂'}</button>`:''}</section>`;
      }).join('')}</div>`;
    } else {
      body.innerHTML+=`<p class="i-desc">每层幻境首次通关获得 1 道果。最高境界后期修为溢出每满一条再得 1 点，每路上限 50。每路投入 10 点解锁额外能力。</p>
      <p>溢出修为 ${save.fruitXp||0} / ${REALMS[REALMS.length-1].maxExp[2]}　<button class="ink-btn" data-refund>免费重置</button></p>
      <div class="forge-grid">${[['攻伐','攻击 +1%','精英增伤 +15%'],['御守','生命 +1.5%','减伤 +8%'],['神通','灵力 +1%，冷却缩减 +0.2%','雷链概率 +12%'],['造化','寻宝 +2%','修为 +20%']].map(([name,bonus,node],i)=>{
        const lv=save.fruit?.[i]??0;
        return `<section class="item-card"><div class="storage-row"><b>${name} · ${lv}/50</b><button class="ink-btn jade" data-fruit="${i}" ${points&&lv<50?'':'disabled'}>投入 1 点</button></div>每点 ${bonus}<p>${lv>=10?'已解锁':'10 点'} · ${node}</p></section>`;
      }).join('')}</div>`;
    }
  }
  body.onchange=e=>{const el=e.target as HTMLSelectElement;if(el.matches('[data-floor]'))floor=Number(el.value)};
  body.onclick=e=>{
    const button=(e.target as HTMLElement).closest('button');
    if(!button||button.disabled)return;
    const d=button.dataset;
    if(d.riftTab!==undefined)tab=Number(d.riftTab);
    if(d.rift && (save.seals??3)>0 && Number.isInteger(floor) && floor>=1 && floor<=next){
      const rift=rollRift(floor,d.rift==='timed');
      const frontier=Math.floor(Math.random()*FRONTIERS.length);
      const [name,rule]=realms[rift.theme];
      save.seals=(save.seals??3)-1;
      SaveManager.save(save);
      backdrop.remove();
      start({rift,frontier,realmLevel:save.realmIndex,totalStages:2,title:name+' '+floor+'层'});
      showToast([rule,events[rift.event],rift.hidden?'隐世双王降临':''].filter(Boolean).join(' · '),4500);
      return;
    }
    if(d.jewel && save.jewels?.[d.jewel]){
      const list=save.socketed??=[];
      if(list.includes(d.jewel))save.socketed=list.filter(k=>k!==d.jewel);
      else if(list.length<3)list.push(d.jewel);
      else showToast('最多激活三颗，请先卸下一颗');
    }
    if(d.up && save.jewels?.[d.up]){
      const lv=save.jewels[d.up], cost=1+Math.floor(lv/25);
      if(lv<150 && (save.dust??0)>=cost){save.dust=(save.dust??0)-cost;save.jewels[d.up]++}
    }
    if(d.fruit!==undefined && (save.fruitPoints??0)>0){
      const a=save.fruit??=[0,0,0,0], i=Number(d.fruit);
      if(a[i]<50){a[i]++;save.fruitPoints=(save.fruitPoints??0)-1}
    }
    if(d.refund!==undefined){
      save.fruitPoints=(save.fruitPoints??0)+(save.fruit??[]).reduce((a,b)=>a+b,0);
      save.fruit=[0,0,0,0];
    }
    SaveManager.save(save);
    render();
  };
  render();
}
