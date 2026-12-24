import { MapNode, SaveData } from '../types/game';

const WORLD_W = 1650;
const WORLD_H = 980;

const NODE_COLORS: Record<string, { bg: string; border: string; icon: string }> = {
  town: { bg: '#b83b2a', border: '#6b1c12', icon: '城' },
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

  // 预生成的远山轮廓
  private mountains = [
    { x: 180, y: 180, w: 320, h: 120, alpha: 0.14 },
    { x: 540, y: 150, w: 420, h: 150, alpha: 0.12 },
    { x: 1020, y: 140, w: 460, h: 170, alpha: 0.15 },
    { x: 1380, y: 180, w: 300, h: 130, alpha: 0.12 },
    { x: 260, y: 800, w: 380, h: 140, alpha: 0.13 },
    { x: 860, y: 820, w: 480, h: 160, alpha: 0.14 },
    { x: 1320, y: 840, w: 360, h: 140, alpha: 0.16 },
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
    const cur = this.save.mapNodes.find((n) => n.id === this.save.currentNodeId);
    if (!cur) return;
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

    // 宣纸底色
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#f5f0e3');
    grad.addColorStop(0.5, '#ede4d0');
    grad.addColorStop(1, '#e3d7be');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(-this.camX, -this.camY);

    // 淡墨网格纹理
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

    // 灵河水墨飘带
    ctx.save();
    ctx.strokeStyle = 'rgba(46, 139, 125, 0.16)';
    ctx.lineWidth = 42;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(60, 740);
    ctx.bezierCurveTo(380, 620, 620, 320, 960, 520);
    ctx.bezierCurveTo(1200, 660, 1380, 380, 1600, 420);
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

    // 区域水墨大字水印
    ctx.save();
    ctx.font = '700 64px "Songti SC", serif';
    ctx.fillStyle = 'rgba(31, 29, 26, 0.055)';
    ctx.fillText('永 宁 州', 560, 260);
    ctx.restore();

    // 节点间虚线古道
    ctx.save();
    ctx.strokeStyle = 'rgba(90, 85, 76, 0.32)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    const nodes = this.save.mapNodes;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
        if (d < 340) {
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.stroke();
        }
      }
    }
    ctx.restore();

    // 渲染所有节点
    for (const node of nodes) {
      const style = NODE_COLORS[node.type] || NODE_COLORS.mountain;
      const isCurrent = node.id === this.save.currentNodeId;
      const isSelected = node.id === this.selectedId;

      // 选中脉冲光圈
      if (isSelected) {
        const pulse = 28 + Math.sin(this.time * 4.5) * 4;
        ctx.beginPath();
        ctx.arc(node.x, node.y, pulse, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(184, 59, 42, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }

      // 节点水墨晕影
      ctx.beginPath();
      ctx.arc(node.x, node.y + 3, 22, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(31, 29, 26, 0.16)';
      ctx.fill();

      // 主印章圆
      ctx.beginPath();
      ctx.arc(node.x, node.y, 20, 0, Math.PI * 2);
      ctx.fillStyle = node.cleared && node.type === 'adventure' ? '#9e9788' : style.bg;
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = style.border;
      ctx.stroke();

      // 内圈宣纸描边
      ctx.beginPath();
      ctx.arc(node.x, node.y, 16, 0, Math.PI * 2);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(244, 239, 226, 0.5)';
      ctx.stroke();

      // 节点字标
      ctx.fillStyle = '#f4efe2';
      ctx.font = '700 15px "Songti SC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(style.icon, node.x, node.y + 1);

      // 节点地名牌匾
      ctx.font = '700 13px "Songti SC", serif';
      const tw = ctx.measureText(node.name).width + 14;
      ctx.fillStyle = 'rgba(248, 243, 232, 0.88)';
      ctx.fillRect(node.x - tw / 2, node.y + 24, tw, 20);
      ctx.strokeStyle = 'rgba(31, 29, 26, 0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(node.x - tw / 2, node.y + 24, tw, 20);
      ctx.fillStyle = '#1f1d1a';
      ctx.fillText(node.name, node.x, node.y + 34);

      // 主角当前所在位置标记（水墨剑修小人/气旋）
      if (isCurrent) {
        const bob = Math.sin(this.time * 4) * 3;
        ctx.save();
        ctx.translate(node.x, node.y - 34 + bob);
        ctx.fillStyle = '#1f1d1a';
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f4efe2';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#f4efe2';
        ctx.font = '700 11px serif';
        ctx.fillText('道', 0, 1);
        ctx.restore();
      }
    }

    ctx.restore();
  }
}
