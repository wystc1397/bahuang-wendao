import { artImage } from './Preloader';
import { robeIndex, setArt, gearArt } from './Atlas';
import type { Motion } from './Actors';
import type { EquipItem, EquipSetId, EquipSlot, SaveData } from '../types/game';

export type Gear = NonNullable<SaveData['equippedGear']>;

const plain = artImage('./initiate.webp');
const robes = artImage('./vestments.webp');
const crowns = artImage('./crowns.webp');
const boots = artImage('./boots.webp');
const weapons = artImage('./weapons.webp');
const images = [plain, robes, crowns, boots, weapons];

const byQuality = { white: 0, blue: 4, yellow: 5, orange: 1, primal: 2, set: 3, ancient: 3, chaos: 5 };
const jewels = ['#58ffcf', '#ff9a27', '#ff294f', '#d471ff', '#6eefff', '#ffdb55'];
function style(item: EquipItem) {
  if (item.setId) return robeIndex(item.setId);
  if (item.slot === 'weapon') {
    const i = ['剑', '刀', '枪', '幡', '杖', '尺'].findIndex(s => item.name.endsWith(s));
    if (i >= 0) return i;
  }
  if (item.slot === 'helm' && item.name.endsWith('战盔')) return 2;
  return byQuality[item.quality];
}

export function itemArt(item: EquipItem, size = 36) {
  if (item.slot === 'armor' && item.setId) return setArt(item.setId, size);
  if (!['weapon', 'helm', 'boots'].includes(item.slot)) return gearArt(item.slot, size);
  return `<span class="art worn-icon ${item.slot}" style="--size:${size}px;--pos:${style(item)*20}%" aria-hidden="true"></span>`;
}

// Anchors in each original pose, normalized to 300 units from hair to soles.
// head x, hand x/y, left/right boot centers, belt x/y, raised hand x/y
const anchors = [
  [164,129,145,141,187,164,108,179,108],
  [171,135,144,148,193,170,108,188,108],
  [162,126,143,140,182,162,107,178,109],
  [163,125,145,139,188,163,110,180,109],
  [156,120,143,134,180,156,109,173,108],
  [165,127,145,140,187,165,108,181,107],
  [155,119,140,116,182,153,105,178,109],
];

function tile(ctx: CanvasRenderingContext2D, img: HTMLImageElement, i: number,
              count: number, x: number, y: number, w: number, h: number) {
  if (!img.naturalWidth) return;
  const sw = img.naturalWidth / count;
  ctx.drawImage(img, i * sw, 0, sw, img.naturalHeight, x, y, w, h);
}

function jewel(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, r: number) {
  ctx.save();
  ctx.translate(x, y);
  const gem = ctx.createRadialGradient(-r/3, -r/2, 0, 0, 0, r);
  gem.addColorStop(0, '#fff');
  gem.addColorStop(0.46, color);
  gem.addColorStop(1, '#251224');
  ctx.fillStyle = gem;
  ctx.strokeStyle = '#fac975';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * .84, r * 1.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawOutfit(ctx: CanvasRenderingContext2D, gear: Gear, height: number,
                           motion?: Motion, preview?: EquipSetId) {
  const part = (slot: EquipSlot) => {
    const item = gear[slot];
    return preview ? robeIndex(preview) : item ? style(item) : -1;
  };
  const robe = part('armor'), crown = part('helm'), shoe = part('boots');
  const blade = part('weapon'), pendant = part('amulet'), ring = part('ring');
  if (!(robe < 0 ? plain : robes).naturalWidth) return false;
  const [head, hx, hy, left, right, waist, belt, rx, ry] = anchors[robe < 0 ? 6 : robe];
  const step = motion?.moving ? Math.sin(motion.phase) : 0;
  const strike = motion?.strike ? 1 - motion.strike / 0.28 : 0;
  const swing = Math.sin(strike * Math.PI);
  ctx.save();
  ctx.scale(-height / 320, height / 320);
  ctx.translate(-head, -300);
  ctx.imageSmoothingQuality = 'high';
  function body() {
    if (robe < 0) ctx.drawImage(plain, 50, 0, 200, 300);
    else {
      const cell = robes.naturalWidth / 3;
      ctx.drawImage(robes, robe % 3 * cell, Math.floor(robe / 3) * cell, cell, cell, 0, 0, 300, 300);
    }
  }

  // Taper the cutouts under the hem so moving boots stay behind the cloth.
  const cutouts = new Path2D();
  const armored = shoe >= 0 && boots.naturalWidth;
  if (armored || step) {
    for (const [side, x] of [left,right].entries()) {
      const stride = step * (side ? -1 : 1);
      const foot = new Path2D();
      foot.moveTo(x - 9, 252);
      foot.lineTo(x + 11, 257);
      foot.lineTo(x + 19, 286);
      foot.lineTo(x + 19, 303);
      foot.lineTo(x - 19, 303);
      foot.lineTo(x - 19, 286);
      foot.closePath();
      cutouts.addPath(foot);
      ctx.save();
      ctx.translate(stride * 8, -Math.max(0, stride) * 12);
      if (armored) tile(ctx, boots, shoe * 2 + side, 12, x - 15, 248, 30, 53);
      else {
        ctx.clip(foot);
        body();
      }
      ctx.restore();
    }
  }
  ctx.save();
  cutouts.rect(0,0,300,310);
  ctx.clip(cutouts, 'evenodd');
  body();
  ctx.restore();
  if (crown >= 0) tile(ctx, crowns, crown, 6, head - 34, -1, 68, 49);
  if (pendant >= 0) {
    ctx.strokeStyle = '#efbc69';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(waist, belt);
    ctx.lineTo(waist + 6, belt + 18);
    ctx.lineTo(waist + 6 + step * 4, belt + 35);
    ctx.stroke();
    jewel(ctx, waist + 6, belt + 18, jewels[pendant], 5);
  }
  if (part('offhand') >= 0) {
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(0.65 - swing * 0.48);
    tile(ctx, weapons, part('offhand'), 6, -20, -86, 40, 120);
    ctx.restore();
  }
  for (const [slot, x, y, size] of [
    ['ring2', hx, hy, 3], ['belt', waist-6, belt, 5], ['wrist', rx+6, ry-6, 4],
    ['shoulder', head+18, 73, 7], ['legs', left, 245, 5],
  ] as const) {
    const variant = part(slot);
    if (variant >= 0) jewel(ctx, x, y, jewels[variant], size);
  }
  if (ring >= 0) jewel(ctx, rx, ry, jewels[ring], 2.6);
  if (blade >= 0 && weapons.naturalWidth) {
    ctx.save();
    ctx.translate(hx, hy);
    const tilt = motion ? Math.asin(Math.sin(motion.angle)) : 0;
    ctx.rotate(-0.51 + step * 0.09 - swing * (1.28 + tilt * 0.72 - 1.1 * Math.cos(strike * Math.PI)));
    const length = blade >= 2 && blade <= 4 ? 224 : 183;
    const grip = [0.72, 0.68, 0.62, 0.67, 0.64, 0.76][blade];
    const width = length / 3;
    if (blade === 1) ctx.translate(width * 0.095, 0);
    tile(ctx, weapons, blade, 6, -width/2, -length*grip, width, length);
    ctx.restore();
    // Keep the fingers in front of the rotating grip, including the idle stance.
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(hx, hy, robe < 0 ? 6 : 4, 5, 0, 0, Math.PI * 2);
    ctx.clip();
    body();
    ctx.restore();
  }
  ctx.restore();
  return true;
}

export function paintPortrait(canvas: HTMLCanvasElement, gear: Gear, preview?: EquipSetId) {
  const paint = () => {
    if (!canvas.isConnected) return;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width * 0.47, canvas.height * 0.99);
    drawOutfit(ctx, gear, canvas.height, undefined, preview);
    ctx.restore();
  };
  paint();
  if (images.some(img => !img.naturalWidth)) {
    window.addEventListener('art-restored', paint, { once: true });
  }
}
