import { schools } from './Atlas';
import type { ElementSchool } from '../types/game';

const atlas = new Image();
atlas.src = new URL('./spells.webp', import.meta.url).href;
const colors: Record<ElementSchool, string> = {
  sword: '#16786d', blade: '#b8202b', spear: '#c38110', fist: '#dc7319',
  palm: '#d9971c', finger: '#d43786', fire: '#ec5219', water: '#288bd2',
  thunder: '#8654dc', wind: '#35ad91', wood: '#4b9135', earth: '#9a5b27',
};
const TAU = Math.PI * 2;

function icon(ctx: CanvasRenderingContext2D, school: ElementSchool, size: number, offset = 0) {
  const i = schools[school];
  if (!atlas.naturalWidth || i === undefined) return;
  const cell = atlas.naturalWidth / 4;
  ctx.drawImage(atlas, i % 4 * cell, Math.floor(i / 4) * cell, cell, cell,
    -size / 2 + offset, -size / 2, size, size);
}

// The bright leading edge sits on the projectile, with the painted tail behind it.
export function drawSpell(ctx: CanvasRenderingContext2D, school: ElementSchool, angle: number,
                          radius: number, time: number, vortex: boolean): boolean {
  if (!atlas.naturalWidth || schools[school] === undefined) return false;
  const size = Math.max(38, radius * (vortex ? 2.8 : school === 'blade' ? 3.2 : 4.1));
  ctx.rotate(vortex ? Math.sin(time * 11) * 0.13 : angle);
  if (!vortex) {
    ctx.beginPath();
    ctx.moveTo(-size * 0.85, 0);
    ctx.quadraticCurveTo(-size * 0.5, -radius * 0.35, 0, 0);
    ctx.quadraticCurveTo(-size * 0.5, radius * 0.35, -size * 0.85, 0);
    ctx.fillStyle = colors[school] + '85';
    ctx.fill();
  }
  icon(ctx, school, size, vortex ? 0 : -size * 0.24);
  return true;
}

export function drawMandala(ctx: CanvasRenderingContext2D, school: ElementSchool, x: number, y: number,
                             radius: number, time: number, opacity: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.6);
  ctx.globalAlpha = opacity;
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = colors[school];
  for (const scale of [1, 0.95, 0.78]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius * scale, 0, TAU);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    ctx.rotate(TAU / 12);
    ctx.beginPath();
    ctx.moveTo(radius * 0.78, 0);
    ctx.lineTo(radius * 0.91, radius * 0.06);
    ctx.lineTo(radius, 0);
    ctx.lineTo(radius * 0.91, -radius * 0.06);
    ctx.closePath();
    ctx.fillStyle = '#fff3cc';
    ctx.fill();
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.save();
      ctx.translate(radius * 0.87, 0);
      ctx.rotate(Math.PI / 2);
      icon(ctx, school, radius * 0.43);
      ctx.restore();
    }
  }
  ctx.restore();
}

export class SpellEffects {
  private sparks: { x: number; y: number; school: ElementSchool; start: number; cast: boolean }[] = [];

  add(x: number, y: number, school: ElementSchool, start: number, cast = false) {
    if (this.sparks.length >= 56) this.sparks.shift();
    this.sparks.push({ x, y, school, start, cast });
  }

  draw(ctx: CanvasRenderingContext2D, time: number) {
    ctx.save();
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      const t = (time - s.start) / (s.cast ? 0.46 : 0.2);
      if (t >= 1) {
        this.sparks.splice(i, 1);
        continue;
      }
      const spread = 1 - (1 - t) ** 3;
      if (s.cast) {
        drawMandala(ctx, s.school, s.x, s.y, 28 + spread * 72, t, 1 - t);
        continue;
      }
      ctx.globalAlpha = 1 - t;
      ctx.beginPath();
      for (let j = 0; j < 8; j++) {
        const a = j * TAU / 8 + s.start;
        const r = spread * (j % 2 ? 23 : 36);
        ctx.moveTo(s.x + Math.cos(a) * r * t, s.y + Math.sin(a) * r * t);
        ctx.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r);
      }
      ctx.lineWidth = 3;
      ctx.strokeStyle = colors[s.school];
      ctx.stroke();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#fffce1';
      ctx.stroke();
    }
    ctx.restore();
  }
}
