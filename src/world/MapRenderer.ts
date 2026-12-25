import { drawHeroSprite } from '../art/Sprites';
import { MapNode, SaveData } from '../types/game';
import { WORLD_HEIGHT, WORLD_WIDTH } from './MapGenerator';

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

  private mountains = [
    { x: 180, y: 170, w: 320, h: 120, alpha: 0.14 },
    { x: 540, y: 150, w: 420, h: 150, alpha: 0.12 },
    { x: 1020, y: 140, w: 460, h: 170, alpha: 0.15 },
    { x: 1550, y: 130, w: 480, h: 170, alpha: 0.14 },
    { x: 2150, y: 150, w: 460, h: 165, alpha: 0.15 },
    { x: 2720, y: 160, w: 420, h: 160, alpha: 0.16 },
    { x: 320, y: 810, w: 380, h: 140, alpha: 0.13 },
    { x: 960, y: 820, w: 480, h: 160, alpha: 0.14 },
    { x: 1680, y: 830, w: 500, h: 160, alpha: 0.15 },
    { x: 2450, y: 820, w: 520, h: 170, alpha: 0.16 },
  ];

  constructor(canvas: HTMLCanvasElement, save: SaveData, onSelectNode: (node: MapNode) => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.save = save;
    this.onSelectNode = onSelectNode;
    this.selectedId = save.currentNodeId;

    this.resize();
    this.centerOnCurrent();
    this.bindEvents();
    this.loop();
  }

  public updateSave(save: SaveData): void {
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
    this.clampCamera();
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
        const dist = Math.hypot(wx - node.x, wy - node.y);
        if (dist <= 34) {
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
    this.time += 0.016;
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

    // 宣纸网格
    ctx.strokeStyle = 'rgba(31, 29, 26, 0.045)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= WORLD_W; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, WORLD_H);
      ctx.stroke();
    }
    for (let y = 0; y <= WORLD_H; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD_W, y);
      ctx.stroke();
    }

    // 贯穿三州的灵河水墨长卷
    ctx.save();
    ctx.strokeStyle = 'rgba(46, 139, 125, 0.16)';
    ctx.lineWidth = 44;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(60, 740);
    ctx.bezierCurveTo(420, 620, 700, 320, 1180, 520);
    ctx.bezierCurveTo(1600, 680, 1950, 310, 2380, 480);
    ctx.bezierCurveTo(2650, 580, 2820, 360, 2980, 420);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(46, 139, 125, 0.25)';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.restore();

    // 远山水墨剪影
    for (const m of this.mountains) {
      ctx.fillStyle = `rgba(42, 40, 36, ${m.alpha})`;
      ctx.beginPath();
      ctx.moveTo(m.x - m.w / 2, m.y + m.h / 2);
      ctx.quadraticCurveTo(m.x - m.w * 0.15, m.y - m.h * 0.6, m.x, m.y - m.h * 0.35);
      ctx.quadraticCurveTo(m.x + m.w * 0.2, m.y - m.h * 0.85, m.x + m.w / 2, m.y + m.h / 2);
      ctx.closePath();
      ctx.fill();
    }

    // 五州水墨大字水印
    ctx.save();
    ctx.font = '700 66px "Songti SC", serif';
    ctx.fillStyle = 'rgba(31, 29, 26, 0.055)';
    ctx.fillText('永 宁 州', 320, 260);
    ctx.fillText('华 封 州', 1240, 260);
    ctx.fillText('云 陌 州', 2160, 260);
    ctx.fillText('慕 仙 洲', 3080, 260);
    ctx.fillText('赤 幽 州', 3980, 260);
    ctx.restore();

    // 节点古道连线
    ctx.save();
    ctx.strokeStyle = 'rgba(90, 85, 76, 0.3)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    const nodes = this.save.mapNodes;
    for (let i = 0; i < nodes.length; i++) {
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
      ctx.fillText(style.icon, node.x, node.y + 1);

      const cnt = npcCountByNode.get(node.id) || 0;
      if (cnt > 0) {
        const badgeText = `${cnt}人`;
        ctx.font = '700 10px sans-serif';
        const bw = ctx.measureText(badgeText).width + 8;
        ctx.fillStyle = '#b83b2a';
        ctx.fillRect(node.x + 11, node.y - 23, bw, 15);
        ctx.strokeStyle = '#f4efe2';
        ctx.lineWidth = 1;
        ctx.strokeRect(node.x + 11, node.y - 23, bw, 15);
        ctx.fillStyle = '#f4efe2';
        ctx.fillText(badgeText, node.x + 11 + bw / 2, node.y - 15.5);
      }

      ctx.font = '700 13px "Songti SC", serif';
      const tw = ctx.measureText(node.name).width + 14;
      ctx.fillStyle = 'rgba(248, 243, 232, 0.9)';
      ctx.fillRect(node.x - tw / 2, node.y + 24, tw, 20);
      ctx.strokeStyle = 'rgba(31, 29, 26, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(node.x - tw / 2, node.y + 24, tw, 20);
      ctx.fillStyle = '#1f1d1a';
      ctx.fillText(node.name, node.x, node.y + 34);

      if (isCurrent) {
        ctx.save();
        ctx.translate(node.x, node.y - 38);
        ctx.scale(0.82, 0.82);
        drawHeroSprite(
          ctx,
          0,
          0,
          0,
          this.save.equipped.attack?.school || 'sword',
          this.time,
          false,
          false,
          Boolean(this.save.equippedArtifact)
        );
        ctx.restore();
      }
    }

    ctx.restore();

    // 右上角下方常驻水墨缩略小地图
    const mw = 154;
    const mh = 54;
    const mx = w - mw - 12;
    const my = 66;
    ctx.save();
    ctx.fillStyle = 'rgba(248, 243, 232, 0.9)';
    ctx.fillRect(mx, my, mw, mh);
    ctx.strokeStyle = 'rgba(31, 29, 26, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(mx, my, mw, mh);

    // 五州分割淡线
    ctx.strokeStyle = 'rgba(31, 29, 26, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const frac of [0.2, 0.4, 0.6, 0.8]) {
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
