/* ==========================================================================
   AIR HOCKEY — Buttery-Smooth Orbital Air Hockey (Zero-Dependency Canvas 2D)
   Inspired by Glow Hockey (crisp glowing rails, multi-touch 2P, fluid trails),
   Shufflepuck Café (momentum-transfer smashes & smart human-like AI),
   and real arcade table physics (8x CCD sub-stepping, rounded corner arcs,
   goalpost pins, zero tunneling, pre-cached offscreen rink).
   ========================================================================== */

const W = 456;
const H = 570;
const WALL = 14;
const CORNER_R = 54;
const GOAL_W = 160;
const GOAL_X0 = (W - GOAL_W) * 0.5;
const GOAL_X1 = (W + GOAL_W) * 0.5;
const POST_R = 7;

const PUCK_R = 16;
const MALLET_R = 26;
const WIN_SCORE = 7;

const MAX_PUCK_SPEED = 1420;
const MAX_MALLET_SPEED = 1550;
const FRICTION_POW = 0.86; // smooth near-zero air-cushion drag per second
const MAX_SPARKS = 64;
const MAX_RINGS = 12;

const WINS_KEY = 'ng_hockey_wins_v1';
const STREAK_KEY = 'ng_hockey_streak_v1';

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function rand(lo, hi) { return lo + Math.random() * (hi - lo); }

function getPalette(light) {
  if (light) {
    return {
      bgOuter: '#ebe6dc',
      rinkTop: '#f8f5ee',
      rinkBot: '#e8eff6',
      rail: '#cbd5e1',
      railEdge: '#334155',
      line: 'rgba(15, 23, 42, 0.14)',
      centerLine: 'rgba(2, 132, 199, 0.36)',
      arc: 'rgba(2, 132, 199, 0.2)',
      goalTop: '#be123c',
      goalTopGlow: 'rgba(225, 29, 72, 0.22)',
      goalBot: '#0369a1',
      goalBotGlow: 'rgba(2, 132, 199, 0.22)',
      post: '#334155',
      postHi: '#e2e8f0',
      p1: '#0369a1',
      p1Mid: '#38bdf8',
      p1Core: '#f0f9ff',
      p2: '#be123c',
      p2Mid: '#fb7185',
      p2Core: '#fff1f2',
      puckBody: '#0f172a',
      puckRim: '#0284c7',
      puckHi: '#e0f2fe',
      text: '#0f172a',
      textStroke: 'rgba(255, 253, 249, 0.94)',
      accent: '#0369a1',
      emerald: '#047857',
      rose: '#be123c',
      amber: '#b45309',
      overlayBg: 'rgba(248, 245, 238, 0.84)',
      shadow: 'rgba(15, 23, 42, 0.18)',
      iceHole: 'rgba(15, 23, 42, 0.045)',
    };
  }
  return {
    bgOuter: '#04070f',
    rinkTop: '#070d1d',
    rinkBot: '#0a1428',
    rail: '#1e293b',
    railEdge: '#38bdf8',
    line: 'rgba(148, 163, 184, 0.14)',
    centerLine: 'rgba(56, 189, 248, 0.36)',
    arc: 'rgba(56, 189, 248, 0.16)',
    goalTop: '#fb7185',
    goalTopGlow: 'rgba(251, 113, 133, 0.28)',
    goalBot: '#38bdf8',
    goalBotGlow: 'rgba(56, 189, 248, 0.28)',
    post: '#94a3b8',
    postHi: '#ffffff',
    p1: '#0ea5e9',
    p1Mid: '#7dd3fc',
    p1Core: '#ffffff',
    p2: '#f43f5e',
    p2Mid: '#fda4af',
    p2Core: '#ffffff',
    puckBody: '#f8fafc',
    puckRim: '#34d399',
    puckHi: '#ffffff',
    text: '#f8fafc',
    textStroke: 'rgba(4, 6, 11, 0.94)',
    accent: '#38bdf8',
    emerald: '#34d399',
    rose: '#fb7185',
    amber: '#fbbf24',
    overlayBg: 'rgba(4, 6, 11, 0.78)',
    shadow: 'rgba(0, 0, 0, 0.45)',
    iceHole: 'rgba(125, 211, 252, 0.04)',
  };
}

// Corner centers for rounded-rectangle table collision
const CORNERS = [
  { cx: WALL + CORNER_R, cy: WALL + CORNER_R, sx: -1, sy: -1 },
  { cx: W - WALL - CORNER_R, cy: WALL + CORNER_R, sx: 1, sy: -1 },
  { cx: WALL + CORNER_R, cy: H - WALL - CORNER_R, sx: -1, sy: 1 },
  { cx: W - WALL - CORNER_R, cy: H - WALL - CORNER_R, sx: 1, sy: 1 },
];

const POSTS = [
  { x: GOAL_X0, y: WALL },
  { x: GOAL_X1, y: WALL },
  { x: GOAL_X0, y: H - WALL },
  { x: GOAL_X1, y: H - WALL },
];

const AI_PROFILES = {
  casual: {
    maxSpd: 185, react: 0.28, homeY: 138, trackFactor: 0.5,
    attackBias: 0.45, aimJitter: 52, hesitate: 0.28,
    bankAware: false, smashScale: 0.55, label: 'Casual',
  },
  pro: {
    maxSpd: 400, react: 0.1, homeY: 96, trackFactor: 0.84,
    attackBias: 0.65, aimJitter: 20, hesitate: 0.05,
    bankAware: true, smashScale: 0.9, label: 'Pro',
  },
  ace: {
    maxSpd: 680, react: 0.04, homeY: 84, trackFactor: 0.98,
    attackBias: 0.82, aimJitter: 7, hesitate: 0,
    bankAware: true, smashScale: 1.15, label: 'Ace',
  },
};

export function initHockey() {
  const canvas = document.getElementById('hockey-canvas');
  const ctx = canvas?.getContext('2d', { alpha: false });
  if (!canvas || !ctx) return null;

  const p1ScoreEl = document.getElementById('hockey-p1');
  const p2ScoreEl = document.getElementById('hockey-p2');
  const winsEl = document.getElementById('hockey-wins');
  const streakEl = document.getElementById('hockey-streak');
  const statusEl = document.getElementById('hockey-status');
  const playBtn = document.getElementById('hockey-play-btn');
  const modeBtn = document.getElementById('hockey-mode-btn');
  const diffBtn = document.getElementById('hockey-diff-btn');
  const resetBtn = document.getElementById('hockey-reset-btn');
  const sfxBtn = document.getElementById('hockey-sfx-btn');
  const stageEl = document.getElementById('arcade');
  const panelEl = document.getElementById('arcade-panel-hockey');

  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  let totalWins = 0;
  let winStreak = 0;
  try {
    totalWins = Number(localStorage.getItem(WINS_KEY) || 0) || 0;
    winStreak = Number(localStorage.getItem(STREAK_KEY) || 0) || 0;
  } catch { /* storage blocked */ }

  /* ---------- Pre-Cached Static Rink Offscreen Surface ---------- */
  let lightTheme = false;
  let pal = getPalette(false);
  const rinkCanvas = document.createElement('canvas');
  rinkCanvas.width = Math.round(W * dpr);
  rinkCanvas.height = Math.round(H * dpr);
  const rctx = rinkCanvas.getContext('2d');

  function roundRinkPath(g, x, y, w, h, r) {
    // True circular arcs (matches physics CORNERS down to 0.00px — no Bezier gap!)
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + r, r);
    g.arcTo(x + w, y + h, x + w - r, y + h, r);
    g.arcTo(x, y + h, x, y + h - r, r);
    g.arcTo(x, y, x + r, y, r);
    g.closePath();
  }

  function rebuildRinkCache() {
    lightTheme = document.documentElement.getAttribute('data-theme') === 'light';
    pal = getPalette(lightTheme);
    rctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Outer frame fill
    rctx.fillStyle = pal.bgOuter;
    rctx.fillRect(0, 0, W, H);

    // Rink surface gradient inside rounded bounds
    rctx.save();
    roundRinkPath(rctx, WALL, WALL, W - WALL * 2, H - WALL * 2, CORNER_R);
    const rg = rctx.createLinearGradient(0, WALL, 0, H - WALL);
    rg.addColorStop(0, pal.rinkTop);
    rg.addColorStop(0.5, lightTheme ? '#f2f5f9' : '#0b162d');
    rg.addColorStop(1, pal.rinkBot);
    rctx.fillStyle = rg;
    rctx.fill();
    rctx.clip();

    // Subtle air-table micro perforation dot grid
    rctx.fillStyle = pal.iceHole;
    for (let x = WALL + 18; x < W - WALL; x += 24) {
      for (let y = WALL + 18; y < H - WALL; y += 24) {
        rctx.fillRect(x, y, 1.5, 1.5);
      }
    }

    // Center line & Observatory concentric face-off rings
    rctx.strokeStyle = pal.centerLine;
    rctx.lineWidth = 2;
    rctx.beginPath();
    rctx.moveTo(WALL, H * 0.5);
    rctx.lineTo(W - WALL, H * 0.5);
    rctx.stroke();

    rctx.strokeStyle = pal.arc;
    rctx.lineWidth = 1.6;
    rctx.beginPath();
    rctx.arc(W * 0.5, H * 0.5, 62, 0, Math.PI * 2);
    rctx.stroke();
    rctx.strokeStyle = pal.line;
    rctx.lineWidth = 1.2;
    rctx.beginPath();
    rctx.arc(W * 0.5, H * 0.5, 108, 0, Math.PI * 2);
    rctx.stroke();
    rctx.fillStyle = pal.centerLine;
    rctx.beginPath();
    rctx.arc(W * 0.5, H * 0.5, 5, 0, Math.PI * 2);
    rctx.fill();

    // Goal crease arcs (top rose / bottom cyan)
    rctx.fillStyle = pal.goalTopGlow;
    rctx.beginPath(); rctx.arc(W * 0.5, WALL, GOAL_W * 0.54, 0, Math.PI); rctx.fill();
    rctx.strokeStyle = pal.goalTop; rctx.lineWidth = 1.8; rctx.globalAlpha = 0.5;
    rctx.beginPath(); rctx.arc(W * 0.5, WALL, GOAL_W * 0.54, 0, Math.PI); rctx.stroke();

    rctx.fillStyle = pal.goalBotGlow;
    rctx.beginPath(); rctx.arc(W * 0.5, H - WALL, GOAL_W * 0.54, Math.PI, Math.PI * 2); rctx.fill();
    rctx.strokeStyle = pal.goalBot;
    rctx.beginPath(); rctx.arc(W * 0.5, H - WALL, GOAL_W * 0.54, Math.PI, Math.PI * 2); rctx.stroke();
    rctx.globalAlpha = 1;

    // Subtle blue-zone lines
    rctx.strokeStyle = pal.line;
    rctx.lineWidth = 1;
    rctx.setLineDash([6, 8]);
    rctx.beginPath();
    rctx.moveTo(WALL + 6, H * 0.25); rctx.lineTo(W - WALL - 6, H * 0.25);
    rctx.moveTo(WALL + 6, H * 0.75); rctx.lineTo(W - WALL - 6, H * 0.75);
    rctx.stroke();
    rctx.setLineDash([]);
    rctx.restore();

    // Outer metallic rail border (true circular corner arcs, open across both goal mouths!)
    rctx.strokeStyle = pal.railEdge;
    rctx.lineWidth = 3;
    rctx.beginPath();
    // Top-left segment -> TL arc -> left wall -> BL arc -> bottom-left segment
    rctx.moveTo(GOAL_X0, WALL);
    rctx.arcTo(WALL, WALL, WALL, WALL + CORNER_R, CORNER_R);
    rctx.arcTo(WALL, H - WALL, WALL + CORNER_R, H - WALL, CORNER_R);
    rctx.lineTo(GOAL_X0, H - WALL);
    rctx.stroke();
    // Top-right segment -> TR arc -> right wall -> BR arc -> bottom-right segment
    rctx.beginPath();
    rctx.moveTo(GOAL_X1, WALL);
    rctx.arcTo(W - WALL, WALL, W - WALL, WALL + CORNER_R, CORNER_R);
    rctx.arcTo(W - WALL, H - WALL, W - WALL - CORNER_R, H - WALL, CORNER_R);
    rctx.lineTo(GOAL_X1, H - WALL);
    rctx.stroke();

    // Recessed glowing goal slot bars
    rctx.fillStyle = pal.goalTop;
    rctx.fillRect(GOAL_X0, 4, GOAL_W, 8);
    rctx.fillStyle = pal.goalBot;
    rctx.fillRect(GOAL_X0, H - 12, GOAL_W, 8);

    // Goalpost bumper pins
    POSTS.forEach((pt) => {
      rctx.fillStyle = pal.post;
      rctx.beginPath(); rctx.arc(pt.x, pt.y, POST_R, 0, Math.PI * 2); rctx.fill();
      rctx.fillStyle = pal.postHi;
      rctx.beginPath(); rctx.arc(pt.x - 1.5, pt.y - 1.5, 2.2, 0, Math.PI * 2); rctx.fill();
    });
  }
  rebuildRinkCache();

  /* ---------- Crisp Physical Web Audio SFX ---------- */
  let sfxOn = true;
  let audioCtx = null;
  let noiseBuf = null;
  let lastWallSfx = 0;

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      audioCtx = new AC();
      const len = audioCtx.sampleRate * 0.5;
      noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return true;
  }

  function sfxHit(intensity = 0.6) {
    if (!sfxOn || !ensureAudio()) return;
    const t = audioCtx.currentTime;
    const v = clamp(intensity, 0.2, 1.0);
    // Woody acrylic mallet clack
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220 + v * 140, t);
    osc.frequency.exponentialRampToValueAtTime(68, t + 0.065);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.28 * v, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
    osc.connect(g); g.connect(audioCtx.destination);
    osc.start(t); osc.stop(t + 0.08);
    // Crisp slap transient
    const ns = audioCtx.createBufferSource(); ns.buffer = noiseBuf;
    const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400 + v * 900; bp.Q.value = 1.6;
    const ng = audioCtx.createGain();
    ng.gain.setValueAtTime(0.22 * v, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    ns.connect(bp); bp.connect(ng); ng.connect(audioCtx.destination);
    ns.start(t); ns.stop(t + 0.045);
  }

  function sfxWall(intensity = 0.4) {
    if (!sfxOn || animTime - lastWallSfx < 0.03 || !ensureAudio()) return;
    lastWallSfx = animTime;
    const t = audioCtx.currentTime;
    const v = clamp(intensity, 0.15, 0.85);
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165 + v * 70, t);
    osc.frequency.exponentialRampToValueAtTime(84, t + 0.055);
    g.gain.setValueAtTime(0.18 * v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    osc.connect(g); g.connect(audioCtx.destination);
    osc.start(t); osc.stop(t + 0.07);
  }

  function sfxPost() {
    if (!sfxOn || !ensureAudio()) return;
    const t = audioCtx.currentTime;
    [680, 1025].forEach((f, i) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.14 / (i + 1), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t); o.stop(t + 0.21);
    });
  }

  function sfxGoal(p1Scored) {
    if (!sfxOn || !ensureAudio()) return;
    const t = audioCtx.currentTime;
    const chord = p1Scored ? [261.63, 329.63, 392.00, 523.25] : [146.83, 174.61, 220.00];
    chord.forEach((f, i) => {
      const o = audioCtx.createOscillator();
      const lp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t + i * 0.02);
      lp.type = 'lowpass'; lp.frequency.value = p1Scored ? 1500 : 720;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.085, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.56);
      o.connect(lp); lp.connect(g); g.connect(audioCtx.destination);
      o.start(t); o.stop(t + 0.58);
    });
    // Quick celebratory stadium whoosh
    const ns = audioCtx.createBufferSource(); ns.buffer = noiseBuf;
    const bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = p1Scored ? 950 : 480;
    const ng = audioCtx.createGain();
    ng.gain.setValueAtTime(0.001, t);
    ng.gain.linearRampToValueAtTime(p1Scored ? 0.12 : 0.07, t + 0.06);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    ns.connect(bp); bp.connect(ng); ng.connect(audioCtx.destination);
    ns.start(t); ns.stop(t + 0.48);
  }

  /* ---------- Game State ---------- */
  let mode = 'ready'; // 'ready' | 'playing' | 'paused' | 'goal' | 'gameover'
  let resumeMode = 'playing'; // preserves 'goal' countdown across pause/resume!
  let gameType = 'ai'; // 'ai' | '2p'
  let diffKey = 'pro'; // 'casual' | 'pro' | 'ace'
  let activeTab = false;
  let rafId = null;
  let lastTime = 0;
  let animTime = 0;
  let hitstop = 0;
  let trauma = 0;
  let goalTimer = 0;
  let lastScorer = 0; // 1 | 2
  let winner = 0;

  let p1Score = 0;
  let p2Score = 0;

  const puck = { x: W * 0.5, y: H * 0.5, vx: 0, vy: 0, trail: [] };
  const p1 = { x: W * 0.5, y: H - 96, tx: W * 0.5, ty: H - 96, vx: 0, vy: 0, active: false };
  const p2 = { x: W * 0.5, y: 96, tx: W * 0.5, ty: 96, vx: 0, vy: 0, active: false, thinkCd: 0 };

  let sparks = [];
  let rings = [];
  let railFlashes = []; // { x, y, color, t, dur }
  let popText = null;

  const activePointers = new Map(); // pointerId -> { who: 'p1'|'p2', downX, downY }
  const keys = new Set();
  let lastTapAt = 0;
  let lastToggleAt = 0;

  function updateHud() {
    if (p1ScoreEl) p1ScoreEl.textContent = `${p1Score}`;
    if (p2ScoreEl) p2ScoreEl.textContent = `${p2Score}`;
    if (winsEl) winsEl.textContent = `${totalWins}`;
    if (streakEl) streakEl.textContent = `${winStreak}`;
    if (modeBtn) modeBtn.textContent = gameType === 'ai' ? 'vs AI' : '2P Local';
    if (diffBtn) {
      diffBtn.textContent = `AI: ${AI_PROFILES[diffKey].label}`;
      diffBtn.disabled = gameType !== 'ai';
    }
    if (sfxBtn) {
      sfxBtn.textContent = sfxOn ? 'SFX: On' : 'SFX: Off';
      sfxBtn.setAttribute('aria-pressed', String(sfxOn));
    }
  }

  function setStatus(txt) {
    if (statusEl && statusEl.textContent !== txt) statusEl.textContent = txt;
  }

  function spawnSparks(x, y, color, count = 8, speed = 220) {
    const n = Math.min(count, MAX_SPARKS - sparks.length);
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(speed * 0.3, speed);
      sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, color, life: rand(0.16, 0.38), maxLife: 0.38 });
    }
  }

  function spawnRing(x, y, maxR, color, lw = 2.6, dur = 0.28) {
    if (rings.length >= MAX_RINGS) rings.shift();
    rings.push({ x, y, r: 8, maxR, color, lw, t: 0, dur });
  }

  function flashRail(x, y, color) {
    if (railFlashes.length >= 8) railFlashes.shift();
    railFlashes.push({ x, y, color, t: 0, dur: 0.24 });
  }

  function servePuck(towardPlayer = 0) {
    puck.x = W * 0.5;
    puck.y = towardPlayer === 1 ? H * 0.62 : towardPlayer === 2 ? H * 0.38 : H * 0.5;
    puck.vx = 0;
    puck.vy = 0;
    puck.trail.length = 0;

    p1.x = W * 0.5; p1.y = H - 88; p1.tx = p1.x; p1.ty = p1.y; p1.vx = 0; p1.vy = 0;
    p2.x = W * 0.5; p2.y = 88; p2.tx = p2.x; p2.ty = p2.y; p2.vx = 0; p2.vy = 0;
  }

  function resetMatch() {
    p1Score = 0; p2Score = 0; winner = 0; lastScorer = 0;
    resumeMode = 'playing';
    goalTimer = 0; hitstop = 0; trauma = 0; popText = null;
    sparks = []; rings = []; railFlashes = [];
    activePointers.clear();
    servePuck(0);
    setStatus(gameType === 'ai' ? `First to ${WIN_SCORE} vs ${AI_PROFILES[diffKey].label} AI` : `2P Local · First to ${WIN_SCORE}`);
    updateHud();
  }

  function clampMallet(m, isBottom) {
    const minY = isBottom ? H * 0.5 + MALLET_R + 2 : WALL + MALLET_R + 2;
    const maxY = isBottom ? H - WALL - MALLET_R - 2 : H * 0.5 - MALLET_R - 2;
    m.x = clamp(m.x, WALL + MALLET_R + 2, W - WALL - MALLET_R - 2);
    m.y = clamp(m.y, minY, maxY);
  }

  /* ---------- Smart Human-Like AI with Bank-Shot Prediction ---------- */
  function predictPuckX(targetY) {
    if (Math.abs(puck.vy) < 10) return puck.x;
    const t = (targetY - puck.y) / puck.vy;
    if (t <= 0 || t > 1.8) return puck.x;
    const span = W - (WALL + PUCK_R) * 2;
    let x = puck.x - (WALL + PUCK_R) + puck.vx * t;
    // Mirror reflection across side rails for realistic bank-shot reads
    const mod = ((x % (span * 2)) + span * 2) % (span * 2);
    return (WALL + PUCK_R) + (mod <= span ? mod : span * 2 - mod);
  }

  function updateAI(dt) {
    const prof = AI_PROFILES[diffKey];
    p2.thinkCd -= dt;
    if (p2.thinkCd <= 0) {
      p2.thinkCd = prof.react;
      // Realistic hesitation on lower difficulties so fast shots can actually beat Casual
      if (prof.hesitate > 0 && Math.random() < prof.hesitate) {
        return;
      }

      const inOwnHalf = puck.y < H * 0.5 - 6;
      const behindPuck = puck.y < p2.y - 6;
      const threatComing = puck.vy < -260 && puck.y < H * 0.68;
      const nearCornerStall = puck.y < WALL + 52 && (puck.x < WALL + 62 || puck.x > W - WALL - 62) && Math.hypot(puck.vx, puck.vy) < 120;

      if (nearCornerStall) {
        // Step back toward center so AI never pins the puck inside a top corner forever
        p2.tx = W * 0.5;
        p2.ty = Math.max(WALL + MALLET_R + 18, prof.homeY);
      } else if (behindPuck && Math.abs(puck.x - p2.x) < 62) {
        // Step sideways so AI doesn't accidentally slap puck into its own goal!
        p2.tx = puck.x < W * 0.5 ? puck.x + 62 : puck.x - 62;
        p2.ty = Math.max(WALL + MALLET_R + 10, puck.y - 18);
      } else if (threatComing && (diffKey !== 'casual' || Math.random() < 0.45)) {
        // Pro & Ace immediately snap back to guard the crease instead of chasing past a screamer
        const aimX = prof.bankAware ? predictPuckX(prof.homeY) : puck.x;
        const spread = W * 0.5 + (aimX - W * 0.5) * prof.trackFactor + rand(-prof.aimJitter, prof.aimJitter) * 0.45;
        p2.tx = clamp(spread, GOAL_X0 - 4, GOAL_X1 + 4);
        p2.ty = prof.homeY;
      } else if (inOwnHalf && Math.random() < prof.attackBias) {
        // Line up slightly behind puck and strike diagonally toward open side
        const openSide = p1.x < W * 0.5 ? 1 : -1;
        p2.tx = puck.x - openSide * 8 + rand(-prof.aimJitter, prof.aimJitter) * 0.55;
        p2.ty = Math.min(H * 0.5 - MALLET_R - 8, puck.y + (puck.vy > 180 ? 22 : -8));
        if (puck.y > 76 && puck.y < H * 0.44 && Math.hypot(puck.x - p2.x, puck.y - p2.y) < 110) {
          p2.tx = puck.x + rand(-prof.aimJitter * 0.45, prof.aimJitter * 0.45);
          p2.ty = clamp(puck.y + 18, WALL + MALLET_R + 8, H * 0.5 - MALLET_R - 6);
        }
      } else {
        // Guard home box — Casual drifts loosely mid-ice; Pro/Ace tighten crease coverage
        const aimX = prof.bankAware && puck.vy < -100 ? predictPuckX(prof.homeY) : puck.x;
        const drift = rand(-prof.aimJitter, prof.aimJitter) * (diffKey === 'casual' ? 0.65 : 0.25);
        p2.tx = clamp(W * 0.5 + (aimX - W * 0.5) * prof.trackFactor + drift, WALL + MALLET_R + 24, W - WALL - MALLET_R - 24);
        p2.ty = prof.homeY;
      }
    }

    const dx = p2.tx - p2.x;
    const dy = p2.ty - p2.y;
    const d = Math.hypot(dx, dy);
    const maxStep = prof.maxSpd * dt;
    const prevX = p2.x; const prevY = p2.y;
    if (d > maxStep && d > 0.001) {
      p2.x += (dx / d) * maxStep;
      p2.y += (dy / d) * maxStep;
    } else {
      p2.x = p2.tx; p2.y = p2.ty;
    }
    clampMallet(p2, false);
    p2.vx = clamp((p2.x - prevX) / Math.max(0.001, dt), -MAX_MALLET_SPEED, MAX_MALLET_SPEED);
    p2.vy = clamp((p2.y - prevY) / Math.max(0.001, dt), -MAX_MALLET_SPEED, MAX_MALLET_SPEED);
  }

  /* ---------- Exact Continuous Collision Detection (8x Sub-Stepped!) ---------- */
  function resolveMalletPuck(m, isBottom) {
    const dx = puck.x - m.x;
    const dy = puck.y - m.y;
    const minDist = MALLET_R + PUCK_R;
    const d2 = dx * dx + dy * dy;
    if (d2 >= minDist * minDist) return;

    const d = Math.sqrt(d2) || 0.001;
    const nx = dx / d;
    const ny = dy / d;
    const tx = -ny;
    const ty = nx;

    // Push puck cleanly out of mallet overlap so it can never pin/glitch
    puck.x = m.x + nx * (minDist + 0.5);
    puck.y = m.y + ny * (minDist + 0.5);

    // Decompose puck & mallet velocity into normal (along strike) and tangential (cut/spin)
    const smashMul = !isBottom && gameType === 'ai' ? AI_PROFILES[diffKey].smashScale : 1;
    const pVn = puck.vx * nx + puck.vy * ny;
    const pVt = puck.vx * tx + puck.vy * ty;
    const mVn = (m.vx * nx + m.vy * ny) * smashMul;
    const mVt = (m.vx * tx + m.vy * ty) * smashMul;
    const relVn = pVn - mVn;
    if (relVn > 0) return;

    // Linear, true-to-life swipe-strength physics:
    // - Stationary block (mVn=0, pVn=-600) -> ~432 px/s dampened block
    // - Gentle nudge (mVn=150, pVn=0)      -> ~165 px/s soft tap
    // - Medium pass (mVn=500, pVn=0)       -> ~550 px/s crisp glide
    // - Fast wrist-flick (mVn=1050, pVn=0) -> ~1155 px/s rocket smash
    // - Counter-smash (mVn=800, pVn=-600)  -> ~1312 px/s power return
    const swipeForward = Math.max(0, mVn);
    const incomingRebound = Math.max(0, -pVn) * 0.72;
    const outVn = Math.max(pVn * 0.72, swipeForward * 1.1 + incomingRebound);
    const outVt = pVt * 0.88 + mVt * 0.28;

    puck.vx = nx * outVn + tx * outVt;
    puck.vy = ny * outVn + ty * outVt;

    const spd = Math.hypot(puck.vx, puck.vy);
    if (spd > MAX_PUCK_SPEED) {
      puck.vx = (puck.vx / spd) * MAX_PUCK_SPEED;
      puck.vy = (puck.vy / spd) * MAX_PUCK_SPEED;
    }

    const impact = clamp(Math.abs(relVn) / 920, 0.16, 1.0);
    sfxHit(impact);
    const col = isBottom ? pal.p1Mid : pal.p2Mid;
    spawnRing(puck.x - nx * PUCK_R, puck.y - ny * PUCK_R, 26 + impact * 26, col, 2.2, 0.22);
    if (impact > 0.52) {
      spawnSparks(puck.x - nx * PUCK_R, puck.y - ny * PUCK_R, impact > 0.8 ? pal.amber : col, 12, 290);
      trauma = Math.min(1, trauma + impact * 0.28);
      hitstop = Math.max(hitstop, 0.014);
    }
  }

  function handleGoal(scorer) {
    lastScorer = scorer;
    if (scorer === 1) p1Score += 1;
    else p2Score += 1;
    trauma = 0.85;
    hitstop = 0.032;
    const gx = clamp(puck.x, GOAL_X0 + 18, GOAL_X1 - 18);
    const gy = scorer === 1 ? WALL + 6 : H - WALL - 6;
    const col = scorer === 1 ? pal.p1Mid : pal.p2Mid;
    spawnSparks(gx, gy, col, 26, 360);
    spawnRing(gx, gy, 118, col, 4.5, 0.5);
    sfxGoal(scorer === 1);

    if (p1Score >= WIN_SCORE || p2Score >= WIN_SCORE) {
      winner = p1Score >= WIN_SCORE ? 1 : 2;
      mode = 'gameover';
      if (gameType === 'ai') {
        if (winner === 1) { totalWins += 1; winStreak += 1; }
        else { winStreak = 0; }
        try {
          localStorage.setItem(WINS_KEY, String(totalWins));
          localStorage.setItem(STREAK_KEY, String(winStreak));
        } catch {}
      }
      if (playBtn) playBtn.textContent = 'Play Again';
      setStatus(
        gameType === 'ai'
          ? (winner === 1 ? `Victory! You beat ${AI_PROFILES[diffKey].label} AI ${p1Score}–${p2Score}` : `${AI_PROFILES[diffKey].label} AI wins ${p2Score}–${p1Score}`)
          : `Player ${winner} wins ${p1Score}–${p2Score}!`,
      );
      updateHud();
      return;
    }

    mode = 'goal';
    goalTimer = 1.05;
    popText = scorer === 1 ? 'GOAL! +1' : (gameType === 'ai' ? 'AI SCORES!' : 'P2 SCORES!');
    setStatus(`${p1Score} – ${p2Score} · Serving next puck...`);
    updateHud();
  }

  function update(dt) {
    animTime += dt;
    trauma = Math.max(0, trauma - dt * 2.8);

    // Decay visual effects even during brief goal freeze
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.92; s.vy *= 0.92; s.life -= dt;
      if (s.life <= 0) sparks.splice(i, 1);
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i]; r.t += dt;
      const p = Math.min(1, r.t / r.dur);
      r.r = r.maxR * (1 - (1 - p) * (1 - p));
      if (r.t >= r.dur) rings.splice(i, 1);
    }
    for (let i = railFlashes.length - 1; i >= 0; i--) {
      railFlashes[i].t += dt;
      if (railFlashes[i].t >= railFlashes[i].dur) railFlashes.splice(i, 1);
    }

    if (mode === 'goal') {
      goalTimer -= dt;
      if (goalTimer <= 0) {
        popText = null;
        servePuck(lastScorer === 1 ? 2 : 1);
        mode = 'playing';
        setStatus(gameType === 'ai' ? `First to ${WIN_SCORE} · ${p1Score}–${p2Score}` : `2P Local · ${p1Score}–${p2Score}`);
      }
      return;
    }

    if (mode !== 'playing') return;
    if (hitstop > 0) { hitstop -= dt; return; }

    // Keyboard support for Player 1 (Arrows or WASD when vs AI) & Player 2 (WASD in 2P Local)
    let k1x = 0; let k1y = 0;
    if (keys.has('ArrowLeft') || (gameType === 'ai' && keys.has('KeyA'))) k1x -= 1;
    if (keys.has('ArrowRight') || (gameType === 'ai' && keys.has('KeyD'))) k1x += 1;
    if (keys.has('ArrowUp') || (gameType === 'ai' && keys.has('KeyW'))) k1y -= 1;
    if (keys.has('ArrowDown') || (gameType === 'ai' && keys.has('KeyS'))) k1y += 1;
    if (k1x || k1y) {
      const m = Math.hypot(k1x, k1y);
      p1.tx = clamp(p1.x + (k1x / m) * 580 * dt, WALL + MALLET_R + 2, W - WALL - MALLET_R - 2);
      p1.ty = clamp(p1.y + (k1y / m) * 580 * dt, H * 0.5 + MALLET_R + 2, H - WALL - MALLET_R - 2);
    }

    const p1PrevX = p1.x; const p1PrevY = p1.y;
    const blend = 1 - Math.exp(-46 * dt);
    let p1EndX = p1.x + (p1.tx - p1.x) * blend;
    let p1EndY = p1.y + (p1.ty - p1.y) * blend;
    p1EndX = clamp(p1EndX, WALL + MALLET_R + 2, W - WALL - MALLET_R - 2);
    p1EndY = clamp(p1EndY, H * 0.5 + MALLET_R + 2, H - WALL - MALLET_R - 2);
    p1.vx = clamp((p1EndX - p1PrevX) / Math.max(0.001, dt), -MAX_MALLET_SPEED, MAX_MALLET_SPEED);
    p1.vy = clamp((p1EndY - p1PrevY) / Math.max(0.001, dt), -MAX_MALLET_SPEED, MAX_MALLET_SPEED);

    const p2PrevX = p2.x; const p2PrevY = p2.y;
    let p2EndX = p2PrevX; let p2EndY = p2PrevY;
    if (gameType === 'ai') {
      updateAI(dt);
      p2EndX = p2.x; p2EndY = p2.y;
    } else {
      let k2x = 0; let k2y = 0;
      if (keys.has('KeyA')) k2x -= 1;
      if (keys.has('KeyD')) k2x += 1;
      if (keys.has('KeyW')) k2y -= 1;
      if (keys.has('KeyS')) k2y += 1;
      if (k2x || k2y) {
        const m = Math.hypot(k2x, k2y);
        p2.tx = clamp(p2.x + (k2x / m) * 580 * dt, WALL + MALLET_R + 2, W - WALL - MALLET_R - 2);
        p2.ty = clamp(p2.y + (k2y / m) * 580 * dt, WALL + MALLET_R + 2, H * 0.5 - MALLET_R - 2);
      }
      p2EndX = clamp(p2.x + (p2.tx - p2.x) * blend, WALL + MALLET_R + 2, W - WALL - MALLET_R - 2);
      p2EndY = clamp(p2.y + (p2.ty - p2.y) * blend, WALL + MALLET_R + 2, H * 0.5 - MALLET_R - 2);
      p2.vx = clamp((p2EndX - p2PrevX) / Math.max(0.001, dt), -MAX_MALLET_SPEED, MAX_MALLET_SPEED);
      p2.vy = clamp((p2EndY - p2PrevY) / Math.max(0.001, dt), -MAX_MALLET_SPEED, MAX_MALLET_SPEED);
    }

    function constrainPuckToRink(withFx) {
      // Side rails (inclusive seam bounds close x = WALL + CORNER_R dead pixel)
      if (puck.x - PUCK_R < WALL && puck.y >= WALL + CORNER_R && puck.y <= H - WALL - CORNER_R) {
        puck.x = WALL + PUCK_R;
        if (puck.vx < 0) puck.vx = Math.abs(puck.vx) * 0.94;
        if (withFx) { sfxWall(Math.abs(puck.vx) / 700); flashRail(WALL, puck.y, pal.accent); }
      } else if (puck.x + PUCK_R > W - WALL && puck.y >= WALL + CORNER_R && puck.y <= H - WALL - CORNER_R) {
        puck.x = W - WALL - PUCK_R;
        if (puck.vx > 0) puck.vx = -Math.abs(puck.vx) * 0.94;
        if (withFx) { sfxWall(Math.abs(puck.vx) / 700); flashRail(W - WALL, puck.y, pal.accent); }
      }

      // Top & bottom straight rails outside goal mouths
      const inGoalX = puck.x > GOAL_X0 + PUCK_R * 0.3 && puck.x < GOAL_X1 - PUCK_R * 0.3;
      if (!inGoalX) {
        if (puck.y - PUCK_R < WALL && puck.x >= WALL + CORNER_R && puck.x <= W - WALL - CORNER_R) {
          puck.y = WALL + PUCK_R;
          if (puck.vy < 0) puck.vy = Math.abs(puck.vy) * 0.94;
          if (withFx) { sfxWall(Math.abs(puck.vy) / 700); flashRail(puck.x, WALL, pal.goalTop); }
        } else if (puck.y + PUCK_R > H - WALL && puck.x >= WALL + CORNER_R && puck.x <= W - WALL - CORNER_R) {
          puck.y = H - WALL - PUCK_R;
          if (puck.vy > 0) puck.vy = -Math.abs(puck.vy) * 0.94;
          if (withFx) { sfxWall(Math.abs(puck.vy) / 700); flashRail(puck.x, H - WALL, pal.goalBot); }
        }
      }

      // True rounded corner arc bounces (inclusive <= / >= closes seam at exact boundary)
      for (let c = 0; c < 4; c++) {
        const cr = CORNERS[c];
        const onCornerSide = (cr.sx < 0 ? puck.x <= cr.cx : puck.x >= cr.cx) && (cr.sy < 0 ? puck.y <= cr.cy : puck.y >= cr.cy);
        if (!onCornerSide) continue;
        const dx = puck.x - cr.cx;
        const dy = puck.y - cr.cy;
        const dist = Math.hypot(dx, dy);
        const maxD = CORNER_R - PUCK_R;
        if (dist > maxD && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          puck.x = cr.cx + nx * maxD;
          puck.y = cr.cy + ny * maxD;
          const vn = puck.vx * nx + puck.vy * ny;
          if (vn > 0) {
            puck.vx -= 1.94 * vn * nx;
            puck.vy -= 1.94 * vn * ny;
            if (withFx) { sfxWall(Math.abs(vn) / 700); flashRail(cr.cx + nx * CORNER_R, cr.cy + ny * CORNER_R, pal.accent); }
          }
        }
      }

      // Steel goalpost pins
      for (let pIdx = 0; pIdx < 4; pIdx++) {
        const pt = POSTS[pIdx];
        const dx = puck.x - pt.x;
        const dy = puck.y - pt.y;
        const minD = POST_R + PUCK_R;
        const d2 = dx * dx + dy * dy;
        if (d2 < minD * minD && d2 > 0.0001) {
          const d = Math.sqrt(d2);
          const nx = dx / d; const ny = dy / d;
          puck.x = pt.x + nx * (minD + 0.3);
          puck.y = pt.y + ny * (minD + 0.3);
          const vn = puck.vx * nx + puck.vy * ny;
          if (vn < 0) {
            puck.vx -= 1.92 * vn * nx;
            puck.vy -= 1.92 * vn * ny;
            if (withFx) { sfxPost(); spawnSparks(pt.x + nx * POST_R, pt.y + ny * POST_R, pal.amber, 6, 180); }
          }
        }
      }
    }

    // 8x Continuous Sub-Stepped Physics (puck AND both mallets interpolate smoothly -> zero jump/tunneling!)
    const subSteps = 8;
    const sdt = dt / subSteps;
    const drag = Math.pow(FRICTION_POW, sdt);

    for (let st = 0; st < subSteps; st++) {
      const f = (st + 1) / subSteps;
      p1.x = p1PrevX + (p1EndX - p1PrevX) * f;
      p1.y = p1PrevY + (p1EndY - p1PrevY) * f;
      p2.x = p2PrevX + (p2EndX - p2PrevX) * f;
      p2.y = p2PrevY + (p2EndY - p2PrevY) * f;
      puck.x += puck.vx * sdt;
      puck.y += puck.vy * sdt;
      puck.vx *= drag;
      puck.vy *= drag;

      // Pass 1: rail / corner / post collision with audio & sparks
      constrainPuckToRink(true);

      // Mallet collisions
      resolveMalletPuck(p1, true);
      resolveMalletPuck(p2, false);

      // Pass 2: silent hard wall constraint so mallet can NEVER crush puck outside the rink!
      constrainPuckToRink(false);

      // Snappy goal detection (center crosses right past the goal slot line!)
      if (puck.y < WALL + 2 && puck.x > GOAL_X0 && puck.x < GOAL_X1) {
        handleGoal(1); return;
      }
      if (puck.y > H - WALL - 2 && puck.x > GOAL_X0 && puck.x < GOAL_X1) {
        handleGoal(2); return;
      }
    }

    // Keep high-speed puck motion trail crisp
    const curSpd = Math.hypot(puck.vx, puck.vy);
    puck.trail.push({ x: puck.x, y: puck.y, spd: curSpd });
    if (puck.trail.length > 10) puck.trail.shift();
  }

  /* ---------- Silky Observatory Renderer ---------- */
  function drawMallet(m, color, mid, core) {
    // Contact shadow
    ctx.fillStyle = pal.shadow;
    ctx.beginPath(); ctx.ellipse(m.x + 2, m.y + 4, MALLET_R, MALLET_R * 0.92, 0, 0, Math.PI * 2); ctx.fill();

    // Outer bumper skirt
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(m.x, m.y, MALLET_R, 0, Math.PI * 2); ctx.fill();

    // Mid bevel ring
    ctx.fillStyle = mid;
    ctx.beginPath(); ctx.arc(m.x, m.y, MALLET_R * 0.72, 0, Math.PI * 2); ctx.fill();

    // Center striker cap
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(m.x, m.y, MALLET_R * 0.44, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = core;
    ctx.beginPath(); ctx.arc(m.x - 2.5, m.y - 2.5, MALLET_R * 0.2, 0, Math.PI * 2); ctx.fill();
  }

  function draw() {
    const p = pal;
    const shakeMag = reduceMotionQuery.matches ? 0 : trauma * trauma * 9;
    const hasShake = shakeMag > 0.2;
    if (hasShake) {
      ctx.save();
      ctx.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag);
    }

    // Single blit of pre-cached high-DPI Observatory rink
    ctx.drawImage(rinkCanvas, 0, 0, W, H);

    // Local rail LED flash bursts
    for (let i = 0; i < railFlashes.length; i++) {
      const rf = railFlashes[i];
      ctx.globalAlpha = Math.max(0, 1 - rf.t / rf.dur);
      ctx.fillStyle = rf.color;
      ctx.beginPath(); ctx.arc(rf.x, rf.y, 18 * (1 + rf.t / rf.dur), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Expanding contact/goal shockwave rings
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      ctx.globalAlpha = Math.max(0, 1 - r.t / r.dur);
      ctx.strokeStyle = r.color; ctx.lineWidth = r.lw;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Faint on-ice score watermark (pure Glow Hockey arcade flair!)
    ctx.save();
    ctx.font = '700 44px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.globalAlpha = lightTheme ? 0.14 : 0.16;
    ctx.fillStyle = p.goalTop; ctx.fillText(`${p2Score}`, W * 0.5, H * 0.5 - 24);
    ctx.fillStyle = p.goalBot; ctx.fillText(`${p1Score}`, W * 0.5, H * 0.5 + 54);
    ctx.restore();

    // High-speed puck trail
    if (puck.trail.length > 1) {
      for (let i = 1; i < puck.trail.length; i++) {
        const pt = puck.trail[i];
        const u = i / puck.trail.length;
        if (pt.spd < 140) continue;
        ctx.globalAlpha = u * (pt.spd > 780 ? 0.5 : 0.28);
        ctx.fillStyle = pt.spd > 780 ? p.amber : p.puckRim;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, PUCK_R * (0.35 + u * 0.58), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Mallets
    drawMallet(p2, p.p2, p.p2Mid, p.p2Core);
    drawMallet(p1, p.p1, p.p1Mid, p.p1Core);

    // Puck (with crisp neon/blueprint rim & idle serve pulse)
    if (mode !== 'goal') {
      ctx.fillStyle = p.shadow;
      ctx.beginPath(); ctx.ellipse(puck.x + 1.5, puck.y + 3.5, PUCK_R, PUCK_R * 0.92, 0, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = p.puckBody;
      ctx.strokeStyle = p.puckRim;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(puck.x, puck.y, PUCK_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.fillStyle = p.puckHi;
      ctx.globalAlpha = 0.6;
      ctx.beginPath(); ctx.arc(puck.x - 3, puck.y - 3, PUCK_R * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Spark particles
    for (let i = 0; i < sparks.length; i++) {
      const s = sparks[i];
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;

    // Goal popup banner (hidden while paused so PAUSED never overlaps GOAL!)
    if (popText && mode !== 'paused') {
      ctx.textAlign = 'center';
      ctx.font = '700 32px "Space Grotesk", system-ui, sans-serif';
      ctx.lineWidth = 5; ctx.strokeStyle = p.textStroke;
      ctx.strokeText(popText, W * 0.5, H * 0.5 + 10);
      ctx.fillStyle = lastScorer === 1 ? p.emerald : p.rose;
      ctx.fillText(popText, W * 0.5, H * 0.5 + 10);
      ctx.textAlign = 'left';
    }

    if (hasShake) ctx.restore();

    // State overlays
    if (mode === 'ready' || mode === 'paused' || mode === 'gameover') {
      ctx.fillStyle = p.overlayBg;
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.fillStyle = p.text;
      ctx.font = '700 30px "Space Grotesk", system-ui, sans-serif';
      ctx.fillText(
        mode === 'ready' ? 'AIR HOCKEY'
          : mode === 'paused' ? 'PAUSED'
          : (gameType === 'ai' ? (winner === 1 ? 'VICTORY!' : 'MATCH OVER') : `PLAYER ${winner} WINS!`),
        W * 0.5, H * 0.45,
      );
      ctx.fillStyle = p.accent;
      ctx.font = '600 12px ui-monospace, Menlo, monospace';
      ctx.fillText(
        mode === 'ready' ? `Tap to Play · First to ${WIN_SCORE} · ${gameType === 'ai' ? `vs ${AI_PROFILES[diffKey].label} AI` : '2P Split Touch'}`
          : mode === 'paused' ? 'Double-tap or press Resume'
          : `Final ${p1Score} – ${p2Score} · Tap for Rematch`,
        W * 0.5, H * 0.45 + 30,
      );
      ctx.textAlign = 'left';
    }
  }

  function tick(now) {
    rafId = null;
    if (!activeTab || document.hidden || panelEl?.hidden) return;
    const rawDt = lastTime ? (now - lastTime) / 1000 : 0.016;
    lastTime = now;
    update(Math.min(0.034, Math.max(0.001, rawDt)));
    draw();
    if (mode === 'playing' || mode === 'goal') rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (rafId || !activeTab || document.hidden || panelEl?.hidden) return;
    lastTime = 0; rafId = requestAnimationFrame(tick);
  }
  function stopLoop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  }

  function pauseGame() {
    if (mode !== 'playing' && mode !== 'goal') return;
    resumeMode = mode;
    mode = 'paused';
    activePointers.clear();
    if (playBtn) playBtn.textContent = 'Resume';
    setStatus('Paused');
    stopLoop(); draw(); updateHud();
  }

  function startOrToggle() {
    const now = Date.now();
    if (now - lastToggleAt < 220) return;
    lastToggleAt = now;

    if (mode === 'ready' || mode === 'gameover') {
      resetMatch();
      mode = 'playing';
      resumeMode = 'playing';
      if (playBtn) playBtn.textContent = 'Pause';
      canvas.focus?.({ preventScroll: true });
      ensureAudio();
      startLoop();
    } else if (mode === 'playing' || mode === 'goal') {
      pauseGame();
      return;
    } else {
      mode = resumeMode;
      if (playBtn) playBtn.textContent = 'Pause';
      setStatus(
        mode === 'goal'
          ? `${p1Score} – ${p2Score} · Serving next puck...`
          : (gameType === 'ai' ? `First to ${WIN_SCORE} · ${p1Score}–${p2Score}` : `2P Local · ${p1Score}–${p2Score}`),
      );
      startLoop();
    }
    updateHud();
  }

  /* ---------- Multi-Touch Zero-Scroll Controls ---------- */
  function mapPointerToMallet(e, targetKey) {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (W / r.width);
    const lift = e.pointerType === 'touch' && gameType === 'ai' ? -30 : 0;
    const y = (e.clientY - r.top) * (H / r.height) + lift;
    if (targetKey === 'p1') {
      p1.tx = clamp(x, WALL + MALLET_R + 2, W - WALL - MALLET_R - 2);
      p1.ty = clamp(y, H * 0.5 + MALLET_R + 2, H - WALL - MALLET_R - 2);
    } else {
      p2.tx = clamp(x, WALL + MALLET_R + 2, W - WALL - MALLET_R - 2);
      p2.ty = clamp(y, WALL + MALLET_R + 2, H * 0.5 - MALLET_R - 2);
    }
  }

  const inputSurface = panelEl || canvas;
  inputSurface.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    const r = canvas.getBoundingClientRect();
    const relY = (e.clientY - r.top) / Math.max(1, r.height);
    const who = gameType === '2p' && relY < 0.5 ? 'p2' : 'p1';
    activePointers.set(e.pointerId, { who, downX: e.clientX, downY: e.clientY });
    if (mode === 'playing') mapPointerToMallet(e, who);
    if (sfxOn) ensureAudio();
  });

  inputSurface.addEventListener('pointermove', (e) => {
    if (e.target.closest('button') || mode !== 'playing') return;
    const rec = activePointers.get(e.pointerId);
    let who = rec?.who;
    if (!who) {
      if (e.pointerType === 'mouse' && gameType === 'ai') who = 'p1';
      else return;
    }
    mapPointerToMallet(e, who);
  });

  inputSurface.addEventListener('pointerup', (e) => {
    const rec = activePointers.get(e.pointerId);
    activePointers.delete(e.pointerId);
    if (e.target.closest('button')) return;
    const moved = rec ? Math.hypot(e.clientX - rec.downX, e.clientY - rec.downY) : 999;
    if (moved < 16) {
      if (mode === 'ready' || mode === 'gameover') {
        startOrToggle();
        return;
      }
      if (e.target === canvas) {
        const now = Date.now();
        if (now - lastTapAt <= 320) { lastTapAt = 0; startOrToggle(); }
        else lastTapAt = now;
      }
    }
  });
  inputSurface.addEventListener('pointercancel', (e) => { activePointers.delete(e.pointerId); });
  inputSurface.addEventListener('touchmove', (e) => {
    if ((mode === 'playing' || mode === 'goal') && !e.target.closest('button')) {
      e.preventDefault();
    }
  }, { passive: false });
  canvas.addEventListener('dblclick', () => startOrToggle());

  window.addEventListener('keydown', (e) => {
    if (!activeTab || panelEl?.hidden) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code) && mode === 'playing') {
      e.preventDefault();
    }
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.code); });

  playBtn?.addEventListener('click', startOrToggle);
  modeBtn?.addEventListener('click', () => {
    gameType = gameType === 'ai' ? '2p' : 'ai';
    resetMatch();
    if (mode !== 'ready') {
      mode = 'ready';
      if (playBtn) playBtn.textContent = 'Play';
      stopLoop();
    }
    updateHud(); draw();
  });
  diffBtn?.addEventListener('click', () => {
    const order = ['casual', 'pro', 'ace'];
    diffKey = order[(order.indexOf(diffKey) + 1) % order.length];
    if (mode === 'ready') setStatus(`First to ${WIN_SCORE} vs ${AI_PROFILES[diffKey].label} AI`);
    updateHud(); draw();
  });
  resetBtn?.addEventListener('click', () => {
    resetMatch(); mode = 'playing';
    if (playBtn) playBtn.textContent = 'Pause';
    ensureAudio(); startLoop();
  });
  sfxBtn?.addEventListener('click', () => {
    sfxOn = !sfxOn;
    if (sfxOn) ensureAudio();
    updateHud();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseGame();
  });
  if (stageEl && typeof IntersectionObserver !== 'undefined') {
    const io = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) pauseGame();
    }, { threshold: 0.05 });
    io.observe(stageEl);
  }
  const themeObserver = new MutationObserver(() => {
    rebuildRinkCache(); draw();
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  resetMatch();
  draw();

  return {
    setActive(isActive) {
      activeTab = isActive;
      if (!isActive) {
        pauseGame();
        stopLoop(); draw();
      } else {
        draw(); updateHud();
      }
    },
    start: startOrToggle,
  };
}
