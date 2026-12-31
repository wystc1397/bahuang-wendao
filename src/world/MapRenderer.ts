import { paintWorld } from '../art/Scenery';
import { landmark, drawActor } from '../art/Actors';
import { lairs, paintNode } from '../art/Atlas';
import { drawHeroSprite } from '../art/Sprites';
import { MapNode, SaveData } from '../types/game';
import { REGIONS, WORLD_HEIGHT, WORLD_WIDTH } from './MapGenerator';

const WORLD_W = WORLD_WIDTH;
const WORLD_H = WORLD_HEIGHT;

const NODE_COLORS: Record<string, { bg: string; border: string; icon: string }> = {
  town: { bg: '#b83b2a', border: '#6b1c12', icon: '城' },
  sect: { bg: '#1e5b7a', border: '#0f3347', icon: '宗' },
  spirit_vein: { bg: '#2e8b7d', border: '#175249', icon: '灵' },
  beast_lair: { bg: '#5e4637', border: '#2e2018', icon: '妖' },
  secret_realm: { bg: '#6b4ce6', border: '#38228a', icon: '秘' },
  adventure: { bg: '#c9922b', border: '#755210', icon: '奇' },
  mountain: { bg: '#5a554c', border: '#2e2b26', icon: '山' },
};

export class WorldMapView {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private save: SaveData;
  private onSelectNode: (node: MapNode) => void;

  private camX = 0;
  private camY = 0;
  private dragging = false;
  private moved = false;
  private lastX = 0;
  private lastY = 0;
  private selectedId: string;
  private animFrame = 0;
  private time = 0;
  private destroyed = false;

  private lastTime = performance.now();
  private location: string;
  private flight?: { from: MapNode; to: MapNode; start: number; duration: number };

  constructor(canvas: HTMLCanvasElement, save: SaveData, onSelectNode: (node: MapNode) => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.save = save;
    this.onSelectNode = onSelectNode;
    this.selectedId = save.currentNodeId;
    this.location = save.currentNodeId;

    this.resize();
    this.bindEvents();
    this.loop();
  }

  public updateSave(save: SaveData): void {
    const from = this.save.mapNodes.find(n => n.id === this.location);
    const to = save.mapNodes.find(n => n.id === save.currentNodeId);
    if (from && to && from.id !== to.id) {
      const duration = Math.min(1.15, 0.35 + Math.hypot(to.x - from.x, to.y - from.y) / 1100);
      this.flight = { from, to, start: this.time, duration };
    }
    this.location = save.currentNodeId;
    this.save = save;
  }

  public selectNodeById(id: string): void {
    this.selectedId = id;
  }

  public centerOnCurrent(): void {
    this.focusNode(this.save.currentNodeId);
  }

  public focusNode(nodeId: string): void {
    const cur = this.save.mapNodes.find((n) => n.id === nodeId);
    if (!cur) return;
    this.selectedId = cur.id;
    const rect = this.canvas.getBoundingClientRect();
    this.camX = cur.x - rect.width / 2;
    this.camY = cur.y - rect.height / 2;
    this.clampCamera();
  }

  private clampCamera(): void {
    const rect = this.canvas.getBoundingClientRect();
    const maxX = Math.max(0, WORLD_W - rect.width);
    const maxY = Math.max(0, WORLD_H - rect.height);
    this.camX = Math.max(-80, Math.min(maxX + 80, this.camX));
    this.camY = Math.max(-80, Math.min(maxY + 80, this.camY));
  }

  private resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.focusNode(this.selectedId);
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.dragging = true;
    this.moved = false;
    this.lastX = e.clientX;
    this.lastY = e.clientY;
    this.canvas.setPointerCapture(e.pointerId);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.dragging) return;
    const dx = e.clientX - this.lastX;
    const dy = e.clientY - this.lastY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) this.moved = true;
    this.camX -= dx;
    this.camY -= dy;
    this.clampCamera();
    this.lastX = e.clientX;
    this.lastY = e.clientY;
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.dragging) return;
    this.dragging = false;
    if (!this.moved) {
      const rect = this.canvas.getBoundingClientRect();
      const wx = e.clientX - rect.left + this.camX;
      const wy = e.clientY - rect.top + this.camY;
      for (const node of this.save.mapNodes) {
        const dx = Math.abs(wx - node.x);
        const dy = wy - node.y;
        const labelWidth = node.name.length * 13 + 32;
        if ((dx <= 42 && dy >= -65 && dy < 19) || (dx <= labelWidth / 2 && dy >= 19 && dy <= 42)) {
          this.selectedId = node.id;
          this.onSelectNode(node);
          break;
        }
      }
    }
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.resize);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerUp);
  }

  public destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.animFrame);
    window.removeEventListener('resize', this.resize);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerUp);
  }

  private loop = (): void => {
    if (this.destroyed) return;
    const now = performance.now();
    this.time += (now - this.lastTime) / 1000;
    this.lastTime = now;
    this.render();
    this.animFrame = requestAnimationFrame(this.loop);
  };

  private render(): void {
    const ctx = this.ctx;
    const w = this.canvas.getBoundingClientRect().width;
    const h = this.canvas.getBoundingClientRect().height;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#f5f0e3');
    grad.addColorStop(0.5, '#ede4d0');
    grad.addColorStop(1, '#e3d7be');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(-this.camX, -this.camY);

    paintWorld(ctx, WORLD_W, WORLD_H, this.time);

    // 节点古道连线
    ctx.save();
    ctx.strokeStyle = 'rgba(76, 49, 28, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 6]);
    const nodes = this.save.mapNodes;
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i].x < this.camX - 360 || nodes[i].x > this.camX + w + 360) continue;
      for (let j = i + 1; j < nodes.length; j++) {
        const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
        if (d < 360) {
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
    }
    ctx.restore();

    // 预统计每个地标当前在世 NPC 人数
    const npcCountByNode = new Map<string, number>();
    for (const npc of this.save.npcs || []) {
      if (npc.alive) {
        npcCountByNode.set(npc.nodeId, (npcCountByNode.get(npc.nodeId) || 0) + 1);
      }
    }

    // 渲染所有节点
    for (const node of nodes) {
      if (node.x < this.camX - 85 || node.x > this.camX + w + 85 ||
          node.y < this.camY - 85 || node.y > this.camY + h + 85) continue;
      const style = NODE_COLORS[node.type] || NODE_COLORS.mountain;
      const isCurrent = node.id === this.save.currentNodeId;
      const isSelected = node.id === this.selectedId;

      if (isSelected) {
        const pulse = 28 + Math.sin(this.time * 4.5) * 4;
        ctx.beginPath();
        ctx.arc(node.x, node.y, pulse, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(184, 59, 42, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(node.x, node.y + 17);
      ctx.globalAlpha = node.cleared && node.type === 'adventure' ? 0.5 : 1;
      const creature = node.bossId || node.speciesId || lairs[node.id];
      const region = Math.min(2, Math.floor(node.realmLevel / 3));
      const place = node.type === 'town' ? region : node.type === 'sect' ? 3 + region
        : node.type === 'spirit_vein' ? 6 : node.type === 'adventure' ? 7 : 8;
      const painted = creature
        ? drawActor(ctx, creature, node.bossId ? 72 : 60, this.time)
        : landmark(ctx, place, node.type === 'town' || node.type === 'sect' ? 86 : 64);
      ctx.restore();
      if (!painted) {
        ctx.beginPath();
        ctx.arc(node.x, node.y + 3, 22, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(31, 29, 26, 0.16)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(node.x, node.y, 20, 0, Math.PI * 2);
        ctx.fillStyle = node.cleared && node.type === 'adventure' ? '#9e9788' : style.bg;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = style.border;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(node.x, node.y, 16, 0, Math.PI * 2);
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(244, 239, 226, 0.5)';
        ctx.stroke();

        ctx.fillStyle = '#f4efe2';
        ctx.font = '700 15px "Songti SC", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (!paintNode(ctx, node)) ctx.fillText(style.icon, node.x, node.y + 1);
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const cnt = npcCountByNode.get(node.id) || 0;
      if (cnt > 0) {
        const badgeText = `${cnt}人`;
        ctx.font = '700 10px sans-serif';
        const bw = ctx.measureText(badgeText).width + 8;
        ctx.fillStyle = '#b83b2a';
        ctx.fillRect(node.x + 18, node.y - 49, bw, 15);
        ctx.strokeStyle = '#f4efe2';
        ctx.lineWidth = 1;
        ctx.strokeRect(node.x + 18, node.y - 49, bw, 15);
        ctx.fillStyle = '#f4efe2';
        ctx.fillText(badgeText, node.x + 18 + bw / 2, node.y - 41.5);
      }

      ctx.font = '700 13px "Songti SC", serif';
      const tw = ctx.measureText(node.name).width + 32;
      const left = node.x - tw / 2;
      ctx.fillStyle = isCurrent ? '#873321' : isSelected ? '#16524e' : '#192f32ed';
      ctx.fillRect(left, node.y + 19, tw, 22);
      ctx.strokeStyle = '#ebcf91';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(left, node.y + 19, tw, 22);
      ctx.fillStyle = '#fff6de';
      ctx.fillText(node.name, node.x + 8, node.y + 30);
      ctx.fillStyle = '#f7cc78';
      ctx.fillText(style.icon, left + 11, node.y + 30);
    }

    const current = nodes.find(n => n.id === this.save.currentNodeId);
    if (current) {
      let x = current.x, y = current.y;
      let direction = 1;
      if (this.flight) {
        const { from, to, start, duration } = this.flight;
        const t = Math.min(1, (this.time - start) / duration);
        const f = t * t * (3 - 2 * t);
        x = from.x + (to.x - from.x) * f;
        y = from.y + (to.y - from.y) * f - 64 * Math.sin(t * Math.PI);
        direction = to.x < from.x ? -1 : 1;
        if (t === 1) this.flight = undefined;
      }
      ctx.save();
      ctx.translate(x - 36 * direction, y - 38 + Math.sin(this.time * 3) * 3);
      ctx.scale(direction, 1);
      ctx.shadowColor = '#fffbe1';
      ctx.shadowBlur = 5;
      if (!drawActor(ctx, { school: this.save.equipped.attack?.school || 'sword', gear: this.save.equippedGear ?? {} }, 66, this.time)) {
        drawHeroSprite(ctx, 0, -18, 0, this.save.equipped.attack?.school || 'sword', this.time, false, false, false);
      }
      ctx.fillStyle = '#fdf5cb';
      ctx.strokeStyle = '#236665';
      ctx.beginPath();
      ctx.moveTo(this.flight ? -85 : -26, 3);
      ctx.lineTo(34, 0);
      ctx.lineTo(22, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // 右上角下方常驻水墨缩略小地图
    const mw = w < 950 ? 114 : 154;
    const mh = w < 950 ? 40 : 54;
    const mx = w - mw - 12;
    const my = w < 950 ? 80 : 66;
    ctx.save();
    ctx.fillStyle = 'rgba(248, 243, 232, 0.9)';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = 'rgba(31, 29, 26, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(mx, my, mw, mh);

    // 九州分割淡线
    ctx.strokeStyle = 'rgba(31, 29, 26, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < REGIONS.length; i++) {
      const frac = i / REGIONS.length;
      ctx.moveTo(mx + mw * frac, my);
      ctx.lineTo(mx + mw * frac, my + mh);
    }
    ctx.stroke();

    // 节点点位
    for (const node of nodes) {
      const nx = mx + (node.x / WORLD_W) * mw;
      const ny = my + (node.y / WORLD_H) * mh;
      const isCur = node.id === this.save.currentNodeId;
      ctx.beginPath();
      ctx.arc(nx, ny, isCur ? 3.5 : 2.1, 0, Math.PI * 2);
      ctx.fillStyle = isCur ? '#b83b2a' : (NODE_COLORS[node.type]?.bg || '#5a554c');
      ctx.fill();
    }

    // 当前视口框
    const vx = mx + Math.max(0, this.camX / WORLD_W) * mw;
    const vy = my + Math.max(0, this.camY / WORLD_H) * mh;
    const vwBox = Math.min(mw, (w / WORLD_W) * mw);
    const vhBox = Math.min(mh, (h / WORLD_H) * mh);
    ctx.strokeStyle = 'rgba(184, 59, 42, 0.85)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(vx, vy, vwBox, vhBox);
    ctx.restore();
  }
}
