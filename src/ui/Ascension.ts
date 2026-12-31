import { showToast } from './Toast';
import { drawActor } from '../art/Actors';
import { getRealmDisplayName } from '../core/GameState';
import type { SaveData } from '../types/game';

const TAU = Math.PI * 2;
const themes = ['引气入体', '道基初成', '灵气结晶', '金丹凝成', '灵台澄明', '元婴出窍',
  '元神归一', '大道初明', '羽化凌霄', '飞升登仙'];

function halo(ctx: CanvasRenderingContext2D, r: number, t: number) {
  ctx.save();
  ctx.rotate(t * 0.34);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#ffe7a4';
  for (const size of [1, 0.96, 0.82]) {
    ctx.beginPath();
    ctx.arc(0, 0, r * size, 0, TAU);
    ctx.stroke();
  }
  for (let i = 0; i < 48; i++) {
    ctx.rotate(TAU / 48);
    ctx.beginPath();
    ctx.moveTo(r * 0.96, 0);
    ctx.lineTo(r * (i % 4 ? 0.91 : 0.82), 0);
    ctx.stroke();
    if (!(i % 4)) {
      ctx.beginPath();
      ctx.moveTo(r * 0.82, 0);
      ctx.quadraticCurveTo(r * 0.5, r * 0.33, 0, 0);
      ctx.quadraticCurveTo(r * 0.5, -r * 0.33, r * 0.82, 0);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Presentation only. The underlying breakthrough and destiny choice own all save mutations.
export function playAscension(save: SaveData, quality?: string) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return showToast('突破成功 · ' + getRealmDisplayName(save));
  const dialog = document.createElement('dialog');
  dialog.className = 'ascension';
  dialog.setAttribute('aria-label', '突破成功');
  dialog.innerHTML = `
    <canvas aria-hidden="true"></canvas>
    <div class="ascension-title">
      <small>${quality ? quality + ' · ' + themes[save.realmIndex] : '灵台澄澈 · 小境精进'}</small>
      <strong>${getRealmDisplayName(save)}</strong>
    </div>
    <button type="button">跳过</button>`;
  document.body.appendChild(dialog);
  dialog.showModal();
  const canvas = dialog.querySelector('canvas')!;
  const ctx = canvas.getContext('2d')!;
  const start = performance.now();
  const duration = quality ? 3200 : 1500;
  const school = save.equipped.attack?.school || 'sword';
  function drawFigure(height: number, time: number) {
    drawActor(ctx, { school, gear: save.equippedGear ?? {} }, height, time);
  }
  let raf = 0;
  function finish() {
    cancelAnimationFrame(raf);
    dialog.close();
    dialog.remove();
  }
  dialog.querySelector('button')!.onclick = finish;
  dialog.oncancel = finish;

  function animate(now: number) {
    const t = Math.max(0, (now - start) / duration);
    if (t >= 1 || !dialog.isConnected) return finish();
    const w = dialog.clientWidth, h = dialog.clientHeight;
    const dpr = Math.min(2, devicePixelRatio);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.translate(w / 2, h * 0.47);
    const unit = Math.min(1.3, h / 640);
    ctx.scale(unit, unit);
    const charge = Math.min(1, t / 0.42);
    const rise = Math.min(1, Math.max(0, (t - 0.38) * 3));
    ctx.globalAlpha = Math.min(1, t * 8);
    ctx.shadowColor = '#ffc44e';
    ctx.shadowBlur = 7;
    halo(ctx, 102 + 54 * charge, t * 3);
    ctx.shadowBlur = 0;
    for (let i = 0; i < 94; i++) {
      const a = i * 2.4 + t * (1 + i % 4);
      const r = 24 + (i * 37 % 260) * (1 - charge + rise);
      ctx.fillStyle = i % 3 ? '#fff4c4' : '#ffc665';
      ctx.fillRect(Math.cos(a) * r, Math.sin(a) * r, 1 + i % 3, 1 + i % 3);
    }
    if (quality && t > 0.12 && t < 0.4) {
      ctx.strokeStyle = '#c7ebff';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#76ccff';
      ctx.shadowBlur = 14;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * 200, -320);
        for (let j = 1; j <= 16; j++) {
          const bend = Math.sin(Math.floor(t * 20) + j * 19.4) * 32;
          ctx.lineTo(side * (200 - j * 12 + bend), -320 + j * 20);
        }
        ctx.stroke();
      }
    }
    ctx.shadowColor = '#fff9c0';
    ctx.shadowBlur = 12;
    ctx.save();
    ctx.translate(0, 124 - 44 * rise);
    drawFigure(205, t);
    ctx.restore();
    if (quality && save.realmIndex === 5 && rise > 0) {
      ctx.save();
      ctx.globalAlpha = rise * 0.85;
      ctx.translate(0, -70 - rise * 74);
      drawFigure(70, t);
      ctx.restore();
    }
    const radius = 5 + 19 * charge + 65 * Math.sin(Math.PI * rise);
    ctx.globalAlpha = charge * (1 - rise * (quality && save.realmIndex === 3 ? 0.12 : 1));
    const core = ctx.createRadialGradient(0, -8, 0, 0, -8, radius);
    core.addColorStop(0, '#fffef5');
    core.addColorStop(0.4, '#ffd25b');
    core.addColorStop(1, '#ffba2500');
    ctx.fillStyle = core;
    ctx.fillRect(-radius, -8 - radius, 2 * radius, 2 * radius);
    dialog.style.opacity = String(Math.min(1, (1 - t) * 10));
    raf = requestAnimationFrame(animate);
  }
  raf = requestAnimationFrame(animate);
}
