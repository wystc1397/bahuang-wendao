import { ArtifactGrade, ElementSchool, MonsterTemplate } from '../types/game';

const SCHOOL_PALETTE: Record<
  ElementSchool,
  { robe: string; trim: string; aura: string; weapon: string }
> = {
  sword: { robe: '#233b3d', trim: '#7fd4c6', aura: 'rgba(46, 139, 125, 0.35)', weapon: '#2e8b7d' },
  blade: { robe: '#3b1b1e', trim: '#e05347', aura: 'rgba(158, 31, 31, 0.38)', weapon: '#b83b2a' },
  spear: { robe: '#2d2b3b', trim: '#f2c96b', aura: 'rgba(201, 146, 43, 0.36)', weapon: '#c9922b' },
  fist: { robe: '#47331e', trim: '#f5b041', aura: 'rgba(217, 130, 40, 0.36)', weapon: '#c97822' },
  palm: { robe: '#3d3422', trim: '#ffe082', aura: 'rgba(201, 162, 55, 0.36)', weapon: '#b8922b' },
  finger: { robe: '#24233b', trim: '#ff96b8', aura: 'rgba(184, 59, 110, 0.36)', weapon: '#b83b6e' },
  fire: { robe: '#47211b', trim: '#f5a623', aura: 'rgba(217, 78, 40, 0.38)', weapon: '#d94e28' },
  water: { robe: '#1b344a', trim: '#7fd3ff', aura: 'rgba(45, 111, 168, 0.38)', weapon: '#2d6fa8' },
  thunder: { robe: '#29224a', trim: '#b8a9ff', aura: 'rgba(107, 76, 230, 0.38)', weapon: '#6b4ce6' },
  wind: { robe: '#1f3b34', trim: '#82e6ca', aura: 'rgba(59, 166, 140, 0.35)', weapon: '#3ba68c' },
  wood: { robe: '#1f3a29', trim: '#8be0a4', aura: 'rgba(45, 134, 89, 0.35)', weapon: '#2d8659' },
  earth: { robe: '#3d3328', trim: '#d6b47c', aura: 'rgba(148, 112, 62, 0.36)', weapon: '#8f6b32' },
};

// 生成水墨仙侠修士 SVG 头像/立绘（用于创角、HUD、人物面板、NPC 卡片）
export function createCultivatorSvg(
  school: ElementSchool,
  gender: '男' | '女' = '男',
  size = 64
): string {
  const pal = SCHOOL_PALETTE[school] || SCHOOL_PALETTE.sword;
  const hairExtra =
    gender === '女'
      ? `<path d="M22 30 Q14 48 18 66 L26 62 Z" fill="#1f1d1a"/><path d="M58 30 Q66 48 62 66 L54 62 Z" fill="#1f1d1a"/>`
      : `<path d="M24 30 Q20 42 22 52 L28 48 Z" fill="#1f1d1a"/><path d="M56 30 Q60 42 58 52 L52 48 Z" fill="#1f1d1a"/>`;

  let backWeapon = '';
  if (school === 'sword') {
    backWeapon = `<line x1="16" y1="68" x2="64" y2="14" stroke="${pal.trim}" stroke-width="4" stroke-linecap="round"/><line x1="56" y1="16" x2="66" y2="26" stroke="#c9922b" stroke-width="3"/>`;
  } else if (school === 'fire') {
    backWeapon = `<circle cx="40" cy="36" r="27" fill="none" stroke="${pal.trim}" stroke-width="2.5" stroke-dasharray="6 5"/><circle cx="40" cy="10" r="4" fill="#d94e28"/>`;
  } else if (school === 'thunder') {
    backWeapon = `<polyline points="16,24 26,34 18,42 30,54" fill="none" stroke="${pal.trim}" stroke-width="2.5"/><polyline points="64,24 54,34 62,42 50,54" fill="none" stroke="${pal.trim}" stroke-width="2.5"/>`;
  } else if (school === 'blade') {
    backWeapon = `<path d="M14 66 Q40 24 66 12 Q58 32 22 70 Z" fill="${pal.weapon}" opacity="0.85"/>`;
  } else if (school === 'wind') {
    backWeapon = `<path d="M12 44 Q24 18 40 28 Q56 18 68 44" fill="none" stroke="${pal.trim}" stroke-width="2.5"/>`;
  } else {
    backWeapon = `<circle cx="20" cy="24" r="5" fill="#8be0a4" opacity="0.8"/><circle cx="60" cy="24" r="5" fill="#8be0a4" opacity="0.8"/><circle cx="40" cy="11" r="4" fill="#2d8659"/>`;
  }

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" class="cultivator-svg">
      <defs>
        <radialGradient id="aura_${school}" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${pal.trim}" stop-opacity="0.45"/>
          <stop offset="100%" stop-color="${pal.trim}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="40" cy="40" r="38" fill="#f6f0e2" stroke="#1f1d1a" stroke-width="2"/>
      <circle cx="40" cy="40" r="34" fill="url(#aura_${school})"/>
      ${backWeapon}
      ${hairExtra}
      <!-- 仙袍肩身 -->
      <path d="M16 74 Q22 50 40 50 Q58 50 64 74 Z" fill="${pal.robe}" stroke="#1f1d1a" stroke-width="1.6"/>
      <path d="M32 51 L40 65 L48 51" fill="none" stroke="${pal.trim}" stroke-width="2.4"/>
      <path d="M28 54 L40 72 L52 54" fill="none" stroke="#f4efe2" stroke-width="1.2" opacity="0.7"/>
      <!-- 颈与面容 -->
      <rect x="36" y="42" width="8" height="10" rx="3" fill="#f3dcc4"/>
      <ellipse cx="40" cy="34" rx="12" ry="13.5" fill="#f7e4cf" stroke="#1f1d1a" stroke-width="1.3"/>
      <!-- 头发与道冠 -->
      <path d="M27 32 Q28 17 40 17 Q52 17 53 32 Q48 24 40 24 Q32 24 27 32 Z" fill="#1f1d1a"/>
      <rect x="35" y="13" width="10" height="7" rx="2" fill="#c9922b" stroke="#1f1d1a" stroke-width="1"/>
      <line x1="30" y1="16" x2="50" y2="16" stroke="${pal.trim}" stroke-width="2" stroke-linecap="round"/>
      <!-- 剑眉星目 -->
      <path d="M32 31 L37 32.5" stroke="#1f1d1a" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M48 31 L43 32.5" stroke="#1f1d1a" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="35" cy="35" r="1.4" fill="#1f1d1a"/>
      <circle cx="45" cy="35" r="1.4" fill="#1f1d1a"/>
      <path d="M37 41 Q40 43 43 41" fill="none" stroke="#a64b3c" stroke-width="1.2" stroke-linecap="round"/>
    </svg>
  `;
}

// 实战 Canvas 绘制水墨仙侠主角（带飘逸仙袍、呼吸动画、流派法器与仙带）
export function drawHeroSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  aimAngle: number,
  school: ElementSchool,
  time: number,
  invuln: boolean,
  hitFlash: boolean,
  hasArtifact: boolean
): void {
  const pal = SCHOOL_PALETTE[school] || SCHOOL_PALETTE.sword;
  const bob = Math.sin(time * 6) * 2;
  const facingLeft = Math.cos(aimAngle) < 0;

  ctx.save();
  ctx.translate(x, y);

  // 脚下水墨八卦灵阵影
  ctx.beginPath();
  ctx.ellipse(0, 17, 17, 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(31, 29, 26, 0.18)';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 17, 21, 9, 0, 0, Math.PI * 2);
  ctx.strokeStyle = pal.aura;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 朝向指示器
  ctx.save();
  ctx.rotate(aimAngle);
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.lineTo(22, -5);
  ctx.lineTo(24, 0);
  ctx.lineTo(22, 5);
  ctx.closePath();
  ctx.fillStyle = pal.weapon;
  ctx.fill();
  ctx.restore();

  // 无敌金光护罩
  if (invuln) {
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(46, 139, 125, 0.14)';
    ctx.fill();
    ctx.strokeStyle = '#2e8b7d';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // 本命法宝环绕悬浮宝珠
  if (hasArtifact) {
    const a = time * 3.2;
    const ox = Math.cos(a) * 28;
    const oy = Math.sin(a) * 18;
    ctx.beginPath();
    ctx.arc(ox, oy, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = '#f5c249';
    ctx.fill();
    ctx.strokeStyle = '#b83b2a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // 飘动仙带
  ctx.save();
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const wave = Math.sin(time * 9) * 5;
  ctx.beginPath();
  ctx.moveTo(-6, 4 + bob);
  ctx.quadraticCurveTo(-18, 2 + wave, -24, 12 - wave * 0.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(6, 4 + bob);
  ctx.quadraticCurveTo(18, 2 - wave, 24, 12 + wave * 0.5);
  ctx.stroke();
  ctx.restore();

  // 背负流派法器
  ctx.save();
  ctx.translate(0, bob);
  if (school === 'sword' || school === 'blade') {
    ctx.strokeStyle = school === 'blade' ? '#b83b2a' : '#7fd4c6';
    ctx.lineWidth = school === 'blade' ? 4.5 : 3;
    ctx.beginPath();
    ctx.moveTo(-14, 12);
    ctx.lineTo(15, -16);
    ctx.stroke();
    ctx.strokeStyle = '#c9922b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(9, -15);
    ctx.lineTo(16, -8);
    ctx.stroke();
  } else {
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -4, 16, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.stroke();
  }

  // 水墨仙袍躯干
  ctx.fillStyle = hitFlash ? '#b83b2a' : pal.robe;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(-13, 15);
  ctx.quadraticCurveTo(0, 19, 13, 15);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1f1d1a';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // 仙袍交领滚边
  ctx.strokeStyle = pal.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-5, -2);
  ctx.lineTo(0, 8);
  ctx.lineTo(5, -2);
  ctx.stroke();

  // 头部与发冠
  ctx.beginPath();
  ctx.arc(0, -10, 8.5, 0, Math.PI * 2);
  ctx.fillStyle = hitFlash ? '#ffccc4' : '#f7e4cf';
  ctx.fill();
  ctx.strokeStyle = '#1f1d1a';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // 墨发
  ctx.beginPath();
  ctx.arc(0, -11.5, 8.8, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fillStyle = '#1f1d1a';
  ctx.fill();

  // 玉冠
  ctx.fillStyle = '#c9922b';
  ctx.fillRect(-3.5, -21, 7, 4);

  // 眉眼朝向
  const eyeX = facingLeft ? -2.5 : 2.5;
  ctx.fillStyle = '#1f1d1a';
  ctx.beginPath();
  ctx.arc(eyeX - 2, -9.5, 1.1, 0, Math.PI * 2);
  ctx.arc(eyeX + 2.5, -9.5, 1.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

// 实战 Canvas 绘制山海经妖兽与神兽 Boss 形象
export function drawMonsterSprite(
  ctx: CanvasRenderingContext2D,
  tpl: MonsterTemplate,
  x: number,
  y: number,
  radius: number,
  time: number,
  hitFlash: boolean
): void {
  const bob = Math.sin(time * (tpl.isBoss ? 3.5 : 5.5) + x) * (tpl.isBoss ? 3 : 2);
  ctx.save();
  ctx.translate(x, y);

  // 阴影
  ctx.beginPath();
  ctx.ellipse(0, radius * 0.88, radius * 0.9, radius * 0.36, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(31, 29, 26, 0.2)';
  ctx.fill();

  ctx.translate(0, bob);

  // Boss 专属旋转妖气神环
  if (tpl.isBoss) {
    ctx.save();
    ctx.rotate(time * 1.1);
    ctx.strokeStyle = tpl.accentColor;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, radius + 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 特殊形态装饰（双耳/双角/妖尾/羽翼）
  ctx.fillStyle = hitFlash ? '#fff' : tpl.color;
  ctx.strokeStyle = tpl.accentColor;
  ctx.lineWidth = 2;

  if (tpl.id.includes('fox') || tpl.id.includes('jiuwei')) {
    // 灵狐多尾与尖耳
    const tails = tpl.isBoss ? 5 : 2;
    for (let i = 0; i < tails; i++) {
      const a = Math.PI * 0.65 + (i - (tails - 1) / 2) * 0.35 + Math.sin(time * 6 + i) * 0.1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(
        Math.cos(a) * radius * 1.4,
        Math.sin(a) * radius * 1.4,
        Math.cos(a + 0.15) * radius * 1.85,
        Math.sin(a + 0.15) * radius * 1.65
      );
      ctx.strokeStyle = tpl.accentColor;
      ctx.lineWidth = tpl.isBoss ? 6 : 4;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    // 尖耳
    ctx.beginPath();
    ctx.moveTo(-radius * 0.65, -radius * 0.45);
    ctx.lineTo(-radius * 0.95, -radius * 1.25);
    ctx.lineTo(-radius * 0.15, -radius * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(radius * 0.65, -radius * 0.45);
    ctx.lineTo(radius * 0.95, -radius * 1.25);
    ctx.lineTo(radius * 0.15, -radius * 0.85);
    ctx.closePath();
    ctx.fill();
  } else if (
    tpl.id.includes('bat') ||
    tpl.id.includes('kunpeng') ||
    tpl.id.includes('yinglong') ||
    tpl.id.includes('chongming') ||
    tpl.id.includes('mingshe') ||
    tpl.id.includes('bifang') ||
    tpl.id.includes('qiongqi') ||
    tpl.id.includes('hundun')
  ) {
    // 振翅羽翼/龙翼
    const flap = Math.sin(time * 9) * 8;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.6, 0);
    ctx.lineTo(-radius * 1.8, -radius * 0.6 + flap);
    ctx.lineTo(-radius * 1.3, radius * 0.4 + flap * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(radius * 0.6, 0);
    ctx.lineTo(radius * 1.8, -radius * 0.6 + flap);
    ctx.lineTo(radius * 1.3, radius * 0.4 + flap * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (tpl.isBoss || tpl.id.includes('boar')) {
    // 兽角/獠牙
    ctx.beginPath();
    ctx.moveTo(-radius * 0.55, -radius * 0.6);
    ctx.lineTo(-radius * 1.05, -radius * 1.2);
    ctx.lineTo(-radius * 0.25, -radius * 0.85);
    ctx.closePath();
    ctx.fillStyle = tpl.accentColor;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(radius * 0.55, -radius * 0.6);
    ctx.lineTo(radius * 1.05, -radius * 1.2);
    ctx.lineTo(radius * 0.25, -radius * 0.85);
    ctx.closePath();
    ctx.fill();
  }

  // 主体水墨躯壳
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = hitFlash ? '#ffffff' : tpl.color;
  ctx.fill();
  ctx.lineWidth = tpl.isBoss ? 3.5 : 2;
  ctx.strokeStyle = tpl.accentColor;
  ctx.stroke();

  // 凶悍妖目
  const eyeY = -radius * 0.16;
  const eyeX = radius * 0.34;
  ctx.fillStyle = hitFlash ? '#b83b2a' : '#ffef9f';
  ctx.beginPath();
  ctx.ellipse(-eyeX, eyeY, radius * 0.16, radius * 0.1, 0.25, 0, Math.PI * 2);
  ctx.ellipse(eyeX, eyeY, radius * 0.16, radius * 0.1, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // 名号印字（底部微字，不遮面容）
  ctx.fillStyle = '#f4efe2';
  ctx.font = `700 ${tpl.isBoss ? 14 : 10}px "Songti SC", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tpl.name.slice(0, 2), 0, radius * 0.36);

  ctx.restore();
}

// 绘制 12 件本命法宝专属国风鎏金 SVG 图标
export function createArtifactSvg(effectType: string, grade: ArtifactGrade, size = 64): string {
  const bg =
    grade === 'SSR'
      ? 'radial-gradient(circle,#fff5cc 0%,#e6a62c 55%,#5e2412 100%)'
      : grade === 'SR'
      ? 'radial-gradient(circle,#f0e8ff 0%,#7b52e8 58%,#2b1854 100%)'
      : 'radial-gradient(circle,#e4f4ff 0%,#3c82bd 60%,#183652 100%)';
  const stroke = grade === 'SSR' ? '#ffd966' : grade === 'SR' ? '#d4c2ff' : '#a8dcff';

  let shape = '';
  switch (effectType) {
    case 'xuanyuan_sword':
      shape = `<path d="M40 8 L46 46 L40 52 L34 46 Z" fill="#fff3b0" stroke="#9e5b0e" stroke-width="1.6"/>
        <line x1="40" y1="12" x2="40" y2="48" stroke="#c9922b" stroke-width="2"/>
        <path d="M24 48 Q40 42 56 48 L52 54 Q40 49 28 54 Z" fill="#c9922b" stroke="#5e2412" stroke-width="1.4"/>
        <rect x="37.5" y="52" width="5" height="15" rx="2" fill="#8e281b"/>
        <circle cx="40" cy="70" r="4" fill="#ffd966"/>`;
      break;
    case 'donghuang_bell':
      shape = `<path d="M26 24 Q40 12 54 24 L60 58 Q40 66 20 58 Z" fill="#f5c249" stroke="#6b340c" stroke-width="2"/>
        <ellipse cx="40" cy="58" rx="20" ry="6" fill="#a86814" stroke="#6b340c" stroke-width="1.5"/>
        <path d="M34 17 Q40 8 46 17" fill="none" stroke="#ffd966" stroke-width="3.5"/>
        <circle cx="40" cy="39" r="8" fill="none" stroke="#8e281b" stroke-width="2"/>
        <text x="40" y="43" text-anchor="middle" font-size="10" font-weight="bold" fill="#8e281b">皇</text>`;
      break;
    case 'lianyao_pot':
      shape = `<ellipse cx="40" cy="48" rx="20" ry="18" fill="#d94e28" stroke="#47170b" stroke-width="2"/>
        <rect x="31" y="22" width="18" height="11" rx="3" fill="#c9922b" stroke="#47170b" stroke-width="1.5"/>
        <ellipse cx="40" cy="21" rx="12" ry="4" fill="#ffd966" stroke="#47170b" stroke-width="1.4"/>
        <path d="M28 48 Q40 38 52 48 Q40 58 28 48 Z" fill="#ffd966" opacity="0.85"/>`;
      break;
    case 'shennong_cauldron':
      shape = `<path d="M22 30 L58 30 L54 56 Q40 64 26 56 Z" fill="#2e8b7d" stroke="#123d36" stroke-width="2"/>
        <ellipse cx="40" cy="30" rx="18" ry="5" fill="#7fd4c6" stroke="#123d36" stroke-width="1.6"/>
        <path d="M18 28 Q14 38 22 40 M62 28 Q66 38 58 40" fill="none" stroke="#ffd966" stroke-width="3"/>
        <line x1="29" y1="58" x2="26" y2="69" stroke="#123d36" stroke-width="4" stroke-linecap="round"/>
        <line x1="51" y1="58" x2="54" y2="69" stroke="#123d36" stroke-width="4" stroke-linecap="round"/>`;
      break;
    case 'haotian_eye':
      shape = `<path d="M14 40 Q40 16 66 40 Q40 64 14 40 Z" fill="#fff7dc" stroke="#5a3ec8" stroke-width="2.2"/>
        <circle cx="40" cy="40" r="12" fill="#6b4ce6" stroke="#ffd966" stroke-width="2"/>
        <ellipse cx="40" cy="40" rx="4" ry="10" fill="#1f1d1a"/>
        <circle cx="38" cy="36" r="2.5" fill="#fff"/>`;
      break;
    case 'huntian_silk':
      shape = `<path d="M14 54 Q26 16 42 38 Q56 60 66 24" fill="none" stroke="#ff5e3a" stroke-width="8" stroke-linecap="round"/>
        <path d="M14 54 Q26 16 42 38 Q56 60 66 24" fill="none" stroke="#ffd966" stroke-width="2.5" stroke-linecap="round"/>`;
      break;
    case 'fantian_seal':
      shape = `<rect x="20" y="34" width="40" height="30" rx="4" fill="#c9922b" stroke="#4f330d" stroke-width="2"/>
        <path d="M30 34 L34 20 L46 20 L50 34 Z" fill="#ffd966" stroke="#4f330d" stroke-width="1.8"/>
        <text x="40" y="55" text-anchor="middle" font-size="18" font-weight="bold" fill="#5e1b12">镇</text>`;
      break;
    case 'dinghai_pearl':
      shape = `<circle cx="40" cy="40" r="21" fill="#4ba8e8" stroke="#fff" stroke-width="2"/>
        <circle cx="33" cy="32" r="6" fill="#d9f4ff" opacity="0.8"/>
        <path d="M16 44 Q40 58 64 44" fill="none" stroke="#d9f4ff" stroke-width="2.5"/>`;
      break;
    case 'qingfeng_box':
      shape = `<rect x="24" y="20" width="32" height="44" rx="4" fill="#2e8b7d" stroke="#123d36" stroke-width="2"/>
        <line x1="34" y1="12" x2="34" y2="24" stroke="#e0f7f4" stroke-width="3"/>
        <line x1="46" y1="12" x2="46" y2="24" stroke="#e0f7f4" stroke-width="3"/>`;
      break;
    case 'juling_gourd':
      shape = `<circle cx="40" cy="52" r="15" fill="#d99a38" stroke="#5c390b" stroke-width="2"/>
        <circle cx="40" cy="30" r="10" fill="#e8b654" stroke="#5c390b" stroke-width="2"/>
        <rect x="37" y="15" width="6" height="6" fill="#8e281b"/>`;
      break;
    case 'xuantie_mirror':
      shape = `<circle cx="40" cy="40" r="22" fill="#5e6873" stroke="#ffd966" stroke-width="3"/>
        <circle cx="40" cy="40" r="13" fill="#d9e8f5" stroke="#1f1d1a" stroke-width="1.5"/>`;
      break;
    default:
      shape = `<rect x="26" y="14" width="28" height="52" rx="3" fill="#f5d78e" stroke="#8e281b" stroke-width="2"/>
        <polyline points="42,22 34,38 44,38 36,56" fill="none" stroke="#b83b2a" stroke-width="3"/>`;
      break;
  }

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" style="border-radius:10px;background:${bg};border:2px solid ${stroke};box-shadow:0 4px 14px rgba(0,0,0,0.35);flex-shrink:0;">
      <circle cx="40" cy="40" r="34" fill="none" stroke="${stroke}" stroke-width="1" stroke-dasharray="5 4" opacity="0.7"/>
      ${shape}
    </svg>
  `;
}
