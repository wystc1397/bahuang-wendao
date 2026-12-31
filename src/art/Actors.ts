import { frontierSprites, wildSprites } from '../data/frontier';
import { drawOutfit, type Gear } from './Outfit';
import { beasts, schools } from './Atlas';
import type { ElementSchool } from '../types/game';

export interface Cultivator {
  school: ElementSchool;
  gear?: Gear;
  gender?: '男' | '女';
}
export type Actor = Cultivator | string;
export const DEATH_TIME = 0.64;

function sheet(src: URL, columns: number, rows: number) {
  const image = new Image();
  image.src = src.href;
  return { image, columns, rows };
}

const men = sheet(new URL('./actors/men.webp', import.meta.url), 6, 4);
const women = sheet(new URL('./actors/women.webp', import.meta.url), 6, 4);
const run = sheet(new URL('./actors/run.webp', import.meta.url), 6, 4);
const stride = sheet(new URL('./actors/stride.webp', import.meta.url), 6, 4);
const wild = sheet(new URL('./wild.webp', import.meta.url), 4, 16);
const frontier = sheet(new URL('./frontier.webp', import.meta.url), 3, 4);
const mobs = sheet(new URL('./actors/mobs.webp', import.meta.url), 3, 3);
const leap = sheet(new URL('./actors/leap.webp', import.meta.url), 3, 3);
const prowl = sheet(new URL('./actors/prowl.webp', import.meta.url), 3, 3);
const march = sheet(new URL('./actors/march.webp', import.meta.url), 5, 4);
const lords = sheet(new URL('./actors/lords.webp', import.meta.url), 5, 4);
const assault = sheet(new URL('./actors/assault.webp', import.meta.url), 5, 4);
const places = sheet(new URL('./actors/places.webp', import.meta.url), 3, 3);

// All cells are aligned at the feet. The contact point stays fixed across poses.
function frame(ctx: CanvasRenderingContext2D, atlas: typeof men, index: number, height: number) {
  const { image, columns, rows } = atlas;
  if (!image.naturalWidth || index < 0) return false;
  const w = image.naturalWidth / columns;
  const h = image.naturalHeight / rows;
  const width = height * w / h;
  ctx.drawImage(image, (index % columns) * w, Math.floor(index / columns) * h, w, h,
    -width / 2, -height, width, height);
  return true;
}

export function landmark(ctx: CanvasRenderingContext2D, index: number, size: number) {
  return frame(ctx, places, index, size);
}

export class Motion {
  phase = 0;
  moving = false;
  facing = 1;
  strike = 0;
  angle = 0;

  move(dx: number, dy: number, dt: number) {
    const distance = Math.hypot(dx, dy);
    this.moving = distance > 0.01;
    this.phase += Math.min(distance / 9, dt * 21);
    this.strike = Math.max(0, this.strike - dt);
    if (!this.strike && Math.abs(dx) > 0.01) this.facing = Math.sign(dx);
  }

  attack(angle: number) {
    this.angle = angle;
    this.strike = 0.28;
    if (Math.abs(Math.cos(angle)) > 0.04) this.facing = Math.sign(Math.cos(angle));
  }
}

function pose(ctx: CanvasRenderingContext2D, actor: Actor, height: number, motion?: Motion) {
  const striking = !!motion?.strike;
  if (typeof actor === 'string') {
    const local = frontierSprites.indexOf(actor);
    const extra = wildSprites.indexOf(actor);
    if (local >= 0 || extra >= 0) {
      if (striking) ctx.rotate(0.14);
      else if (motion?.moving) ctx.rotate(Math.sin(motion.phase) * 0.055);
      return local >= 0 ? frame(ctx, frontier, local, height) : frame(ctx, wild, extra, height);
    }
    const id = beasts.indexOf(actor);
    const boss = id >= 9;
    const index = boss ? id - 9 : id;
    const action = boss ? assault : leap;
    if (striking && frame(ctx, action, index, height)) return true;
    if (motion?.moving && Math.sin(motion.phase) < 0 &&
        frame(ctx, boss ? march : prowl, index, height)) return true;
    return frame(ctx, boss ? lords : mobs, index, height);
  }
  if (actor.gear && drawOutfit(ctx, actor.gear, height, motion)) return true;
  const female = actor.gender === '女';
  const index = (schools[actor.school] ?? 0) * 2;
  if (motion?.moving && !striking &&
      frame(ctx, female ? stride : run, index + Number(Math.sin(motion.phase) < 0), height)) return true;
  return frame(ctx, female ? women : men, index + Number(striking), height);
}

// Local origin is the foot anchor. Animations never move the actual hitbox.
export function drawActor(ctx: CanvasRenderingContext2D, actor: Actor, height: number, time: number,
                          motion?: Motion, flash = false, death = 0): boolean {
  const phase = motion?.phase ?? 0;
  const strike = !death && motion?.strike ? Math.sin(Math.PI * motion.strike / 0.28) : 0;
  const moving = motion?.moving && !death;
  const flying = typeof actor === 'string' && /bat|ghost|ming|ray|falcon|owl|moth|vulture|hornet|cicada|heron|crane|jelly|peacock|kunpeng|bifang|yinglong/.test(actor);
  const lift = flying ? 4 + 3 * Math.sin(time * 5 + phase / 4)
    : moving ? Math.abs(Math.sin(phase)) * height * 0.08 : 0;
  ctx.save();
  ctx.globalAlpha *= 1 - death;
  ctx.fillStyle = '#241b1760';
  ctx.beginPath();
  ctx.ellipse(0, 0, height * 0.31, height * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  if (death) {
    // Dissolve into rising sparks, clearing from the feet up.
    for (let i = 0; i < 16; i++) {
      const x = Math.sin(i * 42) * (0.22 + death * 0.22) * height;
      const y = -(death + (i % 5) * 0.06) * height;
      ctx.fillStyle = i % 2 ? '#fff8c2' : '#ba7029';
      ctx.fillRect(x, y, 2, 4);
    }
    ctx.beginPath();
    ctx.rect(-height, -height * 1.5, height * 2, height * (1.5 - death));
    ctx.clip();
  }
  if (strike && motion) {
    ctx.save();
    ctx.translate(0, -height * 0.42);
    ctx.rotate(motion.angle);
    ctx.strokeStyle = typeof actor === 'string' ? '#ff963d' : '#ffefab';
    ctx.lineWidth = 3 * strike;
    ctx.beginPath();
    ctx.arc(0, 0, height * (0.45 + 0.15 * strike), -1.1, 1.1);
    ctx.stroke();
    ctx.restore();
    ctx.translate(Math.cos(motion.angle) * height * 0.12 * strike,
      Math.sin(motion.angle) * height * 0.12 * strike);
  }
  ctx.scale(motion?.facing ?? 1, 1);
  ctx.translate(0, -lift);
  if (flash) ctx.filter = 'brightness(2.4)';
  const drawn = pose(ctx, actor, height, death ? undefined : motion);
  ctx.restore();
  return drawn;
}
