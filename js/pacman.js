/* ==========================================================================
   Orbital Pac-Man — Crisp, Smooth, Zero-Dependency Mini Arcade
   - 19×21 classic symmetric maze with wrap tunnels & power pellets
   - Input-buffered grid turning so controls feel snappy & effortless
   - Starts paused at READY, auto-pauses off-screen or when tab is hidden
   - Optional Web Audio retro chomp SFX (muted by default)
   - High score persisted in localStorage
   ========================================================================== */

const TILE = 22;
const COLS = 19;
const ROWS = 21;
const LOGIC_W = COLS * TILE; // 418
const LOGIC_H = ROWS * TILE; // 462

// Legend: # wall, . pellet, o power pellet, ' ' empty, - ghost gate
const MAZE_TEMPLATE = [
  '###################',
  '#........#........#',
  '#o##.###.#.###.##o#',
  '#.................#',
  '#.##.#.#####.#.##.#',
  '#....#...#...#....#',
  '####.### # ###.####',
  '   #.#       #.#   ',
  '####.# ##-## #.####',
  '    .  #   #  .    ',
  '####.# ##### #.####',
  '   #.#       #.#   ',
  '####.# ##### #.####',
  '#........#........#',
  '#.##.###.#.###.##.#',
  '#o.#..... .....#.o#',
  '#.##.#.#####.#.##.#',
  '#....#...#...#....#',
  '#.######.#.######.#',
  '#.................#',
  '###################',
];

const DIRS = {
  up:    { x: 0, y: -1, angle: -Math.PI / 2 },
  down:  { x: 0, y: 1, angle: Math.PI / 2 },
  left:  { x: -1, y: 0, angle: Math.PI },
  right: { x: 1, y: 0, angle: 0 },
};

const GHOST_COLORS = ['#fb7185', '#c084fc', '#22d3ee', '#fbbf24'];
const GHOST_COLORS_LIGHT = ['#e11d48', '#7c3aed', '#0284c7', '#d97706'];
const HS_KEY = 'ng_orbital_pacman_hs';

export function initPacman() {
  const canvas = document.getElementById('pacman-canvas');
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) return;

  const scoreEl = document.getElementById('pac-score');
  const highEl = document.getElementById('pac-high');
  const livesEl = document.getElementById('pac-lives');
  const levelEl = document.getElementById('pac-level');
  const statusEl = document.getElementById('pac-status');
  const playBtn = document.getElementById('pac-play-btn');
  const resetBtn = document.getElementById('pac-reset-btn');
  const sfxBtn = document.getElementById('pac-sfx-btn');
  const dpadWrap = document.getElementById('pac-dpad');
  const stageEl = document.getElementById('arcade');

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = LOGIC_W * dpr;
  canvas.height = LOGIC_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  let grid = [];
  let pelletsLeft = 0;
  let score = 0;
  let highScore = 0;
  try {
    highScore = Number(localStorage.getItem(HS_KEY) || 0) || 0;
  } catch {
    highScore = 0;
  }
  let lives = 3;
  let level = 1;
  let mode = 'ready'; // 'ready' | 'playing' | 'paused' | 'gameover'
  let frightenedTimer = 0;
  let ghostCombo = 0;
  let animClock = 0;
  let rafId = null;
  let lastTime = 0;
  let sfxEnabled = false;
  let audioCtx = null;

  const player = {
    x: 9,
    y: 15,
    dir: DIRS.left,
    nextDir: DIRS.left,
    speed: 5.6,
    mouth: 0.25,
  };

  let ghosts = [];

  function playTone(freq, duration = 0.06, type = 'square', gainVal = 0.04) {
    if (!sfxEnabled) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = gainVal;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
      osc.stop(audioCtx.currentTime + duration);
    } catch {
      /* ignore audio block */
    }
  }

  function buildMaze() {
    pelletsLeft = 0;
    grid = MAZE_TEMPLATE.map((row) =>
      row.split('').map((ch) => {
        if (ch === '.' || ch === 'o') pelletsLeft++;
        return ch;
      }),
    );
  }

  function resetPositions() {
    player.x = 9;
    player.y = 15;
    player.dir = DIRS.left;
    player.nextDir = DIRS.left;
    frightenedTimer = 0;
    ghostCombo = 0;

    // 4 ghosts — rapid staggered exit for high-intensity arcade pacing
    ghosts = [
      { x: 9, y: 7, homeX: 9, homeY: 9, dir: DIRS.left, color: GHOST_COLORS[0], release: 0, inHouse: false, lastTileKey: '' },
      { x: 8, y: 9, homeX: 8, homeY: 9, dir: DIRS.up, color: GHOST_COLORS[1], release: 0.7, inHouse: true, lastTileKey: '' },
      { x: 9, y: 9, homeX: 9, homeY: 9, dir: DIRS.up, color: GHOST_COLORS[2], release: 1.5, inHouse: true, lastTileKey: '' },
      { x: 10, y: 9, homeX: 10, homeY: 9, dir: DIRS.up, color: GHOST_COLORS[3], release: 2.3, inHouse: true, lastTileKey: '' },
    ];
  }

  function startNewGame() {
    score = 0;
    lives = 3;
    level = 1;
    buildMaze();
    resetPositions();
    mode = 'playing';
    syncHUD('Game on — clear the maze!');
    startLoop();
  }

  function syncHUD(statusText) {
    if (scoreEl) scoreEl.textContent = String(score);
    if (highEl) highEl.textContent = String(highScore);
    if (livesEl) livesEl.textContent = '●'.repeat(Math.max(0, lives)) || '0';
    if (levelEl) levelEl.textContent = String(level);
    if (statusEl && statusText) statusEl.textContent = statusText;
    if (playBtn) {
      playBtn.textContent =
        mode === 'playing'
          ? 'Pause'
          : mode === 'paused'
            ? 'Resume'
            : mode === 'gameover'
              ? 'Play Again'
              : 'Play';
    }
  }

  function tileAt(cx, cy) {
    const wrappedX = ((cx % COLS) + COLS) % COLS;
    if (cy < 0 || cy >= ROWS) return '#';
    return grid[cy][wrappedX];
  }

  function isWalkable(cx, cy, allowGate = false) {
    const t = tileAt(cx, cy);
    if (t === '#') return false;
    if (t === '-' && !allowGate) return false;
    return true;
  }

  function addScore(pts) {
    score += pts;
    if (score > highScore) {
      highScore = score;
      try {
        localStorage.setItem(HS_KEY, String(highScore));
      } catch {
        /* ignore */
      }
    }
  }

  function updatePlayer(dt) {
    const speed = player.speed + Math.min(1.6, (level - 1) * 0.3);
    const step = speed * dt;

    // Input-buffered turning around tile centers
    const cx = Math.round(player.x);
    const cy = Math.round(player.y);
    const nearCenter = Math.hypot(player.x - cx, player.y - cy) < Math.max(0.18, step * 1.1);

    if (nearCenter) {
      if (player.nextDir !== player.dir && isWalkable(cx + player.nextDir.x, cy + player.nextDir.y, false)) {
        player.x = cx;
        player.y = cy;
        player.dir = player.nextDir;
      }
      if (!isWalkable(cx + player.dir.x, cy + player.dir.y, false)) {
        player.x = cx;
        player.y = cy;
        return;
      }
    }

    player.x += player.dir.x * step;
    player.y += player.dir.y * step;

    // Horizontal wrap tunnel
    if (player.x < -0.5) player.x = COLS - 0.5;
    if (player.x > COLS - 0.5) player.x = -0.5;

    // Consume pellets
    const px = ((Math.round(player.x) % COLS) + COLS) % COLS;
    const py = Math.round(player.y);
    if (py >= 0 && py < ROWS) {
      const cell = grid[py][px];
      if (cell === '.') {
        grid[py][px] = ' ';
        pelletsLeft--;
        addScore(10);
        playTone(460, 0.04, 'triangle', 0.03);
      } else if (cell === 'o') {
        grid[py][px] = ' ';
        pelletsLeft--;
        addScore(50);
        frightenedTimer = Math.max(2.8, 4.5 - (level - 1) * 0.35);
        ghostCombo = 0;
        playTone(260, 0.14, 'sine', 0.055);
      }
    }

    if (pelletsLeft <= 0) {
      level++;
      addScore(250);
      buildMaze();
      resetPositions();
      playTone(660, 0.18, 'triangle', 0.05);
      syncHUD(`Sector ${level} unlocked!`);
    }
  }

  function updateGhosts(dt) {
    if (frightenedTimer > 0) frightenedTimer = Math.max(0, frightenedTimer - dt);
    const baseSpeed = 4.35 + Math.min(2.6, (level - 1) * 0.42);

    for (let gi = 0; gi < ghosts.length; gi++) {
      const g = ghosts[gi];
      if (g.release > 0) {
        g.release -= dt;
        continue;
      }

      if (g.inHouse) {
        // Guide briskly out through gate to row 7
        const tx = 9;
        const ty = 7;
        const s = 4.4 * dt;
        if (Math.abs(g.x - tx) > 0.08) g.x += Math.sign(tx - g.x) * Math.min(s, Math.abs(tx - g.x));
        else if (Math.abs(g.y - ty) > 0.08) g.y += Math.sign(ty - g.y) * Math.min(s, Math.abs(ty - g.y));
        else {
          g.x = tx;
          g.y = ty;
          g.inHouse = false;
          g.lastTileKey = '';
          g.dir = Math.random() < 0.5 ? DIRS.left : DIRS.right;
        }
        continue;
      }

      const speed = frightenedTimer > 0 ? baseSpeed * 0.68 : baseSpeed;
      const step = speed * dt;
      const cx = Math.round(g.x);
      const cy = Math.round(g.y);
      const tileKey = `${cx},${cy}`;
      const atCenter = Math.hypot(g.x - cx, g.y - cy) < Math.max(0.14, step * 0.95);

      if (atCenter && g.lastTileKey !== tileKey) {
        g.lastTileKey = tileKey;
        g.x = cx;
        g.y = cy;
        const revX = -g.dir.x;
        const revY = -g.dir.y;
        const options = Object.values(DIRS).filter(
          (d) => isWalkable(cx + d.x, cy + d.y, false) && !(d.x === revX && d.y === revY),
        );
        const choices = options.length
          ? options
          : Object.values(DIRS).filter((d) => isWalkable(cx + d.x, cy + d.y, false));

        if (choices.length > 0) {
          if (frightenedTimer > 0) {
            // Run away from player
            choices.sort((a, b) => {
              const da = Math.hypot(cx + a.x - player.x, cy + a.y - player.y);
              const db = Math.hypot(cx + b.x - player.x, cy + b.y - player.y);
              return db - da;
            });
            g.dir = choices[0];
          } else {
            // Coordinated 4-ghost hard-mode AI:
            // 0 Coral: direct greedy chase (92%)
            // 1 Violet: ambush 3 tiles ahead of Pac-Man (88%)
            // 2 Cyan: pincer flank mirroring Coral through Pac-Man (82%)
            // 3 Amber: hunts from afar, retreats slightly when close (78%)
            const lead = ghosts[0];
            const chance = [0.92, 0.88, 0.82, 0.78][gi] ?? 0.8;
            if (Math.random() < chance) {
              let tx = player.x;
              let ty = player.y;
              if (gi === 1) {
                tx = player.x + player.dir.x * 3;
                ty = player.y + player.dir.y * 3;
              } else if (gi === 2 && lead) {
                const aheadX = player.x + player.dir.x * 2;
                const aheadY = player.y + player.dir.y * 2;
                tx = aheadX + (aheadX - lead.x);
                ty = aheadY + (aheadY - lead.y);
              } else if (gi === 3 && Math.hypot(g.x - player.x, g.y - player.y) < 5) {
                tx = 1;
                ty = ROWS - 2;
              }
              choices.sort((a, b) => {
                const da = Math.hypot(cx + a.x - tx, cy + a.y - ty);
                const db = Math.hypot(cx + b.x - tx, cy + b.y - ty);
                return da - db;
              });
              g.dir = choices[0];
            } else {
              g.dir = choices[Math.floor(Math.random() * choices.length)];
            }
          }
        }
      }

      g.x += g.dir.x * step;
      g.y += g.dir.y * step;
      if (g.x < -0.5) { g.x = COLS - 0.5; g.lastTileKey = ''; }
      if (g.x > COLS - 0.5) { g.x = -0.5; g.lastTileKey = ''; }

      // Collision check
      if (Math.hypot(g.x - player.x, g.y - player.y) < 0.62) {
        if (frightenedTimer > 0) {
          ghostCombo++;
          addScore(200 * Math.pow(2, ghostCombo - 1));
          g.x = g.homeX;
          g.y = g.homeY;
          g.inHouse = true;
          g.lastTileKey = '';
          g.release = 1.2;
          playTone(740, 0.12, 'square', 0.045);
          syncHUD(`Ghost cleared! +${200 * Math.pow(2, ghostCombo - 1)}`);
        } else {
          lives--;
          playTone(150, 0.25, 'sawtooth', 0.05);
          if (lives <= 0) {
            mode = 'gameover';
            syncHUD(`Game over — score ${score}`);
            stopLoop();
            draw();
            return;
          }
          resetPositions();
          syncHUD(`${lives} ${lives === 1 ? 'life' : 'lives'} remaining`);
          return;
        }
      }
    }
  }

  function draw() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const pal = isLight
      ? {
          bg: '#f4f1ea',
          grid: 'rgba(15, 23, 42, 0.055)',
          wallFill: 'rgba(3, 105, 161, 0.18)',
          wallStroke: 'rgba(3, 105, 161, 0.78)',
          gate: 'rgba(67, 56, 202, 0.78)',
          pellet: 'rgba(15, 23, 42, 0.78)',
          powerRgb: '2, 132, 199',
          pacFill: '#f59e0b',
          pacStroke: '#b45309',
          ghosts: GHOST_COLORS_LIGHT,
          fright: '#1d4ed8',
          frightWarn: '#64748b',
          eyeRim: 'rgba(15, 23, 42, 0.25)',
          overlay: 'rgba(243, 241, 236, 0.56)',
          title: '#0f172a',
          sub: '#0369a1',
        }
      : {
          bg: '#04060b',
          grid: 'rgba(56, 189, 248, 0.045)',
          wallFill: 'rgba(14, 165, 233, 0.12)',
          wallStroke: 'rgba(56, 189, 248, 0.55)',
          gate: 'rgba(129, 140, 248, 0.7)',
          pellet: 'rgba(226, 232, 240, 0.85)',
          powerRgb: '56, 189, 248',
          pacFill: '#fbbf24',
          pacStroke: null,
          ghosts: GHOST_COLORS,
          fright: '#2563eb',
          frightWarn: '#94a3b8',
          eyeRim: null,
          overlay: 'rgba(4, 6, 11, 0.56)',
          title: '#f1f5f9',
          sub: '#7dd3fc',
        };

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, LOGIC_W, LOGIC_H);

    // Subtle drafting / cosmic grid backdrop
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let x = 0; x <= COLS; x++) {
      ctx.beginPath();
      ctx.moveTo(x * TILE, 0);
      ctx.lineTo(x * TILE, LOGIC_H);
      ctx.stroke();
    }
    if (isLight) {
      for (let y = 0; y <= ROWS; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * TILE);
        ctx.lineTo(LOGIC_W, y * TILE);
        ctx.stroke();
      }
    }

    // Walls, gate, pellets
    const pulse = 0.72 + Math.sin(animClock * 3.2) * 0.28; // gentle <= 0.5Hz pulse
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = grid[r][c];
        const x = c * TILE;
        const y = r * TILE;
        if (ch === '#') {
          ctx.fillStyle = pal.wallFill;
          ctx.strokeStyle = pal.wallStroke;
          ctx.lineWidth = 1.25;
          roundRect(ctx, x + 2, y + 2, TILE - 4, TILE - 4, 4);
          ctx.fill();
          ctx.stroke();
        } else if (ch === '-') {
          ctx.fillStyle = pal.gate;
          ctx.fillRect(x, y + TILE / 2 - 2, TILE, 4);
        } else if (ch === '.') {
          ctx.fillStyle = pal.pellet;
          ctx.beginPath();
          ctx.arc(x + TILE / 2, y + TILE / 2, 2.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (ch === 'o') {
          ctx.fillStyle = `rgba(${pal.powerRgb}, ${pulse.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(x + TILE / 2, y + TILE / 2, 5.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Pac-Man
    const px = player.x * TILE + TILE / 2;
    const py = player.y * TILE + TILE / 2;
    const mouthOpen = mode === 'playing' ? 0.08 + Math.abs(Math.sin(animClock * 11)) * 0.28 : 0.22;
    const a = player.dir.angle;
    ctx.fillStyle = pal.pacFill;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, TILE * 0.41, a + mouthOpen * Math.PI, a + (2 - mouthOpen) * Math.PI);
    ctx.closePath();
    ctx.fill();
    if (pal.pacStroke) {
      ctx.strokeStyle = pal.pacStroke;
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }

    // Ghosts
    const warn = frightenedTimer > 0 && frightenedTimer < 2.0 && Math.floor(animClock * 2.5) % 2 === 0;
    ghosts.forEach((g, gi) => {
      const gx = g.x * TILE + TILE / 2;
      const gy = g.y * TILE + TILE / 2;
      const rad = TILE * 0.39;
      ctx.fillStyle = frightenedTimer > 0 ? (warn ? pal.frightWarn : pal.fright) : pal.ghosts[gi % pal.ghosts.length];
      ctx.beginPath();
      ctx.arc(gx, gy - 1.5, rad, Math.PI, 0, false);
      ctx.lineTo(gx + rad, gy + rad - 1);
      ctx.lineTo(gx + rad * 0.45, gy + rad - 4);
      ctx.lineTo(gx, gy + rad - 1);
      ctx.lineTo(gx - rad * 0.45, gy + rad - 4);
      ctx.lineTo(gx - rad, gy + rad - 1);
      ctx.closePath();
      ctx.fill();

      // Eyes
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(gx - 3.2, gy - 2.5, 2.2, 0, Math.PI * 2);
      ctx.arc(gx + 3.2, gy - 2.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      if (pal.eyeRim) {
        ctx.strokeStyle = pal.eyeRim;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.arc(gx - 3.2, gy - 2.5, 2.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(gx + 3.2, gy - 2.5, 2.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(gx - 3.2 + g.dir.x * 0.9, gy - 2.5 + g.dir.y * 0.9, 1.1, 0, Math.PI * 2);
      ctx.arc(gx + 3.2 + g.dir.x * 0.9, gy - 2.5 + g.dir.y * 0.9, 1.1, 0, Math.PI * 2);
      ctx.fill();
    });

    // Subtle overlay when not actively playing
    if (mode !== 'playing') {
      ctx.fillStyle = pal.overlay;
      ctx.fillRect(0, 0, LOGIC_W, LOGIC_H);
      ctx.fillStyle = pal.title;
      ctx.font = '700 22px "Space Grotesk", system-ui, sans-serif';
      ctx.textAlign = 'center';
      const label =
        mode === 'ready' ? 'PRESS PLAY' : mode === 'paused' ? 'PAUSED' : 'GAME OVER';
      ctx.fillText(label, LOGIC_W / 2, LOGIC_H / 2 - 4);
      ctx.fillStyle = pal.sub;
      ctx.font = '500 12px "JetBrains Mono", monospace';
      ctx.fillText(
        mode === 'gameover' ? `FINAL SCORE: ${score}` : 'DOUBLE-TAP TO PLAY · SWIPE',
        LOGIC_W / 2,
        LOGIC_H / 2 + 20,
      );
    }
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function tick(now) {
    rafId = null;
    if (mode !== 'playing' || document.hidden) return;
    const rawDt = lastTime ? (now - lastTime) / 1000 : 0.016;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    lastTime = now;
    animClock += dt;

    updatePlayer(dt);
    if (mode === 'playing') updateGhosts(dt);
    syncHUD();
    draw();

    if (mode === 'playing') rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (rafId || mode !== 'playing' || document.hidden) return;
    lastTime = 0;
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  let lastToggleAt = 0;

  function togglePlay() {
    const now = Date.now();
    if (now - lastToggleAt < 220) return;
    lastToggleAt = now;
    if (mode === 'ready' || mode === 'gameover') {
      startNewGame();
    } else if (mode === 'playing') {
      mode = 'paused';
      stopLoop();
      syncHUD('Paused');
      draw();
    } else if (mode === 'paused') {
      mode = 'playing';
      syncHUD('Resumed');
      startLoop();
    }
  }

  function queueDir(dirName) {
    if (!DIRS[dirName]) return;
    if (mode === 'ready') startNewGame();
    player.nextDir = DIRS[dirName];
  }

  playBtn?.addEventListener('click', togglePlay);
  resetBtn?.addEventListener('click', () => {
    startNewGame();
  });
  sfxBtn?.addEventListener('click', () => {
    sfxEnabled = !sfxEnabled;
    sfxBtn.textContent = sfxEnabled ? 'SFX: On' : 'SFX: Off';
    sfxBtn.setAttribute('aria-label', sfxEnabled ? 'Mute game sound effects' : 'Enable game sound effects');
    if (sfxEnabled) playTone(520, 0.07, 'triangle', 0.04);
  });

  dpadWrap?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-dir]');
    if (btn) queueDir(btn.dataset.dir);
  });

  // Expanded touch swipe zone across the entire Pac-Man card (#arcade-panel-pac)
  // so swipes work even outside the maze frame without scrolling the page,
  // plus double-tap on the game frame to Play / Pause / Resume!
  const swipeZone = document.getElementById('arcade-panel-pac') || canvas;
  const SWIPE_THRESHOLD = 18;
  let swipeId = null;
  let swipeX = 0;
  let swipeY = 0;
  let swipeMoved = false;
  let swipeStartedOnCanvas = false;
  let lastSwipeDir = '';
  let lastTapAt = 0;

  swipeZone.addEventListener(
    'touchstart',
    (e) => {
      if (e.changedTouches.length === 0) return;
      if (e.target.closest('button')) return;
      const t = e.changedTouches[0];
      swipeId = t.identifier;
      swipeX = t.clientX;
      swipeY = t.clientY;
      swipeMoved = false;
      swipeStartedOnCanvas = e.target === canvas;
      lastSwipeDir = '';
    },
    { passive: true },
  );

  swipeZone.addEventListener(
    'touchmove',
    (e) => {
      if (swipeId === null) return;
      let t = null;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === swipeId) {
          t = e.changedTouches[i];
          break;
        }
      }
      if (!t) return;
      // Lock page scrolling during any gesture started inside the Pac-Man touch area
      e.preventDefault();
      const dx = t.clientX - swipeX;
      const dy = t.clientY - swipeY;
      if (Math.hypot(dx, dy) < SWIPE_THRESHOLD) return;

      swipeMoved = true;
      const dir = Math.abs(dx) >= Math.abs(dy)
        ? (dx > 0 ? 'right' : 'left')
        : (dy > 0 ? 'down' : 'up');

      if (dir !== lastSwipeDir) {
        queueDir(dir);
        lastSwipeDir = dir;
      }
      // Reset origin so continuous corner swipes respond immediately
      swipeX = t.clientX;
      swipeY = t.clientY;
    },
    { passive: false },
  );

  const endSwipe = () => {
    if (swipeId !== null && swipeStartedOnCanvas && !swipeMoved) {
      const now = Date.now();
      if (now - lastTapAt <= 320) {
        lastTapAt = 0;
        togglePlay();
      } else {
        lastTapAt = now;
      }
    }
    swipeId = null;
    swipeMoved = false;
    swipeStartedOnCanvas = false;
    lastSwipeDir = '';
  };
  swipeZone.addEventListener('touchend', endSwipe, { passive: true });
  swipeZone.addEventListener('touchcancel', () => {
    swipeId = null;
    swipeMoved = false;
    swipeStartedOnCanvas = false;
    lastSwipeDir = '';
  }, { passive: true });

  // Desktop double-click on the Pac-Man frame also toggles Play / Pause / Resume
  canvas.addEventListener('dblclick', () => togglePlay());

  document.addEventListener('keydown', (e) => {
    if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
    const map = {
      ArrowUp: 'up', w: 'up', W: 'up',
      ArrowDown: 'down', s: 'down', S: 'down',
      ArrowLeft: 'left', a: 'left', A: 'left',
      ArrowRight: 'right', d: 'right', D: 'right',
    };
    const dir = map[e.key];
    if (!dir) return;
    if (mode === 'playing' || document.activeElement === canvas) {
      e.preventDefault();
      queueDir(dir);
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && mode === 'playing') {
      mode = 'paused';
      stopLoop();
      syncHUD('Paused (tab inactive)');
      draw();
    }
  });

  if (stageEl) {
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting && mode === 'playing') {
          mode = 'paused';
          stopLoop();
          syncHUD('Paused (off-screen)');
          draw();
        }
      },
      { threshold: 0.05 },
    );
    io.observe(stageEl);
  }

  // Redraw immediately whenever theme switches so Pac-Man stays uniform in light/dark mode
  const themeObserver = new MutationObserver(() => draw());
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  // Initial static preview
  buildMaze();
  resetPositions();
  syncHUD('Press Play, swipe, or use arrows');
  draw();
}
