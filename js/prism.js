/* ==========================================================================
   PRISM — Orbital Brick Breaker (Zero-Dependency Canvas 2D)
   Inspired by Shatter (kinetic Push/Pull wave + shard overdrive + boss),
   DX-Ball 2 (chain explosions + beveled glass blocks + edge English),
   and Arkanoid (tight formations + tactical capsules + lasers/catch).
   Personalized to the Observatory theme (Light Daylight & Dark Deep Space).
   ========================================================================== */

const W = 456;
const H = 570;
const HS_KEY = 'ng_prism_hs_v1';
const BEST_SECTOR_KEY = 'ng_prism_sector_v1';

const COLS = 12;
const BRICK_W = 34;
const BRICK_H = 17;
const GAP = 2;
const GRID_LEFT = Math.round((W - (COLS * BRICK_W + (COLS - 1) * GAP)) * 0.5);
const GRID_TOP = 64;

const MAX_DEBRIS = 96;
const MAX_SHOCKWAVES = 10;
const MAX_LASERS = 24;
const MAX_BALLS = 6;
const MAX_SHARDS = 28;
const MAX_POPUPS = 6;

const PADDLE_Y = H - 54;
const PADDLE_H = 13;
const BASE_PADDLE_W = 86;
const BALL_R = 6.5;

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function rand(lo, hi) { return lo + Math.random() * (hi - lo); }

function getPalette(light) {
  if (light) {
    return {
      bgTop: '#f5f1e8',
      bgBot: '#e2ebf3',
      grid: 'rgba(15, 23, 42, 0.052)',
      arc: 'rgba(3, 105, 161, 0.14)',
      text: '#0f172a',
      textStroke: 'rgba(255, 253, 249, 0.94)',
      accent: '#0369a1',
      indigo: '#4338ca',
      emerald: '#047857',
      rose: '#be123c',
      amber: '#b45309',
      steel: '#64748b',
      steelEdge: '#334155',
      paddleTop: '#0f172a',
      paddleGlow: '#0284c7',
      ballCore: '#ffffff',
      ballRim: '#0369a1',
      plasma: '#e11d48',
      plasmaGlow: '#f97316',
      overlayBg: 'rgba(248, 245, 238, 0.84)',
      bricks: {
        1: ['#0284c7', '#38bdf8', '#0369a1'], // Ingress cyan
        2: ['#4338ca', '#818cf8', '#312e81'], // Compute indigo
        3: ['#059669', '#34d399', '#065f46'], // Ledger emerald
        4: ['#475569', '#94a3b8', '#1e293b'], // Reinforced Slate (2 HP)
        5: ['#334155', '#fbbf24', '#0f172a'], // Core Vault (3 HP)
        6: ['#e11d48', '#fda4af', '#881337'], // Surge Explosive
        7: ['#7c3aed', '#c4b5fd', '#4c1d95'], // Prism Splitter
        8: ['#64748b', '#cbd5e1', '#1e293b'], // Relay Steel Pillar (indestructible)
        9: ['#be123c', '#fda4af', '#4c0519'], // Monolith Boss Core
      },
    };
  }
  return {
    bgTop: '#050812',
    bgBot: '#0b1428',
    grid: 'rgba(125, 211, 252, 0.045)',
    arc: 'rgba(56, 189, 248, 0.14)',
    text: '#f8fafc',
    textStroke: 'rgba(4, 6, 11, 0.94)',
    accent: '#38bdf8',
    indigo: '#a78bfa',
    emerald: '#34d399',
    rose: '#fb7185',
    amber: '#fbbf24',
    steel: '#94a3b8',
    steelEdge: '#cbd5e1',
    paddleTop: '#f8fafc',
    paddleGlow: '#38bdf8',
    ballCore: '#ffffff',
    ballRim: '#38bdf8',
    plasma: '#fb7185',
    plasmaGlow: '#f97316',
    overlayBg: 'rgba(4, 6, 11, 0.78)',
    bricks: {
      1: ['#0ea5e9', '#bae6fd', '#0369a1'],
      2: ['#6366f1', '#c7d2fe', '#3730a3'],
      3: ['#10b981', '#a7f3d0', '#047857'],
      4: ['#475569', '#cbd5e1', '#1e293b'],
      5: ['#334155', '#fcd34d', '#0f172a'],
      6: ['#f43f5e', '#fecdd3', '#9f1239'],
      7: ['#a855f7', '#e9d5ff', '#6b21a8'],
      8: ['#64748b', '#e2e8f0', '#334155'],
      9: ['#f43f5e', '#fde68a', '#881337'],
    },
  };
}

// 6 Hand-Crafted Architectural Formations (12 cols)
// 0 empty | 1-3 standard | 4 slate(2hp) | 5 vault(3hp) | 6 surge bomb | 7 splitter | 8 steel | 9 boss core
const SECTORS = [
  {
    name: 'Ingress Array',
    patrolRow: -1,
    rows: [
      '001117711100',
      '012224422210',
      '123336633321',
      '123443344321',
      '011122221110',
    ],
  },
  {
    name: 'Dual Pipeline',
    patrolRow: -1,
    rows: [
      '444007700444',
      '161001100161',
      '222042240222',
      '333006600333',
      '117014410711',
      '222003300222',
    ],
  },
  {
    name: 'Neural Lattice',
    patrolRow: -1,
    rows: [
      '000057750000',
      '000246642000',
      '008233332800',
      '012645546210',
      '008233332800',
      '000172271000',
    ],
  },
  {
    name: 'Citadel Gate',
    patrolRow: 3,
    rows: [
      '555556655555',
      '411227722114',
      '463334433364',
      '002223322200',
      '880441144088',
      '001176671100',
    ],
  },
  {
    name: 'Orbital Dish',
    patrolRow: -1,
    rows: [
      '001145541100',
      '012674476210',
      '124336633421',
      '127359953721',
      '012644446210',
      '001123321100',
    ],
  },
  {
    name: 'Core Monolith',
    patrolRow: -1,
    isBoss: true,
    rows: [
      '000000000000',
      '004400004400',
      '061100001160',
      '007245542700',
      '000336633000',
      '001122221100',
    ],
  },
];

function makeSprite(size, drawFn) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  drawFn(g, size / 2, size / 2);
  return c;
}

export function initPrism() {
  const canvas = document.getElementById('prism-canvas');
  const ctx = canvas?.getContext('2d', { alpha: false });
  if (!canvas || !ctx) return null;

  const scoreEl = document.getElementById('prism-score');
  const highEl = document.getElementById('prism-high');
  const livesEl = document.getElementById('prism-lives');
  const sectorEl = document.getElementById('prism-sector');
  const comboEl = document.getElementById('prism-combo');
  const statusEl = document.getElementById('prism-status');
  const playBtn = document.getElementById('prism-play-btn');
  const surgeBtn = document.getElementById('prism-surge-btn');
  const resetBtn = document.getElementById('prism-reset-btn');
  const bgmBtn = document.getElementById('prism-bgm-btn');
  const sfxBtn = document.getElementById('prism-sfx-btn');
  const stageEl = document.getElementById('arcade');
  const panelEl = document.getElementById('arcade-panel-prism');

  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  let highScore = 0;
  let bestSector = 1;
  try {
    highScore = Number(localStorage.getItem(HS_KEY) || 0) || 0;
    bestSector = Math.max(1, Number(localStorage.getItem(BEST_SECTOR_KEY) || 1) || 1);
  } catch { /* storage blocked */ }

  /* ---------- Cached Render Palette & Sprites ---------- */
  let lightTheme = false;
  let pal = getPalette(false);
  let bgGrad = null;
  let ballSprite = null;
  let plasmaSprite = null;

  function rebuildRenderCache() {
    lightTheme = document.documentElement.getAttribute('data-theme') === 'light';
    pal = getPalette(lightTheme);
    bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, pal.bgTop);
    bgGrad.addColorStop(1, pal.bgBot);

    ballSprite = makeSprite(32, (g, cx, cy) => {
      const rg = g.createRadialGradient(cx, cy, 1, cx, cy, 15);
      rg.addColorStop(0, pal.ballCore);
      rg.addColorStop(0.35, pal.ballRim);
      rg.addColorStop(1, 'rgba(56,189,248,0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, 32, 32);
      g.fillStyle = pal.ballCore;
      g.strokeStyle = pal.ballRim;
      g.lineWidth = 1.6;
      g.beginPath(); g.arc(cx, cy, BALL_R, 0, Math.PI * 2); g.fill(); g.stroke();
    });

    plasmaSprite = makeSprite(36, (g, cx, cy) => {
      const rg = g.createRadialGradient(cx, cy, 1, cx, cy, 17);
      rg.addColorStop(0, '#ffffff');
      rg.addColorStop(0.35, '#fde047');
      rg.addColorStop(0.62, pal.plasma);
      rg.addColorStop(1, 'rgba(244,63,94,0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, 36, 36);
    });
  }
  rebuildRenderCache();

  /* ---------- Procedural Web Audio (Crystalline Pentatonic + 126 BPM Groove BGM) ---------- */
  let sfxOn = true;
  let bgmOn = true;
  let userMutedBgm = false;
  let userMutedSfx = false;
  let audioCtx = null;
  let sfxBus = null;
  let bgmBus = null;
  let noiseBuf = null;
  let bgmTimer = null;
  let bgmStep = 0;
  let bgmNextTime = 0;

  // Sparkling pentatonic D-major / B-minor combo chime scale
  const COMBO_NOTES = [587.33, 659.25, 739.99, 880.00, 987.77, 1174.66, 1318.51, 1479.98, 1760.00];
  const BGM_BPM = 126;
  const BGM_STEP_SEC = 60 / BGM_BPM / 4;
  // Bouncy synth bassline: Bm -> G -> D -> A
  const GROOVE_BASS = [
    61.74, 0, 123.47, 61.74, 0, 123.47, 61.74, 73.42,
    49.00, 0, 98.00, 49.00, 0, 98.00, 55.00, 61.74,
    73.42, 0, 146.83, 73.42, 0, 146.83, 73.42, 82.41,
    55.00, 0, 110.00, 55.00, 0, 110.00, 61.74, 65.41,
  ];
  const GROOVE_ARP = [
    493.88, 587.33, 739.99, 987.77, 739.99, 587.33, 493.88, 0,
    392.00, 493.88, 587.33, 783.99, 587.33, 493.88, 392.00, 0,
    587.33, 739.99, 880.00, 1174.66, 880.00, 739.99, 587.33, 0,
    440.00, 554.37, 659.25, 880.00, 659.25, 554.37, 440.00, 0,
  ];

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      audioCtx = new AC();
      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 4;
      const master = audioCtx.createGain();
      master.gain.value = 0.62;
      sfxBus = audioCtx.createGain(); sfxBus.gain.value = 0.9;
      bgmBus = audioCtx.createGain(); bgmBus.gain.value = 0.36;
      sfxBus.connect(comp); bgmBus.connect(comp);
      comp.connect(master); master.connect(audioCtx.destination);

      const len = audioCtx.sampleRate;
      noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return true;
  }

  function scheduleBgmStep(stepIdx, t) {
    if (!audioCtx || !bgmBus) return;
    const s = stepIdx % 16;
    if (s % 4 === 0) {
      const k = audioCtx.createOscillator();
      const kg = audioCtx.createGain();
      k.type = 'sine';
      k.frequency.setValueAtTime(132, t);
      k.frequency.exponentialRampToValueAtTime(44, t + 0.085);
      kg.gain.setValueAtTime(0.42, t);
      kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      k.connect(kg); kg.connect(bgmBus);
      k.start(t); k.stop(t + 0.14);
    }
    if (s === 4 || s === 12) {
      const sn = audioCtx.createBufferSource(); sn.buffer = noiseBuf;
      const hp = audioCtx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 2100;
      const sg = audioCtx.createGain();
      sg.gain.setValueAtTime(0.18, t);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      sn.connect(hp); hp.connect(sg); sg.connect(bgmBus);
      sn.start(t); sn.stop(t + 0.1);
    }
    if (s % 2 === 1) {
      const hh = audioCtx.createBufferSource(); hh.buffer = noiseBuf;
      const hp = audioCtx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7800;
      const hg = audioCtx.createGain();
      hg.gain.setValueAtTime(s % 4 === 3 ? 0.075 : 0.04, t);
      hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.036);
      hh.connect(hp); hp.connect(hg); hg.connect(bgmBus);
      hh.start(t); hh.stop(t + 0.04);
    }
    const bf = GROOVE_BASS[stepIdx % GROOVE_BASS.length];
    if (bf > 0) {
      const bo = audioCtx.createOscillator();
      const lp = audioCtx.createBiquadFilter();
      const bg = audioCtx.createGain();
      bo.type = 'sawtooth'; bo.frequency.setValueAtTime(bf, t);
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(620, t);
      lp.frequency.exponentialRampToValueAtTime(180, t + BGM_STEP_SEC * 1.4);
      bg.gain.setValueAtTime(0.24, t);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + BGM_STEP_SEC * 1.6);
      bo.connect(lp); lp.connect(bg); bg.connect(bgmBus);
      bo.start(t); bo.stop(t + BGM_STEP_SEC * 1.7);
    }
    const af = GROOVE_ARP[stepIdx % GROOVE_ARP.length];
    if (af > 0) {
      const ao = audioCtx.createOscillator();
      const ag = audioCtx.createGain();
      ao.type = 'triangle'; ao.frequency.setValueAtTime(af, t);
      ag.gain.setValueAtTime(0.001, t);
      ag.gain.linearRampToValueAtTime(0.09, t + 0.006);
      ag.gain.exponentialRampToValueAtTime(0.0001, t + BGM_STEP_SEC * 1.65);
      ao.connect(ag); ag.connect(bgmBus);
      ao.start(t); ao.stop(t + BGM_STEP_SEC * 1.75);
    }
  }

  function startBgm() {
    if (!bgmOn || mode !== 'playing' || !activeTab || document.hidden || panelEl?.hidden) return;
    if (!ensureAudio() || bgmTimer) return;
    bgmNextTime = audioCtx.currentTime + 0.04;
    bgmTimer = setInterval(() => {
      if (!audioCtx || !bgmOn || mode !== 'playing' || document.hidden || panelEl?.hidden) {
        stopBgm(); return;
      }
      const ahead = audioCtx.currentTime + 0.14;
      while (bgmNextTime < ahead) {
        scheduleBgmStep(bgmStep, bgmNextTime);
        bgmStep = (bgmStep + 1) % 32;
        bgmNextTime += BGM_STEP_SEC;
      }
    }, 32);
  }
  function stopBgm() {
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
  }

  function syncAudioButtons() {
    if (bgmBtn) {
      bgmBtn.textContent = bgmOn ? 'BGM: On' : 'BGM: Off';
      bgmBtn.setAttribute('aria-pressed', String(bgmOn));
    }
    if (sfxBtn) {
      sfxBtn.textContent = sfxOn ? 'SFX: On' : 'SFX: Off';
      sfxBtn.setAttribute('aria-pressed', String(sfxOn));
    }
  }

  function sfxBrick(comboIdx, armored = false) {
    if (!sfxOn || !ensureAudio()) return;
    const t = audioCtx.currentTime;
    const freq = COMBO_NOTES[Math.min(COMBO_NOTES.length - 1, comboIdx)];
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = armored ? 'square' : 'triangle';
    osc.frequency.setValueAtTime(armored ? freq * 0.5 : freq, t);
    if (!armored) osc.frequency.exponentialRampToValueAtTime(freq * 1.03, t + 0.06);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(armored ? 0.09 : 0.17, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (armored ? 0.09 : 0.19));
    osc.connect(g); g.connect(sfxBus);
    osc.start(t); osc.stop(t + 0.21);
  }

  function sfxPaddle(english) {
    if (!sfxOn || !ensureAudio()) return;
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160 + Math.abs(english) * 60, t);
    osc.frequency.exponentialRampToValueAtTime(64, t + 0.08);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
    osc.connect(g); g.connect(sfxBus);
    osc.start(t); osc.stop(t + 0.095);
  }

  function sfxBoom() {
    if (!sfxOn || !ensureAudio()) return;
    const t = audioCtx.currentTime;
    const sub = audioCtx.createOscillator();
    const sg = audioCtx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(135, t);
    sub.frequency.exponentialRampToValueAtTime(28, t + 0.36);
    sg.gain.setValueAtTime(0.36, t);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    sub.connect(sg); sg.connect(sfxBus);
    sub.start(t); sub.stop(t + 0.4);

    const ns = audioCtx.createBufferSource(); ns.buffer = noiseBuf;
    const lp = audioCtx.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(920, t); lp.frequency.exponentialRampToValueAtTime(90, t + 0.32);
    const ng = audioCtx.createGain();
    ng.gain.setValueAtTime(0.24, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    ns.connect(lp); lp.connect(ng); ng.connect(sfxBus);
    ns.start(t); ns.stop(t + 0.36);
  }

  function sfxWave(kind) {
    if (!sfxOn || !ensureAudio()) return;
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'triangle';
    if (kind === 'push') {
      osc.frequency.setValueAtTime(140, t); osc.frequency.exponentialRampToValueAtTime(420, t + 0.14);
    } else if (kind === 'laser') {
      osc.frequency.setValueAtTime(520, t); osc.frequency.exponentialRampToValueAtTime(160, t + 0.08);
    } else if (kind === 'pickup') {
      osc.frequency.setValueAtTime(440, t); osc.frequency.exponentialRampToValueAtTime(880, t + 0.14);
    } else {
      osc.frequency.setValueAtTime(260, t); osc.frequency.exponentialRampToValueAtTime(520, t + 0.25);
    }
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'laser' ? 0.09 : 0.22));
    osc.connect(g); g.connect(sfxBus);
    osc.start(t); osc.stop(t + 0.26);
  }

  function sfxLevelClear() {
    if (!sfxOn || !ensureAudio()) return;
    const t = audioCtx.currentTime;
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(f, t + i * 0.075);
      g.gain.setValueAtTime(0.001, t + i * 0.075);
      g.gain.linearRampToValueAtTime(0.16, t + i * 0.075 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.075 + 0.34);
      o.connect(g); g.connect(sfxBus);
      o.start(t + i * 0.075); o.stop(t + i * 0.075 + 0.36);
    });
  }

  /* ---------- State ---------- */
  let mode = 'ready'; // 'ready' | 'playing' | 'paused' | 'levelclear' | 'gameover'
  let activeTab = false;
  let rafId = null;
  let lastTime = 0;
  let animTime = 0;
  let hitstop = 0;
  let trauma = 0;

  let score = 0;
  let lives = 3;
  let sector = 1;
  let combo = 0;
  let lastClearBonus = 0;
  let shardCharge = 0; // 0..100 -> Overdrive Plasma!

  let bricks = [];
  let boss = null; // Sector 6+ Monolith Core
  let bossPulses = [];
  let balls = [];
  let capsules = [];
  let shards = [];
  let lasers = [];
  let debris = [];
  let shockwaves = [];
  let crackArcs = [];
  let popups = [];

  const paddle = {
    x: W * 0.5, tx: W * 0.5, vx: 0,
    w: BASE_PADDLE_W, expandT: 0,
    laserT: 0, laserCd: 0,
    plasmaT: 0, catchReady: false,
    bank: 0, waveAnim: 0, waveMode: 'none', waveCd: 0,
  };

  let hudDirty = true;
  let hudTick = 0;
  let lastTapAt = 0;
  let tapDownX = 0;
  let tapDownY = 0;
  let lastToggleAt = 0;
  const keys = new Set();

  function baseBallSpeed() {
    return Math.min(485, 315 + (sector - 1) * 26);
  }

  function saveRecord() {
    if (score > highScore) {
      highScore = Math.floor(score);
      try { localStorage.setItem(HS_KEY, String(highScore)); } catch {}
    }
    if (sector > bestSector) {
      bestSector = sector;
      try { localStorage.setItem(BEST_SECTOR_KEY, String(bestSector)); } catch {}
    }
  }

  function addPopup(x, y, text, color, scale = 1) {
    if (popups.length >= MAX_POPUPS) popups.shift();
    popups.push({ x: clamp(x, 60, W - 60), y, text, color, life: 1, scale });
  }

  function spawnShockwave(x, y, maxR, color, lw = 2.8, dur = 0.36) {
    if (shockwaves.length >= MAX_SHOCKWAVES) shockwaves.shift();
    shockwaves.push({ x, y, r: 6, maxR, color, lw, t: 0, dur });
  }

  function spawnCrackArc(x1, y1, x2, y2, color, dur = 0.28) {
    if (crackArcs.length >= 22) crackArcs.shift();
    // Pre-compute slight jagged midpoint so hairline fracture reads clearly
    const mx = (x1 + x2) * 0.5 + rand(-9, 9);
    const my = (y1 + y2) * 0.5 + rand(-9, 9);
    crackArcs.push({ x1, y1, mx, my, x2, y2, color, t: 0, dur });
  }

  function spawnDebris(x, y, color, count = 7, speed = 175) {
    const n = Math.min(count, MAX_DEBRIS - debris.length);
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(speed * 0.35, speed);
      debris.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 45,
        rot: rand(0, 6.28), vr: rand(-9, 9),
        size: rand(3.2, 6.5), color, life: rand(0.35, 0.72), maxLife: 0.72,
      });
    }
  }

  function spawnShard(x, y, color) {
    if (shards.length >= MAX_SHARDS) return;
    shards.push({ x, y, vx: rand(-48, 48), vy: rand(-75, -20), rot: rand(0, 6.28), color });
  }

  function updateHud(force = false) {
    if (!force && !hudDirty) return;
    hudDirty = false;
    if (scoreEl) scoreEl.textContent = `${Math.floor(score)}`;
    if (highEl) highEl.textContent = `${Math.floor(highScore)}`;
    if (livesEl) livesEl.textContent = '●'.repeat(Math.max(0, lives)) || '—';
    if (sectorEl) sectorEl.textContent = `${sector}`;
    if (comboEl) comboEl.textContent = combo >= 2 ? `×${Math.min(8, 1 + Math.floor(combo / 3))}` : '×1';
    if (surgeBtn) {
      const caught = balls.some((b) => b.caught);
      if (mode === 'levelclear') {
        surgeBtn.textContent = 'Continue';
        surgeBtn.disabled = false;
      } else if (caught) {
        surgeBtn.textContent = 'Launch (Space)';
        surgeBtn.disabled = mode !== 'playing';
      } else if (shardCharge >= 100) {
        surgeBtn.textContent = 'OVERDRIVE!';
        surgeBtn.disabled = mode !== 'playing';
      } else {
        surgeBtn.textContent = `Push Wave (${Math.floor(shardCharge)}%)`;
        surgeBtn.disabled = mode !== 'playing';
      }
    }
  }

  function setStatus(txt) {
    if (statusEl && statusEl.textContent !== txt) statusEl.textContent = txt;
  }

  function spawnBallOnPaddle() {
    balls = [{
      x: paddle.x, y: PADDLE_Y - BALL_R - 2,
      vx: 0, vy: 0, speed: baseBallSpeed(),
      caught: true, aimAngle: -Math.PI * 0.5 + rand(-0.22, 0.22),
      trail: [], squash: 0,
    }];
  }

  function loadSector(secNum) {
    const def = SECTORS[(secNum - 1) % SECTORS.length];
    const loop = Math.floor((secNum - 1) / SECTORS.length);
    bricks = [];
    boss = null;
    bossPulses = [];
    capsules = [];
    lasers = [];
    shards = [];

    for (let r = 0; r < def.rows.length; r++) {
      const rowStr = def.rows[r];
      const isPatrol = r === def.patrolRow;
      for (let c = 0; c < COLS; c++) {
        const ch = Number(rowStr[c] || '0');
        if (!ch) continue;
        let hp = ch === 4 ? 2 : ch === 5 ? 3 : ch === 8 ? 999 : 1;
        if (ch <= 3 && loop > 0) hp += Math.min(2, loop);
        if (ch === 4 || ch === 5) hp += loop;
        bricks.push({
          x: GRID_LEFT + c * (BRICK_W + GAP),
          y: GRID_TOP + r * (BRICK_H + GAP),
          baseX: GRID_LEFT + c * (BRICK_W + GAP),
          w: BRICK_W, h: BRICK_H,
          type: ch, hp, maxHp: hp,
          flash: 0, shakeT: 0, cracked: false, patrol: isPatrol,
          patrolPhase: c * 0.08,
        });
      }
    }

    if (def.isBoss) {
      const maxHp = 22 + loop * 10;
      boss = {
        x: W * 0.5 - 64, y: GRID_TOP + 12, w: 128, h: 36,
        dir: 1, hp: maxHp, maxHp, flash: 0, pulseCd: 2.8,
      };
    }

    spawnBallOnPaddle();
    setStatus(`Sector ${secNum} — ${def.name}`);
    hudDirty = true;
    updateHud(true);
  }

  function resetGame() {
    score = 0; lives = 3; sector = 1; combo = 0; shardCharge = 0;
    hitstop = 0; trauma = 0; lastClearBonus = 0;
    paddle.x = W * 0.5; paddle.tx = W * 0.5; paddle.vx = 0;
    paddle.w = BASE_PADDLE_W; paddle.expandT = 0; paddle.laserT = 0;
    paddle.plasmaT = 0; paddle.catchReady = false; paddle.waveAnim = 0; paddle.waveCd = 0;
    debris = []; shockwaves = []; crackArcs = []; popups = [];
    loadSector(1);
  }

  function triggerWaveOrLaunch() {
    if (mode === 'levelclear') { advanceToNextSector(); return; }
    if (mode !== 'playing') return;

    const caughtBalls = balls.filter((b) => b.caught);
    if (caughtBalls.length) {
      caughtBalls.forEach((b) => {
        b.caught = false;
        const ang = b.aimAngle;
        b.vx = Math.cos(ang) * b.speed;
        b.vy = Math.sin(ang) * b.speed;
      });
      sfxPaddle(0.3);
      spawnShockwave(paddle.x, PADDLE_Y, 46, pal.accent, 2.2, 0.25);
      hudDirty = true;
      return;
    }

    // Full shard charge -> Overdrive Plasma!
    if (shardCharge >= 100) {
      shardCharge = 0;
      paddle.plasmaT = Math.max(paddle.plasmaT, 6.5);
      trauma = Math.min(1, trauma + 0.45);
      sfxWave('overdrive');
      spawnShockwave(paddle.x, PADDLE_Y - 12, 180, pal.plasma, 4, 0.45);
      addPopup(W * 0.5, H * 0.52, 'OVERDRIVE PLASMA!', pal.plasma, 1.25);
      hudDirty = true; updateHud(true);
      return;
    }

    // Shatter-style Kinetic Push Wave!
    if (paddle.waveCd > 0) return;
    paddle.waveCd = 0.55;
    paddle.waveAnim = 0.34;
    paddle.waveMode = 'push';
    sfxWave('push');
    spawnShockwave(paddle.x, PADDLE_Y - 6, 98, pal.accent, 2.5, 0.28);

    // Push nearby balls upward & faster + reflect boss pulses!
    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      if (b.y > PADDLE_Y - 175 && Math.abs(b.x - paddle.x) < paddle.w * 1.15) {
        b.vy = -Math.max(Math.abs(b.vy), b.speed * 0.85);
        b.vx += ((b.x - paddle.x) / (paddle.w * 0.6)) * 55;
        const m = Math.hypot(b.vx, b.vy) || 1;
        b.vx = (b.vx / m) * b.speed;
        b.vy = (b.vy / m) * b.speed;
      }
    }
    for (let i = bossPulses.length - 1; i >= 0; i--) {
      const bp = bossPulses[i];
      if (bp.y > PADDLE_Y - 135 && Math.abs(bp.x - paddle.x) < paddle.w * 0.95) {
        bp.vy = -Math.abs(bp.vy) * 1.6;
        bp.reflected = true;
        addPopup(bp.x, bp.y - 10, 'DEFLECT!', pal.emerald, 0.95);
      }
    }
  }

  function maybeDropCapsule(x, y, force = false) {
    if (!force && Math.random() > 0.17) return;
    const pool = ['multi', 'multi', 'expand', 'laser', 'plasma', 'catch', 'life'];
    const kind = pool[Math.floor(Math.random() * pool.length)];
    if (kind === 'life' && lives >= 4) {
      capsules.push({ x, y, vy: 112, kind: 'multi' });
      return;
    }
    capsules.push({ x, y, vy: 112, kind });
  }

  function applyCapsule(kind, x, y) {
    sfxWave('pickup');
    spawnShockwave(x, y, 52, pal.emerald, 2.5, 0.3);
    if (kind === 'multi') {
      const src = balls[0];
      if (src) {
        const added = Math.min(2, MAX_BALLS - balls.length);
        for (let k = 0; k < added; k++) {
          const ang = -Math.PI * 0.5 + (k === 0 ? -0.45 : 0.45);
          const sp = src.speed;
          balls.push({
            x: src.x, y: src.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
            speed: sp, caught: false, aimAngle: ang, trail: [], squash: 0.25,
          });
        }
      }
      addPopup(x, y - 14, 'MULTI-BALL!', pal.emerald, 1.12);
    } else if (kind === 'plasma') {
      paddle.plasmaT = Math.max(paddle.plasmaT, 7.5);
      addPopup(x, y - 14, 'PLASMA BALL!', pal.plasma, 1.12);
    } else if (kind === 'expand') {
      paddle.expandT = 12;
      addPopup(x, y - 14, 'WIDE RAIL!', pal.accent, 1.08);
    } else if (kind === 'laser') {
      paddle.laserT = 9.0;
      addPopup(x, y - 14, 'DUAL LASERS!', pal.indigo, 1.1);
    } else if (kind === 'catch') {
      paddle.catchReady = true;
      addPopup(x, y - 14, 'MAG-CATCH!', pal.accent, 1.08);
    } else {
      lives = Math.min(4, lives + 1);
      addPopup(x, y - 14, '+1 ORB!', pal.emerald, 1.12);
    }
    hudDirty = true; updateHud(true);
  }

  /* ---------- Impact-Based Fracture Propagation by Brick Type ---------- */
  function crackBrick(target, ox, oy, color, damage = 1, depth = 0, visited = null) {
    if (!target || target.type === 8) return;
    if (visited) {
      if (visited.has(target)) return;
      visited.add(target);
    }
    const tx = target.x + target.w * 0.5;
    const ty = target.y + target.h * 0.5;
    spawnCrackArc(ox, oy, tx, ty, color, 0.28);
    target.flash = 0.1;
    target.shakeT = 0.14;
    target.cracked = true;
    target.hp -= damage;
    if (target.hp <= 0) {
      const idx = bricks.indexOf(target);
      if (idx !== -1) destroyBrickAt(idx, true, depth + 1, visited);
    } else {
      spawnDebris(tx, ty, color, 3, 100);
    }
  }

  function propagateImpact(origin, impactForce = 1, isPlasma = false, depth = 0, visited = null) {
    if (depth >= 1) return;
    const seen = visited || new Set([origin]);
    const ox = origin.x + origin.w * 0.5;
    const oy = origin.y + origin.h * 0.5;
    const col = pal.bricks[origin.type]?.[1] || pal.accent;
    const strong = impactForce >= 1.12 || isPlasma;
    const targets = [];

    if (origin.type === 1) {
      // Ingress glass: brittle horizontal fracture to 1 nearby fragile brick on hard hit
      if (!strong && Math.random() > 0.55) return;
      for (const nb of bricks) {
        if (nb === origin || nb.type === 8 || nb.type > 4) continue;
        const dx = Math.abs(nb.x + nb.w * 0.5 - ox);
        const dy = Math.abs(nb.y + nb.h * 0.5 - oy);
        if (dy <= BRICK_H * 0.7 && dx <= BRICK_W + GAP + 6) {
          targets.push(nb);
          break;
        }
      }
      if (targets.length) addPopup(ox, oy - 10, 'FRACTURE!', pal.accent, 0.85);
    } else if (origin.type === 2) {
      // Compute node: diagonal stress cracks to up to 2 diagonal neighbors
      for (const nb of bricks) {
        if (nb === origin || nb.type === 8) continue;
        const dx = Math.abs(nb.x + nb.w * 0.5 - ox);
        const dy = Math.abs(nb.y + nb.h * 0.5 - oy);
        if (dx > BRICK_W * 0.6 && dx <= BRICK_W + GAP + 8 && dy > BRICK_H * 0.6 && dy <= BRICK_H + GAP + 8) {
          targets.push(nb);
          if (targets.length >= 2) break;
        }
      }
      if (targets.length) addPopup(ox, oy - 10, 'DIAG CRACK!', pal.indigo, 0.85);
    } else if (origin.type === 3) {
      // Ledger linked row: horizontal chain crack across row neighbors
      const reach = strong ? (BRICK_W + GAP) * 2 + 8 : BRICK_W + GAP + 6;
      for (const nb of bricks) {
        if (nb === origin || nb.type === 8 || nb.type > 4) continue;
        const dx = Math.abs(nb.x + nb.w * 0.5 - ox);
        const dy = Math.abs(nb.y + nb.h * 0.5 - oy);
        if (dy <= BRICK_H * 0.6 && dx <= reach) targets.push(nb);
      }
      if (targets.length) addPopup(ox, oy - 10, 'CHAIN CRACK!', pal.emerald, 0.88);
    } else if (origin.type === 4) {
      // Reinforced Slate: vertical shear stress cracks bricks directly above & below
      for (const nb of bricks) {
        if (nb === origin || nb.type === 8) continue;
        const dx = Math.abs(nb.x + nb.w * 0.5 - ox);
        const dy = Math.abs(nb.y + nb.h * 0.5 - oy);
        if (dx <= BRICK_W * 0.65 && dy <= BRICK_H + GAP + 8) targets.push(nb);
      }
      if (targets.length) addPopup(ox, oy - 10, 'SHEAR!', pal.amber, 0.85);
    } else if (origin.type === 5) {
      // Core Vault: heavy seismic tremor cracks all 4 cardinal neighbors
      for (const nb of bricks) {
        if (nb === origin || nb.type === 8) continue;
        const dx = Math.abs(nb.x + nb.w * 0.5 - ox);
        const dy = Math.abs(nb.y + nb.h * 0.5 - oy);
        if ((dx <= BRICK_W + GAP + 8 && dy <= BRICK_H * 0.6) || (dy <= BRICK_H + GAP + 8 && dx <= BRICK_W * 0.6)) {
          targets.push(nb);
        }
      }
      if (targets.length) addPopup(ox, oy - 10, 'TREMOR!', pal.amber, 0.92);
    } else if (origin.type === 7) {
      // Prism Splitter: shoots 2 refraction beams across the board to crack distant nodes!
      const pool = bricks.filter((nb) => nb !== origin && nb.type !== 8 && !seen.has(nb));
      for (let k = 0; k < 2 && pool.length > 0; k++) {
        const pick = Math.floor(Math.random() * pool.length);
        targets.push(pool.splice(pick, 1)[0]);
      }
      if (targets.length) addPopup(ox, oy - 10, 'REFRACT!', pal.indigo, 0.92);
    } else if (origin.type === 8 && strong) {
      // Relay Steel Pillar: slamming hard rattles adjacent fragile glass blocks
      for (const nb of bricks) {
        if (nb === origin || nb.type > 3) continue;
        const dx = Math.abs(nb.x + nb.w * 0.5 - ox);
        const dy = Math.abs(nb.y + nb.h * 0.5 - oy);
        if (dy <= BRICK_H * 0.7 && dx <= BRICK_W + GAP + 8) targets.push(nb);
      }
      if (targets.length) addPopup(ox, oy - 10, 'SHOCK!', pal.steel, 0.82);
    }

    for (let i = 0; i < targets.length; i++) {
      crackBrick(targets[i], ox, oy, col, 1, depth, seen);
    }
  }

  function destroyBrickAt(idx, fromBlast = false, depth = 0, visited = null) {
    const b = bricks[idx];
    if (!b || b.type === 8) return;
    bricks.splice(idx, 1);
    const cx = b.x + b.w * 0.5;
    const cy = b.y + b.h * 0.5;
    const col = pal.bricks[b.type]?.[0] || pal.accent;

    combo += 1;
    const mult = Math.min(8, 1 + Math.floor(combo / 3));
    score += (b.type === 5 ? 180 : b.type === 4 ? 120 : b.type === 6 ? 150 : 80) * mult;
    shardCharge = Math.min(100, shardCharge + (b.type === 6 ? 9 : 4.5));
    spawnDebris(cx, cy, col, b.type === 6 ? 14 : 7, b.type === 6 ? 240 : 170);
    spawnShard(cx, cy, pal.bricks[b.type]?.[1] || col);

    if (b.type === 6) {
      // Volatile Surge Node — chain-reaction explosion!
      sfxBoom();
      trauma = Math.min(1, trauma + 0.52);
      hitstop = Math.max(hitstop, 0.022);
      spawnShockwave(cx, cy, 88, pal.rose, 4, 0.36);
      if (!fromBlast) addPopup(cx, cy, 'SURGE BLAST!', pal.rose, 1.12);
      for (let j = bricks.length - 1; j >= 0; j--) {
        const nb = bricks[j];
        if (!nb || nb.type === 8) continue;
        if (Math.hypot(nb.x + nb.w * 0.5 - cx, nb.y + nb.h * 0.5 - cy) <= 68) {
          spawnCrackArc(cx, cy, nb.x + nb.w * 0.5, nb.y + nb.h * 0.5, pal.rose, 0.32);
          destroyBrickAt(j, true, depth + 1, visited);
        }
      }
    } else if (b.type === 7) {
      sfxBrick(combo, false);
      spawnShockwave(cx, cy, 48, pal.indigo, 2.5, 0.28);
      maybeDropCapsule(cx, cy, true);
      if (depth === 0) propagateImpact(b, 1.25, false, depth, visited);
    } else {
      if (!fromBlast) sfxBrick(combo, false);
      maybeDropCapsule(cx, cy, false);
      if (depth === 0 && (b.type === 3 || b.type === 5)) {
        propagateImpact(b, 1.2, false, depth, visited);
      }
    }
    hudDirty = true;
  }

  function advanceToNextSector() {
    if (mode !== 'levelclear') return;
    sector += 1;
    saveRecord();
    loadSector(sector);
    mode = 'playing';
    if (playBtn) playBtn.textContent = 'Pause';
    canvas.focus?.({ preventScroll: true });
    startLoop();
    startBgm();
  }

  function checkLevelClear() {
    const remaining = bricks.some((b) => b.type !== 8);
    if (!remaining && !boss) {
      lastClearBonus = 500 * sector;
      score += lastClearBonus;
      saveRecord();
      mode = 'levelclear';
      stopBgm();
      sfxLevelClear();
      if (playBtn) playBtn.textContent = 'Continue';
      setStatus(`Sector ${sector} cleared! Tap screen for Sector ${sector + 1}`);
      hudDirty = true;
      updateHud(true);
    }
  }

  /* ---------- Update Loop with Sub-Stepped Ball Physics ---------- */
  function update(dt) {
    animTime += dt;
    trauma = Math.max(0, trauma - dt * 2.3);
    if (mode !== 'playing') return;

    if (hitstop > 0) { hitstop -= dt; return; }

    // Paddle buffs & keyboard glide
    if (paddle.expandT > 0) paddle.expandT -= dt;
    if (paddle.plasmaT > 0) paddle.plasmaT -= dt;
    if (paddle.waveAnim > 0) paddle.waveAnim -= dt;
    if (paddle.waveCd > 0) paddle.waveCd -= dt;
    const targetW = paddle.expandT > 0 ? BASE_PADDLE_W * 1.45 : BASE_PADDLE_W;
    paddle.w += (targetW - paddle.w) * Math.min(1, dt * 10);

    let kx = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) kx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) kx += 1;
    const pullActive = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('ArrowDown') || keys.has('KeyS') || keys.has('KeyQ');
    if (pullActive) { paddle.waveMode = 'pull'; }

    if (kx !== 0) {
      paddle.tx = clamp(paddle.x + kx * 440 * dt, paddle.w * 0.5 + 8, W - paddle.w * 0.5 - 8);
    }
    const prevX = paddle.x;
    const clampedTx = clamp(paddle.tx, paddle.w * 0.5 + 8, W - paddle.w * 0.5 - 8);
    paddle.x += (clampedTx - paddle.x) * (1 - Math.exp(-24 * dt));
    paddle.vx = (paddle.x - prevX) / Math.max(0.001, dt);
    paddle.bank += (clamp(paddle.vx / 480, -1, 1) - paddle.bank) * Math.min(1, dt * 14);

    // Patrol row gentle horizontal sway & impact shake decay
    for (let i = 0; i < bricks.length; i++) {
      const br = bricks[i];
      if (br.flash > 0) br.flash -= dt;
      if (br.shakeT > 0) br.shakeT = Math.max(0, br.shakeT - dt);
      if (br.patrol) {
        br.x = clamp(br.baseX + Math.sin(animTime * 1.65 + br.patrolPhase) * 18, 6, W - br.w - 6);
      }
    }

    // Dual rail lasers power-up
    if (paddle.laserT > 0) {
      paddle.laserT -= dt;
      paddle.laserCd -= dt;
      if (paddle.laserCd <= 0 && lasers.length < MAX_LASERS - 2) {
        paddle.laserCd = 0.44;
        sfxWave('laser');
        lasers.push({ x: paddle.x - paddle.w * 0.34, y: PADDLE_Y - 8, vy: -580 });
        lasers.push({ x: paddle.x + paddle.w * 0.34, y: PADDLE_Y - 8, vy: -580 });
      }
    }

    for (let i = lasers.length - 1; i >= 0; i--) {
      const lz = lasers[i]; lz.y += lz.vy * dt;
      if (lz.y < -12) { lasers.splice(i, 1); continue; }
      let hit = false;
      for (let j = bricks.length - 1; j >= 0; j--) {
        const br = bricks[j];
        if (!br) continue;
        if (lz.x >= br.x && lz.x <= br.x + br.w && lz.y >= br.y && lz.y <= br.y + br.h) {
          hit = true;
          if (br.type !== 8) {
            br.hp -= 1; br.flash = 0.08;
            if (br.hp <= 0) destroyBrickAt(j);
            else sfxBrick(combo, true);
          }
          break;
        }
      }
      if (!hit && boss && lz.x >= boss.x && lz.x <= boss.x + boss.w && lz.y >= boss.y && lz.y <= boss.y + boss.h) {
        hit = true; boss.hp -= 1; boss.flash = 0.08; score += 60;
        if (boss.hp <= 0) { killBoss(); }
      }
      if (hit) lasers.splice(i, 1);
    }

    // Boss Monolith update
    if (boss) {
      if (boss.flash > 0) boss.flash -= dt;
      boss.x += boss.dir * (68 + sector * 8) * dt;
      if (boss.x < 18) { boss.x = 18; boss.dir = 1; }
      if (boss.x + boss.w > W - 18) { boss.x = W - 18 - boss.w; boss.dir = -1; }
      boss.pulseCd -= dt;
      if (boss.pulseCd <= 0) {
        boss.pulseCd = Math.max(1.5, 2.8 - sector * 0.14);
        bossPulses.push({ x: boss.x + boss.w * 0.5, y: boss.y + boss.h, vy: 155 + sector * 12, reflected: false });
      }
    }

    for (let i = bossPulses.length - 1; i >= 0; i--) {
      const bp = bossPulses[i]; bp.y += bp.vy * dt;
      if (bp.reflected && boss && bp.y <= boss.y + boss.h && bp.x >= boss.x && bp.x <= boss.x + boss.w) {
        boss.hp -= 3; boss.flash = 0.12; score += 320;
        spawnShockwave(bp.x, bp.y, 58, pal.emerald, 3, 0.3);
        bossPulses.splice(i, 1);
        if (boss.hp <= 0) killBoss();
        continue;
      }
      if (bp.y >= PADDLE_Y - 6 && bp.y <= PADDLE_Y + PADDLE_H && Math.abs(bp.x - paddle.x) < paddle.w * 0.5) {
        bossPulses.splice(i, 1);
        // Static hit briefly shrinks paddle and knocks combo!
        paddle.expandT = 0; combo = 0; trauma = Math.min(1, trauma + 0.35);
        addPopup(paddle.x, PADDLE_Y - 18, 'STATIC JOLT', pal.rose, 0.95);
        sfxBoom();
        continue;
      }
      if (bp.y > H + 20 || bp.y < -20) bossPulses.splice(i, 1);
    }

    // Balls sub-stepped collision (2 sub-steps prevents tunneling!)
    const subSteps = 2;
    const sdt = dt / subSteps;
    for (let bi = balls.length - 1; bi >= 0; bi--) {
      const b = balls[bi];
      if (b.squash > 0) b.squash = Math.max(0, b.squash - dt * 5);

      if (b.caught) {
        b.x = paddle.x;
        b.y = PADDLE_Y - BALL_R - 2;
        b.aimAngle = -Math.PI * 0.5 + clamp(paddle.bank * 0.48, -0.58, 0.58) + Math.sin(animTime * 2.8) * 0.08;
        b.trail.length = 0;
        continue;
      }

      // Gentle magnetic Pull field steers ball inward toward paddle
      if (pullActive && b.vy > 0 && b.y > PADDLE_Y - 190) {
        const pull = (paddle.x - b.x) * 2.2 * dt;
        b.vx += pull;
        const m = Math.hypot(b.vx, b.vy) || 1;
        b.vx = (b.vx / m) * b.speed;
        b.vy = (b.vy / m) * b.speed;
      }

      for (let st = 0; st < subSteps; st++) {
        b.x += b.vx * sdt;
        b.y += b.vy * sdt;

        if (b.x - BALL_R < 0) { b.x = BALL_R; b.vx = Math.abs(b.vx); b.squash = 0.25; }
        if (b.x + BALL_R > W) { b.x = W - BALL_R; b.vx = -Math.abs(b.vx); b.squash = 0.25; }
        if (b.y - BALL_R < 0) { b.y = BALL_R; b.vy = Math.abs(b.vy); b.squash = 0.25; }

        // Paddle collision with analog angle + English spin
        if (b.vy > 0 && b.y + BALL_R >= PADDLE_Y && b.y - BALL_R <= PADDLE_Y + PADDLE_H &&
            b.x >= paddle.x - paddle.w * 0.5 - BALL_R * 0.6 && b.x <= paddle.x + paddle.w * 0.5 + BALL_R * 0.6) {
          combo = 0;
          b.y = PADDLE_Y - BALL_R - 0.5;
          if (paddle.catchReady) {
            paddle.catchReady = false;
            b.caught = true; b.vx = 0; b.vy = 0;
            sfxPaddle(0); break;
          }
          const rel = clamp((b.x - paddle.x) / (paddle.w * 0.5), -1, 1);
          const angle = -Math.PI * 0.5 + rel * 1.12 + clamp(paddle.vx / 2600, -0.14, 0.14);
          b.vx = Math.cos(angle) * b.speed;
          b.vy = Math.sin(angle) * b.speed;
          b.squash = 0.35;
          sfxPaddle(rel);
          spawnShockwave(b.x, PADDLE_Y, 26, pal.accent, 2, 0.18);
          hudDirty = true;
        }

        // Boss Monolith collision
        if (boss && b.x + BALL_R >= boss.x && b.x - BALL_R <= boss.x + boss.w &&
            b.y + BALL_R >= boss.y && b.y - BALL_R <= boss.y + boss.h) {
          const ox = Math.min(b.x + BALL_R - boss.x, boss.x + boss.w - (b.x - BALL_R));
          const oy = Math.min(b.y + BALL_R - boss.y, boss.y + boss.h - (b.y - BALL_R));
          if (ox < oy) b.vx = -b.vx; else b.vy = -b.vy;
          boss.hp -= paddle.plasmaT > 0 ? 2 : 1;
          boss.flash = 0.1; score += 90;
          sfxBrick(combo + 2, false);
          spawnDebris(b.x, b.y, pal.rose, 6, 150);
          trauma = Math.min(1, trauma + 0.18);
          if (boss.hp <= 0) { killBoss(); break; }
        }

        // Brick collisions
        const isPlasma = paddle.plasmaT > 0;
        for (let j = bricks.length - 1; j >= 0; j--) {
          const br = bricks[j];
          if (!br) continue;
          const nx = clamp(b.x, br.x, br.x + br.w);
          const ny = clamp(b.y, br.y, br.y + br.h);
          const dx = b.x - nx; const dy = b.y - ny;
          if (dx * dx + dy * dy <= BALL_R * BALL_R) {
            if (!isPlasma || br.type === 8) {
              if (Math.abs(dx) > Math.abs(dy)) b.vx = dx >= 0 ? Math.abs(b.vx) : -Math.abs(b.vx);
              else b.vy = dy >= 0 ? Math.abs(b.vy) : -Math.abs(b.vy);
            }
            b.squash = 0.25;
            const impactForce = clamp(Math.hypot(b.vx, b.vy) / baseBallSpeed(), 0.9, 1.55) + (combo >= 5 ? 0.15 : 0);
            if (br.type === 8) {
              sfxBrick(0, true);
              br.shakeT = 0.12;
              spawnDebris(nx, ny, pal.steel, 3, 100);
              propagateImpact(br, impactForce, isPlasma, 0);
            } else {
              br.hp -= isPlasma ? 3 : 1;
              br.flash = 0.08;
              br.shakeT = 0.11;
              if (br.hp <= 0) {
                const originSnap = br;
                destroyBrickAt(j, false, 0, new Set([originSnap]));
                // Avoid double-triggering types already propagated in destroyBrickAt
                if (originSnap.type === 1 || originSnap.type === 2 || originSnap.type === 4) {
                  propagateImpact(originSnap, impactForce, isPlasma, 0, new Set([originSnap]));
                }
              } else {
                br.cracked = true;
                sfxBrick(combo, true);
                spawnDebris(nx, ny, pal.bricks[br.type]?.[1] || pal.accent, 4, 120);
                // Even non-fatal impacts on Slate/Vault/Compute radiate structural cracks!
                propagateImpact(br, impactForce, isPlasma, 0, new Set([br]));
              }
            }
            if (!isPlasma || br.type === 8) break;
          }
        }
      }

      // Anti-stall safeguard: prevent flat horizontal traps
      const minVy = b.speed * 0.24;
      if (Math.abs(b.vy) < minVy) {
        b.vy = (b.vy >= 0 ? 1 : -1) * minVy;
        const m = Math.hypot(b.vx, b.vy) || 1;
        b.vx = (b.vx / m) * b.speed;
        b.vy = (b.vy / m) * b.speed;
      }

      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 9) b.trail.shift();

      if (b.y > H + 26) balls.splice(bi, 1);
    }

    if (balls.length === 0) {
      lives -= 1; combo = 0;
      paddle.laserT = 0; paddle.plasmaT = 0; paddle.expandT = 0; paddle.catchReady = false;
      trauma = Math.min(1, trauma + 0.65);
      sfxBoom();
      if (lives <= 0) {
        lives = 0; mode = 'gameover'; saveRecord(); stopBgm();
        if (playBtn) playBtn.textContent = 'Retry';
        setStatus(`Game Over · Sector ${sector} · Score ${Math.floor(score)}`);
      } else {
        spawnBallOnPaddle();
        setStatus(`${lives} orb${lives === 1 ? '' : 's'} left — tap or Space to launch!`);
      }
      hudDirty = true; updateHud(true);
    }

    // Power-up capsules (magnet pull attracts them straight to paddle!)
    for (let i = capsules.length - 1; i >= 0; i--) {
      const cp = capsules[i];
      if (pullActive && cp.y > 160) {
        const dx = paddle.x - cp.x;
        cp.x += clamp(dx * 5 * dt, -260 * dt, 260 * dt);
      }
      cp.y += cp.vy * dt;
      if (cp.y >= PADDLE_Y - 12 && cp.y <= PADDLE_Y + PADDLE_H + 10 && Math.abs(cp.x - paddle.x) <= paddle.w * 0.5 + 14) {
        applyCapsule(cp.kind, cp.x, PADDLE_Y);
        capsules.splice(i, 1);
        continue;
      }
      if (cp.y > H + 26) capsules.splice(i, 1);
    }

    // Cascading prism shards fill Overdrive bar when caught (or pulled!)
    for (let i = shards.length - 1; i >= 0; i--) {
      const sh = shards[i];
      if (pullActive) {
        const dx = paddle.x - sh.x; const dy = PADDLE_Y - sh.y;
        const d = Math.hypot(dx, dy) || 1;
        sh.vx += (dx / d) * 620 * dt;
        sh.vy += (dy / d) * 620 * dt;
      } else {
        sh.vy += 260 * dt;
      }
      sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.rot += 5 * dt;
      if (sh.y >= PADDLE_Y - 6 && sh.y <= PADDLE_Y + PADDLE_H + 8 && Math.abs(sh.x - paddle.x) <= paddle.w * 0.5 + 16) {
        score += 20;
        shardCharge = Math.min(100, shardCharge + 5);
        shards.splice(i, 1); hudDirty = true; continue;
      }
      if (sh.y > H + 20) shards.splice(i, 1);
    }

    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i];
      d.vy += 380 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt; d.life -= dt;
      if (d.life <= 0) debris.splice(i, 1);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i]; sw.t += dt;
      const p = Math.min(1, sw.t / sw.dur);
      sw.r = sw.maxR * (1 - (1 - p) * (1 - p) * (1 - p));
      if (sw.t >= sw.dur) shockwaves.splice(i, 1);
    }
    for (let i = crackArcs.length - 1; i >= 0; i--) {
      crackArcs[i].t += dt;
      if (crackArcs[i].t >= crackArcs[i].dur) crackArcs.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      popups[i].y -= 30 * dt; popups[i].life -= dt * 1.15;
      if (popups[i].life <= 0) popups.splice(i, 1);
    }

    checkLevelClear();

    hudTick += dt;
    if (hudTick >= 0.1) { hudTick = 0; updateHud(); }
  }

  function killBoss() {
    if (!boss) return;
    const cx = boss.x + boss.w * 0.5;
    const cy = boss.y + boss.h * 0.5;
    boss = null; bossPulses = [];
    score += 1800 * sector;
    trauma = 1; hitstop = 0.04;
    sfxBoom();
    spawnShockwave(cx, cy, 160, pal.rose, 5, 0.55);
    spawnDebris(cx, cy, pal.rose, 26, 260);
    addPopup(cx, cy, 'MONOLITH SHATTERED!', pal.amber, 1.25);
    hudDirty = true;
  }

  /* ---------- Fluid Observatory Renderer ---------- */
  function drawBrick(b) {
    const palArr = pal.bricks[b.type] || pal.bricks[1];
    const [base, top, edge] = palArr;
    const jx = b.shakeT > 0 ? Math.sin(animTime * 90) * 1.8 : 0;
    const jy = b.shakeT > 0 ? Math.cos(animTime * 75) * 1.2 : 0;
    const bx = b.x + jx;
    const by = b.y + jy;
    ctx.fillStyle = b.flash > 0 ? '#ffffff' : base;
    ctx.fillRect(bx, by, b.w, b.h);
    if (b.flash <= 0) {
      // Crisp top specular bevel
      ctx.fillStyle = top;
      ctx.globalAlpha = 0.45;
      ctx.fillRect(bx + 1, by + 1, b.w - 2, 4);
      ctx.globalAlpha = 1;
      // Surge bomb pulsing core dot
      if (b.type === 6) {
        const pr = 3 + Math.sin(animTime * 9) * 1.1;
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(bx + b.w * 0.5, by + b.h * 0.5, pr, 0, Math.PI * 2); ctx.fill();
      }
      // Prism splitter diamond mark
      if (b.type === 7) {
        const cx = bx + b.w * 0.5; const cy = by + b.h * 0.5;
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.moveTo(cx, cy - 4); ctx.lineTo(cx + 4, cy); ctx.lineTo(cx, cy + 4); ctx.lineTo(cx - 4, cy); ctx.closePath(); ctx.fill();
      }
      // Steel rivets for Relay Pillar
      if (b.type === 8) {
        ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.55;
        ctx.fillRect(bx + 3, by + 3, 2, 2); ctx.fillRect(bx + b.w - 5, by + 3, 2, 2);
        ctx.fillRect(bx + 3, by + b.h - 5, 2, 2); ctx.fillRect(bx + b.w - 5, by + b.h - 5, 2, 2);
        ctx.globalAlpha = 1;
      }
      // Damage cracks on multi-hit or impact-fractured blocks
      if ((b.hp < b.maxHp || b.cracked) && b.type !== 8) {
        ctx.strokeStyle = 'rgba(255,255,255,0.82)'; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(bx + b.w * 0.28, by + 2);
        ctx.lineTo(bx + b.w * 0.52, by + b.h * 0.52);
        ctx.lineTo(bx + b.w * 0.38, by + b.h - 2);
        if (b.hp <= b.maxHp - 2) {
          ctx.moveTo(bx + b.w * 0.52, by + b.h * 0.52);
          ctx.lineTo(bx + b.w * 0.78, by + 3);
        }
        ctx.stroke();
      }
    }
    ctx.strokeStyle = edge; ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, b.w - 1, b.h - 1);
  }

  function draw() {
    const p = pal;
    const shakeMag = reduceMotionQuery.matches ? 0 : trauma * trauma * 10;
    const hasShake = shakeMag > 0.2;
    if (hasShake) {
      ctx.save();
      ctx.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag);
    }

    ctx.fillStyle = bgGrad;
    ctx.fillRect(-14, -14, W + 28, H + 28);

    // Subtle Observatory Blueprint Grid & Horizon Arc
    ctx.strokeStyle = p.grid; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 24; x < W; x += 44) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = 24; y < H; y += 44) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();
    ctx.strokeStyle = p.arc; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(W * 0.5, H + 120, 320, Math.PI, Math.PI * 2);
    ctx.moveTo(W * 0.5 - 430, H + 120);
    ctx.arc(W * 0.5, H + 120, 430, Math.PI, Math.PI * 2);
    ctx.stroke();

    // Bricks
    for (let i = 0; i < bricks.length; i++) drawBrick(bricks[i]);

    // Boss Monolith Core
    if (boss) {
      ctx.fillStyle = boss.flash > 0 ? '#ffffff' : p.bricks[9][0];
      ctx.strokeStyle = p.bricks[9][2]; ctx.lineWidth = 2.2;
      ctx.fillRect(boss.x, boss.y, boss.w, boss.h);
      ctx.strokeRect(boss.x, boss.y, boss.w, boss.h);
      const cx = boss.x + boss.w * 0.5; const cy = boss.y + boss.h * 0.5;
      const pr = 9 + Math.sin(animTime * 8) * 1.8;
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, pr * 0.65, 0, Math.PI * 2); ctx.fill();
      // Boss HP bar across top
      const bw = W - 84;
      ctx.fillStyle = lightTheme ? 'rgba(15,23,42,0.16)' : 'rgba(255,255,255,0.16)';
      ctx.fillRect(42, 16, bw, 7);
      ctx.fillStyle = p.rose;
      ctx.fillRect(42, 16, Math.max(0, bw * (boss.hp / boss.maxHp)), 7);
      ctx.fillStyle = p.text; ctx.font = 'bold 10px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center'; ctx.fillText('MONOLITH CORE', W * 0.5, 34);
    }

    // Boss static pulses
    for (let i = 0; i < bossPulses.length; i++) {
      const bp = bossPulses[i];
      ctx.strokeStyle = bp.reflected ? p.emerald : p.rose;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(bp.x, bp.y, 7, 0, Math.PI * 2); ctx.stroke();
    }

    // Shattered debris polygons & falling prism shards
    for (let i = 0; i < debris.length; i++) {
      const d = debris[i];
      ctx.globalAlpha = Math.max(0, d.life / d.maxLife);
      ctx.fillStyle = d.color;
      ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.rot);
      ctx.fillRect(-d.size * 0.5, -d.size * 0.35, d.size, d.size * 0.7);
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    for (let i = 0; i < shards.length; i++) {
      const sh = shards[i];
      ctx.fillStyle = sh.color;
      ctx.save(); ctx.translate(sh.x, sh.y); ctx.rotate(sh.rot);
      ctx.beginPath(); ctx.moveTo(0, -4.5); ctx.lineTo(3.5, 3.5); ctx.lineTo(-3.5, 3.5); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Dual lasers
    ctx.fillStyle = p.indigo;
    for (let i = 0; i < lasers.length; i++) {
      ctx.fillRect(lasers[i].x - 1.5, lasers[i].y - 8, 3, 14);
    }

    // Capsules (distinct rounded beveled pills!)
    for (let i = 0; i < capsules.length; i++) {
      const cp = capsules[i];
      const map = {
        multi: [p.emerald, 'M'], plasma: [p.plasma, 'P'],
        expand: [p.accent, 'E'], laser: [p.indigo, 'L'],
        catch: [p.accent, 'C'], life: [p.emerald, '+'],
      };
      const [col, lbl] = map[cp.kind] || [p.accent, '?'];
      ctx.fillStyle = lightTheme ? 'rgba(255,255,255,0.95)' : 'rgba(9,17,34,0.95)';
      ctx.strokeStyle = col; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(cp.x - 14, cp.y - 9, 28, 18, 9) : ctx.rect(cp.x - 14, cp.y - 9, 28, 18);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; ctx.font = 'bold 11px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center'; ctx.fillText(lbl, cp.x, cp.y + 4);
    }

    // Shockwave rings & jagged fracture propagation hairlines
    for (let i = 0; i < shockwaves.length; i++) {
      const sw = shockwaves[i];
      ctx.globalAlpha = Math.max(0, 1 - sw.t / sw.dur);
      ctx.strokeStyle = sw.color; ctx.lineWidth = sw.lw;
      ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < crackArcs.length; i++) {
      const ca = crackArcs[i];
      ctx.globalAlpha = Math.max(0, 1 - ca.t / ca.dur);
      ctx.strokeStyle = ca.color; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(ca.x1, ca.y1);
      ctx.lineTo(ca.mx, ca.my);
      ctx.lineTo(ca.x2, ca.y2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Kinetic Wave Arc feedback on paddle
    if (paddle.waveAnim > 0) {
      ctx.globalAlpha = paddle.waveAnim / 0.34;
      ctx.strokeStyle = p.accent; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(paddle.x, PADDLE_Y + 6, paddle.w * 0.68 + (0.34 - paddle.waveAnim) * 90, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Interceptor Deflector Paddle
    const px = paddle.x - paddle.w * 0.5;
    ctx.fillStyle = paddle.plasmaT > 0 ? p.plasma : paddle.laserT > 0 ? p.indigo : p.paddleGlow;
    ctx.globalAlpha = 0.25;
    ctx.fillRect(px - 2, PADDLE_Y + PADDLE_H - 2, paddle.w + 4, 5);
    ctx.globalAlpha = 1;

    ctx.fillStyle = p.paddleTop;
    ctx.strokeStyle = paddle.plasmaT > 0 ? p.plasma : p.paddleGlow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(px, PADDLE_Y, paddle.w, PADDLE_H, 6) : ctx.rect(px, PADDLE_Y, paddle.w, PADDLE_H);
    ctx.fill(); ctx.stroke();

    // Glowing end-caps / laser barrels
    ctx.fillStyle = paddle.laserT > 0 ? p.indigo : p.paddleGlow;
    ctx.fillRect(px + 6, PADDLE_Y + 3, 6, PADDLE_H - 6);
    ctx.fillRect(px + paddle.w - 12, PADDLE_Y + 3, 6, PADDLE_H - 6);

    // Balls + velocity motion trails + live aiming sightline when caught
    const isPlasma = paddle.plasmaT > 0;
    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      if (b.caught && mode === 'playing') {
        ctx.strokeStyle = p.accent; ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x + Math.cos(b.aimAngle) * 76, b.y + Math.sin(b.aimAngle) * 76);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (b.trail.length > 1) {
        for (let t = 1; t < b.trail.length; t++) {
          const u = t / b.trail.length;
          ctx.globalAlpha = u * (isPlasma ? 0.55 : 0.34);
          ctx.fillStyle = isPlasma ? p.plasmaGlow : p.accent;
          ctx.beginPath(); ctx.arc(b.trail[t].x, b.trail[t].y, BALL_R * (0.3 + u * 0.6), 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      const spr = isPlasma ? plasmaSprite : ballSprite;
      ctx.drawImage(spr, b.x - spr.width * 0.5, b.y - spr.height * 0.5);
    }

    // Overdrive shard charge rail along bottom edge
    if (mode === 'playing') {
      ctx.fillStyle = lightTheme ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.12)';
      ctx.fillRect(0, H - 3, W, 3);
      ctx.fillStyle = shardCharge >= 100 ? p.plasma : p.accent;
      ctx.fillRect(0, H - 3, W * (shardCharge / 100), 3);
    }

    // Popups
    for (let i = 0; i < popups.length; i++) {
      const pop = popups[i];
      ctx.globalAlpha = Math.max(0, pop.life);
      ctx.font = `700 ${Math.round(13 * pop.scale)}px ui-monospace, Menlo, monospace`;
      ctx.textAlign = 'center'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round';
      ctx.strokeStyle = p.textStroke; ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color; ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1; ctx.textAlign = 'left';

    if (hasShake) ctx.restore();

    // State overlays
    if (mode === 'ready' || mode === 'paused' || mode === 'levelclear' || mode === 'gameover') {
      ctx.fillStyle = p.overlayBg;
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      if (mode === 'levelclear') {
        const nextDef = SECTORS[sector % SECTORS.length];
        ctx.fillStyle = p.emerald; ctx.font = '700 12px ui-monospace, Menlo, monospace';
        ctx.fillText(`BONUS +${lastClearBonus} · SCORE ${Math.floor(score)}`, W * 0.5, H * 0.41);
        ctx.fillStyle = p.text; ctx.font = '700 28px "Space Grotesk", system-ui, sans-serif';
        ctx.fillText(`SECTOR ${sector} CLEARED`, W * 0.5, H * 0.47);
        ctx.fillStyle = p.accent; ctx.font = '600 13px ui-monospace, Menlo, monospace';
        ctx.fillText(`Next: Sector ${sector + 1} · ${nextDef.name}`, W * 0.5, H * 0.52);
        ctx.globalAlpha = 0.65 + 0.35 * Math.sin(animTime * 5.2);
        ctx.fillStyle = p.text; ctx.font = '700 13px ui-monospace, Menlo, monospace';
        ctx.fillText('TAP SCREEN TO CONTINUE ▸', W * 0.5, H * 0.60);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = p.text; ctx.font = '700 32px "Space Grotesk", system-ui, sans-serif';
        ctx.fillText(mode === 'ready' ? 'PRISM' : mode === 'paused' ? 'PAUSED' : 'ARRAY LOST', W * 0.5, H * 0.45);
        ctx.fillStyle = p.accent; ctx.font = '600 12px ui-monospace, Menlo, monospace';
        ctx.fillText(
          mode === 'ready' ? 'Tap or Play · Drag Rail · Space = Push Wave'
          : mode === 'paused' ? 'Double-tap or press Resume'
          : `Score ${Math.floor(score)} · Best ${Math.floor(highScore)}`,
          W * 0.5, H * 0.45 + 30,
        );
      }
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
    if (mode === 'playing' || mode === 'levelclear') rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (rafId || !activeTab || document.hidden || panelEl?.hidden) return;
    lastTime = 0; rafId = requestAnimationFrame(tick);
  }
  function stopLoop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  }

  function startOrToggle() {
    const now = Date.now();
    if (now - lastToggleAt < 220) return;
    lastToggleAt = now;
    if (mode === 'levelclear') { advanceToNextSector(); return; }
    if (mode === 'ready' || mode === 'gameover') {
      resetGame(); mode = 'playing';
      if (!userMutedBgm) bgmOn = true;
      if (!userMutedSfx) sfxOn = true;
      syncAudioButtons();
      if (playBtn) playBtn.textContent = 'Pause';
      canvas.focus?.({ preventScroll: true });
      startLoop(); startBgm();
    } else if (mode === 'playing') {
      mode = 'paused'; stopBgm();
      if (playBtn) playBtn.textContent = 'Resume';
      setStatus('Paused'); stopLoop(); draw();
    } else {
      mode = 'playing';
      if (playBtn) playBtn.textContent = 'Pause';
      startLoop(); startBgm();
    }
    hudDirty = true; updateHud(true);
  }

  /* ---------- Expanded Panel Drag Controls + Double-Tap Pause ---------- */
  function mapPaddleClientX(clientX) {
    const r = canvas.getBoundingClientRect();
    paddle.tx = clamp((clientX - r.left) * (W / r.width), paddle.w * 0.5 + 8, W - paddle.w * 0.5 - 8);
  }

  const inputSurface = panelEl || canvas;
  inputSurface.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    tapDownX = e.clientX; tapDownY = e.clientY;
    mapPaddleClientX(e.clientX);
    if (sfxOn || bgmOn) ensureAudio();
  });
  inputSurface.addEventListener('pointermove', (e) => {
    if (e.target.closest('button')) return;
    mapPaddleClientX(e.clientX);
  });
  inputSurface.addEventListener('touchmove', (e) => {
    if (mode === 'playing' && !e.target.closest('button')) e.preventDefault();
  }, { passive: false });
  canvas.addEventListener('pointerup', (e) => {
    if (Math.hypot(e.clientX - tapDownX, e.clientY - tapDownY) < 16) {
      if (mode === 'levelclear') { advanceToNextSector(); return; }
      if (mode === 'ready') { startOrToggle(); return; }
      if (mode === 'playing' && balls.some((b) => b.caught)) { triggerWaveOrLaunch(); return; }
      const now = Date.now();
      if (now - lastTapAt <= 320) { lastTapAt = 0; startOrToggle(); }
      else lastTapAt = now;
    }
  });
  canvas.addEventListener('dblclick', () => {
    if (mode !== 'levelclear') startOrToggle();
  });
  canvas.addEventListener('contextmenu', (e) => {
    if (mode === 'playing') { e.preventDefault(); triggerWaveOrLaunch(); }
  });

  window.addEventListener('keydown', (e) => {
    if (!activeTab || panelEl?.hidden) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter'].includes(e.code) && (mode === 'playing' || mode === 'levelclear')) {
      e.preventDefault();
    }
    keys.add(e.code);
    if ((e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') && !e.repeat) {
      if (mode === 'levelclear') advanceToNextSector();
      else if (mode === 'playing') triggerWaveOrLaunch();
    }
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.code); });

  playBtn?.addEventListener('click', startOrToggle);
  surgeBtn?.addEventListener('click', triggerWaveOrLaunch);
  resetBtn?.addEventListener('click', () => {
    resetGame(); mode = 'playing';
    if (!userMutedBgm) bgmOn = true;
    if (!userMutedSfx) sfxOn = true;
    syncAudioButtons();
    if (playBtn) playBtn.textContent = 'Pause';
    startLoop(); startBgm(); hudDirty = true; updateHud(true);
  });
  bgmBtn?.addEventListener('click', () => {
    bgmOn = !bgmOn; userMutedBgm = !bgmOn;
    if (bgmOn) { ensureAudio(); startBgm(); } else stopBgm();
    syncAudioButtons();
  });
  sfxBtn?.addEventListener('click', () => {
    sfxOn = !sfxOn; userMutedSfx = !sfxOn;
    if (sfxOn) ensureAudio();
    syncAudioButtons();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && mode === 'playing') {
      mode = 'paused'; stopBgm(); if (playBtn) playBtn.textContent = 'Resume';
      setStatus('Paused'); stopLoop(); draw(); updateHud(true);
    }
  });
  if (stageEl && typeof IntersectionObserver !== 'undefined') {
    const io = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting && mode === 'playing') {
        mode = 'paused'; stopBgm(); if (playBtn) playBtn.textContent = 'Resume';
        setStatus('Paused'); stopLoop(); draw(); updateHud(true);
      }
    }, { threshold: 0.05 });
    io.observe(stageEl);
  }
  const themeObserver = new MutationObserver(() => {
    rebuildRenderCache(); draw();
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  resetGame();
  syncAudioButtons();
  draw();

  return {
    setActive(isActive) {
      activeTab = isActive;
      if (!isActive) {
        stopBgm();
        if (mode === 'playing') {
          mode = 'paused'; if (playBtn) playBtn.textContent = 'Resume';
          setStatus('Paused');
        }
        stopLoop(); draw(); updateHud(true);
      } else {
        draw(); updateHud(true);
      }
    },
    start: startOrToggle,
  };
}
