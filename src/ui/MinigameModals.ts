import { AudioEngine } from '../core/AudioEngine';
import { addLog } from '../core/GameState';
import { SaveManager } from '../core/SaveManager';
import { SaveData } from '../types/game';
import { showToast } from './Toast';

function grantJadeReward(
  save: SaveData,
  jade: number,
  sourceLabel: string,
  milestoneKey?: string
): number {
  let total = jade;
  if (!save.minigames) {
    save.minigames = { snakeBest: 0, sudokuCleared: 0, matchBest: 0, claimedMilestones: [] };
  }
  if (milestoneKey && !save.minigames.claimedMilestones.includes(milestoneKey)) {
    save.minigames.claimedMilestones.push(milestoneKey);
    total += 1600;
    showToast(`✦ 首次达成试炼成就！额外获赠 1600 仙缘玉（十连）！`, 3600);
  }
  save.immortalJade = (save.immortalJade || 0) + total;
  if (total > 0) {
    addLog(save, `【问道游艺】${sourceLabel}，获得仙缘玉 +${total}！`);
    SaveManager.save(save);
  }
  return total;
}

export function openMinigameHubModal(save: SaveData, onRefresh: () => void): void {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <div class="modal-panel" style="max-width:760px;">
      <div class="modal-header">
        <h2>洞府问道游艺 · 赢取仙缘玉（160玉 = 1抽）</h2>
        <button class="ink-btn ghost" data-close>关闭</button>
      </div>
      <div class="modal-body"></div>
    </div>
  `;

  let cleanupActiveGame: (() => void) | null = null;
  const close = () => {
    if (cleanupActiveGame) cleanupActiveGame();
    AudioEngine.playClick();
    backdrop.remove();
    onRefresh();
  };
  backdrop.querySelector('[data-close]')?.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  document.body.appendChild(backdrop);

  const body = backdrop.querySelector('.modal-body') as HTMLDivElement;

  const renderHub = () => {
    if (cleanupActiveGame) {
      cleanupActiveGame();
      cleanupActiveGame = null;
    }
    const mg = save.minigames || { snakeBest: 0, sudokuCleared: 0, matchBest: 0, claimedMilestones: [] };
    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:6px;">
        <span style="font-size:12px;color:var(--ink-soft);">畅玩三款水墨益智小游戏，按分数实时赢取仙缘玉抽取 R/SR/SSR 本命法宝！</span>
        <span class="tag-pill" style="font-size:13px;">当前仙缘玉：<b>${save.immortalJade || 0}</b></span>
      </div>
      <div class="list-grid">
        <div class="item-card" style="padding:12px;">
          <div>
            <div class="i-head"><span>🐍 灵蛇吞珠（贪吃蛇）</span><span class="tag-pill">最高 ${mg.snakeBest} 分</span></div>
            <p class="i-desc" style="margin:6px 0;">滑动或按方向键操控水墨灵蛇吞噬灵珠。80分=1抽，200分=3抽，400分=6抽，700分=十连！</p>
          </div>
          <button class="ink-btn primary" data-play="snake">开始灵蛇吞珠</button>
        </div>
        <div class="item-card" style="padding:12px;">
          <div>
            <div class="i-head"><span>☯ 河图数独（数独）</span><span class="tag-pill">已破 ${mg.sudokuCleared} 局</span></div>
            <p class="i-desc" style="margin:6px 0;">4×4 入门通关得 2 抽（320玉），6×6 进阶得 5 抽（800玉），9×9 大师得十连（1600玉）！</p>
          </div>
          <button class="ink-btn jade" data-play="sudoku">开启河图数独</button>
        </div>
        <div class="item-card" style="padding:12px;">
          <div>
            <div class="i-head"><span>💎 灵石消消乐（三消）</span><span class="tag-pill">最高 ${mg.matchBest} 分</span></div>
            <p class="i-desc" style="margin:6px 0;">6×6 五行灵石棋盘，限 20 步连消得分！600分=1抽，1500分=3抽，2800分=6抽，4500分=十连！</p>
          </div>
          <button class="ink-btn primary" data-play="match">开始灵石消消乐</button>
        </div>
        <div class="item-card" style="padding:12px;">
          <div>
            <div class="i-head"><span>🔥 炼器 2048（合成）</span><span class="tag-pill">最高 ${mg.merge2048Best || 0} 分</span></div>
            <p class="i-desc" style="margin:6px 0;">4×4 滑动合并灵材（凡铁→玄铁→灵玉→仙金→混沌）！500/1200/2400/4000分 = 1/3/6/10抽！</p>
          </div>
          <button class="ink-btn jade" data-play="2048">开炉炼器 2048</button>
        </div>
      </div>
    `;
    body.querySelector('[data-play="snake"]')?.addEventListener('click', () => startSnake());
    body.querySelector('[data-play="sudoku"]')?.addEventListener('click', () => startSudoku(4));
    body.querySelector('[data-play="match"]')?.addEventListener('click', () => startMatch3());
    body.querySelector('[data-play="2048"]')?.addEventListener('click', () => start2048());
  };

  // ==========================================
  // 小游戏 1：灵蛇吞珠（贪吃蛇）
  // ==========================================
  const startSnake = () => {
    const COLS = 16;
    const ROWS = 11;
    const CELL = 22;
    let snake = [
      { x: 6, y: 5 },
      { x: 5, y: 5 },
      { x: 4, y: 5 },
    ];
    let dir = { x: 1, y: 0 };
    let nextDir = { x: 1, y: 0 };
    let score = 0;
    let over = false;

    const spawnFood = () => {
      let fx = 0;
      let fy = 0;
      do {
        fx = Math.floor(Math.random() * COLS);
        fy = Math.floor(Math.random() * ROWS);
      } while (snake.some((s) => s.x === fx && s.y === fy));
      return { x: fx, y: fy, gold: Math.random() < 0.2 };
    };
    let food = spawnFood();

    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <button class="ink-btn ghost" data-back>← 返回游艺厅</button>
        <span style="font-size:14px;font-weight:700;">得分：<b id="sn-score">0</b>（80/200/400/700分 = 1/3/6/10抽）</span>
      </div>
      <div style="display:flex;gap:14px;align-items:center;justify-content:center;flex-wrap:wrap;">
        <canvas id="sn-canvas" width="${COLS * CELL}" height="${ROWS * CELL}" style="border:2px solid var(--ink);background:#f7f1e3;border-radius:4px;touch-action:none;"></canvas>
        <div style="display:grid;grid-template-columns:repeat(3,48px);gap:6px;">
          <div></div>
          <button class="ink-btn" data-dir="up" style="height:44px;">↑</button>
          <div></div>
          <button class="ink-btn" data-dir="left" style="height:44px;">←</button>
          <button class="ink-btn" data-dir="down" style="height:44px;">↓</button>
          <button class="ink-btn" data-dir="right" style="height:44px;">→</button>
        </div>
      </div>
    `;

    const canvas = body.querySelector('#sn-canvas') as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;
    const scoreEl = body.querySelector('#sn-score')!;

    const setDir = (dx: number, dy: number) => {
      if (dx === -dir.x && dy === -dir.y) return;
      nextDir = { x: dx, y: dy };
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') setDir(0, -1);
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') setDir(0, 1);
      else if (e.code === 'ArrowLeft' || e.code === 'KeyA') setDir(-1, 0);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') setDir(1, 0);
    };
    window.addEventListener('keydown', onKey);

    let sx = 0;
    let sy = 0;
    canvas.addEventListener('pointerdown', (e) => {
      sx = e.clientX;
      sy = e.clientY;
    });
    canvas.addEventListener('pointerup', (e) => {
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      if (Math.hypot(dx, dy) < 16) return;
      if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0);
      else setDir(0, dy > 0 ? 1 : -1);
    });

    body.querySelector('[data-dir="up"]')?.addEventListener('pointerdown', () => setDir(0, -1));
    body.querySelector('[data-dir="down"]')?.addEventListener('pointerdown', () => setDir(0, 1));
    body.querySelector('[data-dir="left"]')?.addEventListener('pointerdown', () => setDir(-1, 0));
    body.querySelector('[data-dir="right"]')?.addEventListener('pointerdown', () => setDir(1, 0));
    body.querySelector('[data-back]')?.addEventListener('click', () => renderHub());

    const draw = () => {
      ctx.fillStyle = '#f7f1e3';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = 'rgba(31,29,26,0.06)';
      for (let x = 0; x <= COLS; x++) {
        ctx.beginPath();
        ctx.moveTo(x * CELL, 0);
        ctx.lineTo(x * CELL, ROWS * CELL);
        ctx.stroke();
      }
      for (let y = 0; y <= ROWS; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * CELL);
        ctx.lineTo(COLS * CELL, y * CELL);
        ctx.stroke();
      }

      // 灵珠
      ctx.beginPath();
      ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, 7, 0, Math.PI * 2);
      ctx.fillStyle = food.gold ? '#c9922b' : '#b83b2a';
      ctx.fill();

      // 灵蛇
      snake.forEach((seg, idx) => {
        ctx.fillStyle = idx === 0 ? '#1f1d1a' : '#2e8b7d';
        ctx.fillRect(seg.x * CELL + 2, seg.y * CELL + 2, CELL - 4, CELL - 4);
      });
    };

    const timer = window.setInterval(() => {
      if (over) return;
      dir = nextDir;
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      if (
        head.x < 0 ||
        head.x >= COLS ||
        head.y < 0 ||
        head.y >= ROWS ||
        snake.some((s) => s.x === head.x && s.y === head.y)
      ) {
        over = true;
        clearInterval(timer);
        if (save.minigames) save.minigames.snakeBest = Math.max(save.minigames.snakeBest, score);
        const pulls = score >= 700 ? 10 : score >= 400 ? 6 : score >= 200 ? 3 : score >= 80 ? 1 : 0;
        const jade = pulls > 0 ? pulls * 160 : Math.min(120, score);
        const total = grantJadeReward(
          save,
          jade,
          `灵蛇吞珠得 ${score} 分`,
          score >= 400 ? 'ms_snake_400' : undefined
        );
        AudioEngine.playBreakthrough();
        showToast(`灵蛇止步！得分 ${score}，获得仙缘玉 +${total}！`, 3200);
        renderHub();
        return;
      }
      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        score += food.gold ? 60 : 20;
        scoreEl.textContent = String(score);
        AudioEngine.playClick();
        food = spawnFood();
      } else {
        snake.pop();
      }
      draw();
    }, 145);

    cleanupActiveGame = () => {
      clearInterval(timer);
      window.removeEventListener('keydown', onKey);
    };
    draw();
  };

  // ==========================================
  // 小游戏 2：河图数独（4×4 / 6×6 / 9×9）
  // ==========================================
  const startSudoku = (size: 4 | 6 | 9) => {
    const base4 = [
      [1, 2, 3, 4],
      [3, 4, 1, 2],
      [2, 1, 4, 3],
      [4, 3, 2, 1],
    ];
    const base6 = [
      [1, 2, 3, 4, 5, 6],
      [4, 5, 6, 1, 2, 3],
      [2, 3, 1, 5, 6, 4],
      [5, 6, 4, 2, 3, 1],
      [3, 1, 2, 6, 4, 5],
      [6, 4, 5, 3, 1, 2],
    ];
    const base9 = [
      [5, 3, 4, 6, 7, 8, 9, 1, 2],
      [6, 7, 2, 1, 9, 5, 3, 4, 8],
      [1, 9, 8, 3, 4, 2, 5, 6, 7],
      [8, 5, 9, 7, 6, 1, 4, 2, 3],
      [4, 2, 6, 8, 5, 3, 7, 9, 1],
      [7, 1, 3, 9, 2, 4, 8, 5, 6],
      [9, 6, 1, 5, 3, 7, 2, 8, 4],
      [2, 8, 7, 4, 1, 9, 6, 3, 5],
      [3, 4, 5, 2, 8, 6, 1, 7, 9],
    ];

    const src = size === 4 ? base4 : size === 6 ? base6 : base9;
    // 随机数字置换，保证每局题目不重样且合法唯一
    const nums = Array.from({ length: size }, (_, i) => i + 1).sort(() => Math.random() - 0.5);
    const solution = src.map((row) => row.map((v) => nums[v - 1]));
    const hideRatio = size === 4 ? 0.45 : size === 6 ? 0.48 : 0.45;
    const fixed: boolean[][] = solution.map((row) => row.map(() => Math.random() >= hideRatio));
    const board: number[][] = solution.map((row, r) => row.map((v, c) => (fixed[r][c] ? v : 0)));
    let selR = -1;
    let selC = -1;

    const rewardJade = size === 4 ? 320 : size === 6 ? 800 : 1600;

    const draw = () => {
      const cellPx = size === 9 ? 28 : size === 6 ? 36 : 46;
      const boxH = size === 9 ? 3 : 2;
      const boxW = size === 4 ? 2 : 3;

      const gridHtml = board
        .map((row, r) =>
          row
            .map((val, c) => {
              const isFix = fixed[r][c];
              const isSel = r === selR && c === selC;
              const wrong = !isFix && val !== 0 && val !== solution[r][c];
              const br = (c + 1) % boxW === 0 && c < size - 1 ? '2px solid var(--ink)' : '1px solid rgba(31,29,26,0.25)';
              const bb = (r + 1) % boxH === 0 && r < size - 1 ? '2px solid var(--ink)' : '1px solid rgba(31,29,26,0.25)';
              return `<button data-scell="${r}:${c}" style="width:${cellPx}px;height:${cellPx}px;border:none;border-right:${br};border-bottom:${bb};background:${
                isSel ? '#f0d8a8' : isFix ? '#e7dcc5' : '#fbf7ee'
              };color:${wrong ? '#b83b2a' : isFix ? '#1f1d1a' : '#2e8b7d'};font-weight:${
                isFix ? 800 : 700
              };font-size:${size === 9 ? 13 : 16}px;font-family:inherit;cursor:pointer;padding:0;">${val || ''}</button>`;
            })
            .join('')
        )
        .join('');

      const padHtml = Array.from({ length: size }, (_, i) => i + 1)
        .map((n) => `<button class="ink-btn" data-snum="${n}" style="min-width:34px;padding:6px 8px;">${n}</button>`)
        .join('');

      body.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px;">
          <button class="ink-btn ghost" data-back>← 返回游艺厅</button>
          <div style="display:flex;gap:6px;">
            <button class="ink-btn ${size === 4 ? 'primary' : ''}" data-sz="4">4×4 (2抽)</button>
            <button class="ink-btn ${size === 6 ? 'primary' : ''}" data-sz="6">6×6 (5抽)</button>
            <button class="ink-btn ${size === 9 ? 'primary' : ''}" data-sz="9">9×9 (十连)</button>
          </div>
          <span class="tag-pill">通关奖 ${rewardJade} 仙缘玉</span>
        </div>
        <div style="display:flex;gap:16px;align-items:center;justify-content:center;flex-wrap:wrap;">
          <div style="display:grid;grid-template-columns:repeat(${size},${cellPx}px);border:2px solid var(--ink);">${gridHtml}</div>
          <div style="max-width:210px;">
            <div style="font-size:12px;color:var(--ink-soft);margin-bottom:8px;">点选空格，再点击数字填入（红字表示与正解冲突）：</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;">${padHtml}<button class="ink-btn ghost" data-snum="0">清格</button></div>
          </div>
        </div>
      `;

      body.querySelector('[data-back]')?.addEventListener('click', () => renderHub());
      body.querySelectorAll('[data-sz]').forEach((b) => {
        b.addEventListener('click', () => startSudoku(Number(b.getAttribute('data-sz')) as 4 | 6 | 9));
      });
      body.querySelectorAll('[data-scell]').forEach((b) => {
        b.addEventListener('click', () => {
          const [r, c] = b.getAttribute('data-scell')!.split(':').map(Number);
          if (fixed[r][c]) return;
          selR = r;
          selC = c;
          draw();
        });
      });
      body.querySelectorAll('[data-snum]').forEach((b) => {
        b.addEventListener('click', () => {
          if (selR < 0 || selC < 0 || fixed[selR][selC]) return;
          board[selR][selC] = Number(b.getAttribute('data-snum'));
          AudioEngine.playClick();
          const solved = board.every((row, r) => row.every((v, c) => v === solution[r][c]));
          if (solved) {
            if (save.minigames) save.minigames.sudokuCleared += 1;
            const total = grantJadeReward(
              save,
              rewardJade,
              `破解 ${size}×${size} 河图数独`,
              size >= 6 ? 'ms_sudoku_6' : undefined
            );
            AudioEngine.playBreakthrough();
            showToast(`河图数独破阵成功！获得仙缘玉 +${total}！`, 3400);
            renderHub();
            return;
          }
          draw();
        });
      });
    };

    draw();
  };

  // ==========================================
  // 小游戏 3：灵石消消乐（6×6 五行三消，限 20 步）
  // ==========================================
  const startMatch3 = () => {
    const N = 6;
    const COLORS = [
      { bg: '#2e8b7d', icon: '剑' },
      { bg: '#d94e28', icon: '火' },
      { bg: '#6b4ce6', icon: '雷' },
      { bg: '#c9922b', icon: '土' },
      { bg: '#2d6fa8', icon: '水' },
    ];
    let grid: number[][] = [];
    let moves = 20;
    let score = 0;
    let sel: { r: number; c: number } | null = null;

    const randTile = () => Math.floor(Math.random() * COLORS.length);
    const findMatches = (g: number[][]): boolean[][] => {
      const m = Array.from({ length: N }, () => Array(N).fill(false));
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N - 2; c++) {
          const v = g[r][c];
          if (v >= 0 && v === g[r][c + 1] && v === g[r][c + 2]) {
            m[r][c] = m[r][c + 1] = m[r][c + 2] = true;
          }
        }
      }
      for (let c = 0; c < N; c++) {
        for (let r = 0; r < N - 2; r++) {
          const v = g[r][c];
          if (v >= 0 && v === g[r + 1][c] && v === g[r + 2][c]) {
            m[r][c] = m[r + 1][c] = m[r + 2][c] = true;
          }
        }
      }
      return m;
    };

    // 初始化无预设三连的棋盘
    grid = Array.from({ length: N }, () => Array.from({ length: N }, randTile));
    for (let k = 0; k < 10; k++) {
      const m = findMatches(grid);
      let any = false;
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (m[r][c]) {
            grid[r][c] = randTile();
            any = true;
          }
        }
      }
      if (!any) break;
    }

    const resolveBoard = (): number => {
      let gained = 0;
      let combo = 1;
      while (true) {
        const m = findMatches(grid);
        let cnt = 0;
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            if (m[r][c]) {
              cnt++;
              grid[r][c] = -1;
            }
          }
        }
        if (cnt === 0) break;
        gained += cnt * (cnt >= 5 ? 110 : cnt >= 4 ? 80 : 55) * combo;
        combo++;
        // 下落补齐
        for (let c = 0; c < N; c++) {
          let write = N - 1;
          for (let r = N - 1; r >= 0; r--) {
            if (grid[r][c] >= 0) {
              grid[write][c] = grid[r][c];
              write--;
            }
          }
          for (let r = write; r >= 0; r--) {
            grid[r][c] = randTile();
          }
        }
      }
      return gained;
    };

    const finishMatch = () => {
      if (save.minigames) save.minigames.matchBest = Math.max(save.minigames.matchBest, score);
      const pulls = score >= 4500 ? 10 : score >= 2800 ? 6 : score >= 1500 ? 3 : score >= 600 ? 1 : 0;
      const jade = pulls > 0 ? pulls * 160 : Math.min(120, Math.round(score / 6));
      const total = grantJadeReward(
        save,
        jade,
        `灵石消消乐得 ${score} 分`,
        score >= 2800 ? 'ms_match_2800' : undefined
      );
      AudioEngine.playBreakthrough();
      showToast(`灵石消消乐结算！得分 ${score}，获得仙缘玉 +${total}！`, 3400);
      renderHub();
    };

    const draw = () => {
      const cells = grid
        .map((row, r) =>
          row
            .map((v, c) => {
              const info = COLORS[v] || COLORS[0];
              const isSel = sel && sel.r === r && sel.c === c;
              return `<button data-mcell="${r}:${c}" style="width:40px;height:40px;border-radius:7px;border:${
                isSel ? '2.5px solid #ffd35c' : '1.5px solid #1f1d1a'
              };background:${info.bg};color:#f4efe2;font-family:inherit;font-weight:700;font-size:15px;cursor:pointer;box-shadow:${
                isSel ? '0 0 10px #ffd35c' : '0 2px 4px rgba(0,0,0,0.2)'
              };">${info.icon}</button>`;
            })
            .join('')
        )
        .join('');

      body.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <button class="ink-btn ghost" data-back>← 返回游艺厅</button>
          <span style="font-size:13px;font-weight:700;">剩余步数：<b>${moves}</b> · 当前得分：<b>${score}</b></span>
          <button class="ink-btn" data-end>提前结算</button>
        </div>
        <div style="display:flex;gap:16px;align-items:center;justify-content:center;flex-wrap:wrap;">
          <div style="display:grid;grid-template-columns:repeat(${N},40px);gap:4px;padding:8px;background:#e8dfca;border:2px solid var(--ink);border-radius:6px;">${cells}</div>
          <div style="max-width:200px;font-size:12px;color:var(--ink-soft);line-height:1.6;">
            点击两颗相邻灵石交换消除，连消 Combo 分数翻倍！<br/>
            · 600分 = 1抽 (160玉)<br/>
            · 1500分 = 3抽 (480玉)<br/>
            · 2800分 = 6抽 (960玉)<br/>
            · 4500分 = 十连 (1600玉)
          </div>
        </div>
      `;

      body.querySelector('[data-back]')?.addEventListener('click', () => renderHub());
      body.querySelector('[data-end]')?.addEventListener('click', () => finishMatch());
      body.querySelectorAll('[data-mcell]').forEach((b) => {
        b.addEventListener('click', () => {
          const [r, c] = b.getAttribute('data-mcell')!.split(':').map(Number);
          if (!sel) {
            sel = { r, c };
            AudioEngine.playClick();
            draw();
            return;
          }
          if (sel.r === r && sel.c === c) {
            sel = null;
            draw();
            return;
          }
          const isAdj = Math.abs(sel.r - r) + Math.abs(sel.c - c) === 1;
          if (!isAdj) {
            sel = { r, c };
            draw();
            return;
          }
          // 尝试交换
          const tmp = grid[sel.r][sel.c];
          grid[sel.r][sel.c] = grid[r][c];
          grid[r][c] = tmp;
          const pts = resolveBoard();
          if (pts === 0) {
            // 还原
            grid[r][c] = grid[sel.r][sel.c];
            grid[sel.r][sel.c] = tmp;
            sel = null;
            showToast('无法构成三连消除！', 1100);
            draw();
            return;
          }
          score += pts;
          moves -= 1;
          sel = null;
          AudioEngine.playHit(pts >= 220);
          if (moves <= 0) {
            finishMatch();
            return;
          }
          draw();
        });
      });
    };

    draw();
  };

  // ==========================================
  // 小游戏 4：炼器 2048（水墨灵材合成）
  // ==========================================
  const start2048 = () => {
    const N = 4;
    const LABELS: Record<number, { text: string; bg: string }> = {
      2: { text: '凡铁', bg: '#dcd3be' },
      4: { text: '精钢', bg: '#cbbda0' },
      8: { text: '玄铁', bg: '#84b59f' },
      16: { text: '青玉', bg: '#2e8b7d' },
      32: { text: '赤铜', bg: '#d97838' },
      64: { text: '炎晶', bg: '#d94e28' },
      128: { text: '紫雷', bg: '#6b4ce6' },
      256: { text: '仙金', bg: '#c9922b' },
      512: { text: '星辰', bg: '#9e2a4b' },
      1024: { text: '鸿蒙', bg: '#7d2222' },
      2048: { text: '混沌', bg: '#1f1d1a' },
    };
    const board: number[][] = Array.from({ length: N }, () => Array(N).fill(0));
    let score = 0;

    const addTile = () => {
      const empties: [number, number][] = [];
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (board[r][c] === 0) empties.push([r, c]);
        }
      }
      if (empties.length === 0) return;
      const [r, c] = empties[Math.floor(Math.random() * empties.length)];
      board[r][c] = Math.random() < 0.85 ? 2 : 4;
    };
    addTile();
    addTile();

    const slideLine = (line: number[]): { out: number[]; pts: number; moved: boolean } => {
      const compact = line.filter((v) => v > 0);
      const out: number[] = [];
      let pts = 0;
      for (let i = 0; i < compact.length; i++) {
        if (i + 1 < compact.length && compact[i] === compact[i + 1]) {
          const merged = compact[i] * 2;
          out.push(merged);
          pts += merged;
          i++;
        } else {
          out.push(compact[i]);
        }
      }
      while (out.length < N) out.push(0);
      const moved = out.some((v, idx) => v !== line[idx]);
      return { out, pts, moved };
    };

    const move = (dir: 'left' | 'right' | 'up' | 'down') => {
      let movedAny = false;
      let gained = 0;
      for (let i = 0; i < N; i++) {
        const line: number[] = [];
        for (let j = 0; j < N; j++) {
          if (dir === 'left') line.push(board[i][j]);
          else if (dir === 'right') line.push(board[i][N - 1 - j]);
          else if (dir === 'up') line.push(board[j][i]);
          else line.push(board[N - 1 - j][i]);
        }
        const res = slideLine(line);
        if (res.moved) movedAny = true;
        gained += res.pts;
        for (let j = 0; j < N; j++) {
          const v = res.out[j];
          if (dir === 'left') board[i][j] = v;
          else if (dir === 'right') board[i][N - 1 - j] = v;
          else if (dir === 'up') board[j][i] = v;
          else board[N - 1 - j][i] = v;
        }
      }
      if (!movedAny) return;
      score += gained;
      addTile();
      AudioEngine.playClick();
      draw();
    };

    const finish2048 = () => {
      if (save.minigames) save.minigames.merge2048Best = Math.max(save.minigames.merge2048Best || 0, score);
      const pulls = score >= 4000 ? 10 : score >= 2400 ? 6 : score >= 1200 ? 3 : score >= 500 ? 1 : 0;
      const jade = pulls > 0 ? pulls * 160 : Math.min(120, Math.round(score / 5));
      const total = grantJadeReward(
        save,
        jade,
        `炼器 2048 得 ${score} 分`,
        score >= 2400 ? 'ms_2048_2400' : undefined
      );
      AudioEngine.playBreakthrough();
      showToast(`炼器收炉！得分 ${score}，获得仙缘玉 +${total}！`, 3400);
      renderHub();
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') move('up');
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') move('down');
      else if (e.code === 'ArrowLeft' || e.code === 'KeyA') move('left');
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') move('right');
    };
    window.addEventListener('keydown', onKey);
    cleanupActiveGame = () => window.removeEventListener('keydown', onKey);

    const draw = () => {
      const cells = board
        .flat()
        .map((v) => {
          const info = LABELS[v] || { text: v > 0 ? String(v) : '', bg: '#efe8d6' };
          const lightText = v >= 16;
          return `<div style="width:52px;height:52px;border-radius:6px;border:1.5px solid rgba(31,29,26,0.28);background:${info.bg};color:${
            lightText ? '#fffdf5' : '#1f1d1a'
          };display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;font-size:13px;">
            <span>${info.text}</span>
            ${v > 0 ? `<small style="font-size:9px;opacity:0.8;">${v}</small>` : ''}
          </div>`;
        })
        .join('');

      body.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <button class="ink-btn ghost" data-back>← 返回游艺厅</button>
          <span style="font-size:13px;font-weight:700;">炼器得分：<b>${score}</b>（500/1200/2400/4000分 = 1/3/6/10抽）</span>
          <button class="ink-btn primary" data-end2048>收炉结算</button>
        </div>
        <div style="display:flex;gap:16px;align-items:center;justify-content:center;flex-wrap:wrap;">
          <div id="g2048-board" style="display:grid;grid-template-columns:repeat(4,52px);gap:5px;padding:8px;background:#e2d7be;border:2px solid var(--ink);border-radius:6px;touch-action:none;">${cells}</div>
          <div style="display:grid;grid-template-columns:repeat(3,46px);gap:6px;">
            <div></div><button class="ink-btn" data-m="up" style="height:42px;">↑</button><div></div>
            <button class="ink-btn" data-m="left" style="height:42px;">←</button>
            <button class="ink-btn" data-m="down" style="height:42px;">↓</button>
            <button class="ink-btn" data-m="right" style="height:42px;">→</button>
          </div>
        </div>
      `;

      body.querySelector('[data-back]')?.addEventListener('click', () => renderHub());
      body.querySelector('[data-end2048]')?.addEventListener('click', () => finish2048());
      body.querySelectorAll('[data-m]').forEach((b) => {
        b.addEventListener('click', () => move(b.getAttribute('data-m') as 'left' | 'right' | 'up' | 'down'));
      });
      const boardEl = body.querySelector('#g2048-board') as HTMLElement;
      let sx = 0;
      let sy = 0;
      boardEl.addEventListener('pointerdown', (e) => {
        sx = e.clientX;
        sy = e.clientY;
      });
      boardEl.addEventListener('pointerup', (e) => {
        const dx = e.clientX - sx;
        const dy = e.clientY - sy;
        if (Math.hypot(dx, dy) < 18) return;
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
        else move(dy > 0 ? 'down' : 'up');
      });
    };

    draw();
  };

  renderHub();
}
