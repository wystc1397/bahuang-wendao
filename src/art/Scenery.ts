import { artImage } from './Preloader';
import { ORIGINAL_REGIONS, REGION_WIDTH } from '../world/MapGenerator';

const west = artImage('./scenes/west.webp');
const east = artImage('./scenes/east.webp');
const coast = artImage('./scenes/coast.webp');
const glacier = artImage('./scenes/glacier.webp');
const courts = {
  court: artImage('./scenes/court.webp'),
  woods: artImage('./scenes/woods.webp'),
  abyss: artImage('./scenes/abyss.webp'),
};

export function paintWorld(ctx: CanvasRenderingContext2D, width: number, height: number, time: number) {
  // Preserve the original five regions at their original scale.
  const edge = ORIGINAL_REGIONS.length * REGION_WIDTH;
  const cuts = [-80, edge / 2, edge, edge + 2 * REGION_WIDTH, width + 80];
  [west, east, coast, glacier].forEach((image, i) => {
    const x = cuts[i];
    if (image.naturalWidth) ctx.drawImage(image, x, -80, cuts[i+1] - x, height + 160);
    if (!i) return;
    const mist = ctx.createLinearGradient(x - 150, 0, x + 150, 0);
    mist.addColorStop(0, '#fff7e400');
    mist.addColorStop(0.49, '#fff7e4');
    mist.addColorStop(0.51, '#fff7e4');
    mist.addColorStop(1, '#fff7e400');
    ctx.fillStyle = mist;
    ctx.fillRect(x - 150, -80, 300, height + 160);
  });
  ctx.save();
  ctx.scale(1, 0.25);
  for (let i = 0; i < 18; i++) {
    const x = ((i * 757 + time * (6 + i % 4)) % (width + 700)) - 350;
    const y = (i * 347) % height;
    const cloud = ctx.createRadialGradient(x, y * 4, 0, x, y * 4, 310);
    cloud.addColorStop(0, '#fffdeb88');
    cloud.addColorStop(1, '#fffdeb00');
    ctx.fillStyle = cloud;
    ctx.fillRect(x - 310, y * 4 - 310, 620, 620);
  }
  ctx.restore();
}

export function paintArena(ctx: CanvasRenderingContext2D, scene: keyof typeof courts,
                           width: number, height: number, tint: string) {
  const image = courts[scene];
  if (!image.naturalWidth) return;
  ctx.drawImage(image, 0, 0, width, height);
  ctx.save();
  ctx.globalAlpha = scene === 'abyss' ? 0.12 : 0.22;
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
