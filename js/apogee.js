/* ==========================================================================
   APOGEE — Fluid Orbital Galaxy Shooter (Optimized Zero-Dependency Canvas 2D)
   - Zero clutter: no yellow dots/shards; crisp hostile crimson/violet projectiles
   - Multi-part sculpted enemy warships (Scout Interceptor, Strike Viper,
     Armored Corvette, Eclipse Carrier Dreadnought, 3D-faceted Asteroids)
   - Escalating sector & wave difficulty (speed, fire rate, salvo count, HP)
   - High-tempo escalating waves + tap-to-continue briefing screen
   - Smooth 94 BPM F-minor R&B / trap-soul procedural BGM + bassy Web Audio SFX
   - Double-tap canvas to Play / Pause / Resume (single tap on Ready / Clear)
   ========================================================================== */

const W = 456;
const H = 570;
const HS_KEY = 'ng_apogee_hs_v1';
const BEST_SECTOR_KEY = 'ng_apogee_sector_v1';

const MAX_SPARKS = 96;
const MAX_EXPLOSIONS = 14;
const MAX_EBULLETS = 128;
const MAX_PBULLETS = 36;
const MAX_POPUPS = 6;

const CORE_RADIUS = 4;
const GRAZE_RADIUS = 22;

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function rand(lo, hi) { return lo + Math.random() * (hi - lo); }

function getPalette(light) {
  if (light) {
    return {
      bgTop: '#f3efe6',
      bgBot: '#e1e9f2',
      grid: 'rgba(15, 23, 42, 0.055)',
      arc: 'rgba(3, 105, 161, 0.14)',
      stars: ['rgba(15,23,42,0.2)', 'rgba(3,105,161,0.34)', 'rgba(67,56,202,0.3)', 'rgba(180,83,9,0.28)'],
      shipBody: '#0f172a',
      shipWing: '#0369a1',
      thruster: '#0284c7',
      coreFill: '#fef08a',
      coreRim: '#0f172a',
      shield: 'rgba(3, 105, 161, 0.72)',
      pBullet: '#0369a1',
      pBulletCore: '#f0f9ff',
      pPierce: '#4338ca',
      eBulletRim: '#be123c',
      eBulletMid: '#f43f5e',
      eShardRim: '#7e22ce',
      eShardMid: '#e11d48',
      text: '#0f172a',
      textStroke: 'rgba(255, 253, 249, 0.94)',
      accent: '#0369a1',
      emerald: '#047857',
      amber: '#b45309',
      danger: '#be123c',
      bossRim: '#be123c',
      hullDark: '#1e293b',
      hullMid: '#334155',
      hullLight: '#64748b',
      hullEdge: '#0f172a',
      cockpitRed: '#e11d48',
      cockpitAmber: '#d97706',
      engineGlow: '#0284c7',
      rockFill: '#94a3b8',
      rockLit: '#cbd5e1',
      rockShade: '#64748b',
      rockStroke: '#334155',
      overlayBg: 'rgba(248, 245, 238, 0.82)',
      drone: '#4338ca',
    };
  }
  return {
    bgTop: '#04070f',
    bgBot: '#091122',
    grid: 'rgba(125, 211, 252, 0.045)',
    arc: 'rgba(56, 189, 248, 0.14)',
    stars: ['rgba(226,232,240,0.26)', 'rgba(125,211,252,0.48)', 'rgba(167,139,250,0.44)', 'rgba(251,191,36,0.38)'],
    shipBody: '#f8fafc',
    shipWing: '#38bdf8',
    thruster: '#38bdf8',
    coreFill: '#fef08a',
    coreRim: '#f43f5e',
    shield: 'rgba(56, 189, 248, 0.8)',
    pBullet: '#38bdf8',
    pBulletCore: '#ffffff',
    pPierce: '#a78bfa',
    eBulletRim: '#4c0519',
    eBulletMid: '#fb7185',
    eShardRim: '#581c87',
    eShardMid: '#f43f5e',
    text: '#f8fafc',
    textStroke: 'rgba(4, 6, 11, 0.94)',
    accent: '#38bdf8',
    emerald: '#34d399',
    amber: '#fbbf24',
    danger: '#fb7185',
    bossRim: '#fb7185',
    hullDark: '#1e293b',
    hullMid: '#475569',
    hullLight: '#94a3b8',
    hullEdge: '#cbd5e1',
    cockpitRed: '#fb7185',
    cockpitAmber: '#fbbf24',
    engineGlow: '#38bdf8',
    rockFill: '#475569',
    rockLit: '#64748b',
    rockShade: '#1e293b',
    rockStroke: '#94a3b8',
    overlayBg: 'rgba(4, 6, 11, 0.74)',
    drone: '#a78bfa',
  };
}

function makeSprite(w, h, drawFn) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  drawFn(g, w / 2, h / 2);
  return c;
}

export function initApogee() {
  const canvas = document.getElementById('apogee-canvas');
  const ctx = canvas?.getContext('2d', { alpha: false });
  if (!canvas || !ctx) return null;

  const scoreEl = document.getElementById('apogee-score');
  const highEl = document.getElementById('apogee-high');
  const livesEl = document.getElementById('apogee-lives');
  const sectorEl = document.getElementById('apogee-sector');
  const weaponEl = document.getElementById('apogee-weapon');
  const statusEl = document.getElementById('apogee-status');
  const playBtn = document.getElementById('apogee-play-btn');
  const novaBtn = document.getElementById('apogee-nova-btn');
  const resetBtn = document.getElementById('apogee-reset-btn');
  const bgmBtn = document.getElementById('apogee-bgm-btn');
  const sfxBtn = document.getElementById('apogee-sfx-btn');
  const stageEl = document.getElementById('arcade');
  const panelEl = document.getElementById('arcade-panel-apogee');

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
  } catch { /* ignore storage blocks */ }

  /* ---------- Cached Theme Palette, Gradient & Offscreen Sprites ---------- */
  let lightTheme = false;
  let pal = getPalette(false);
  let bgGrad = null;
  let sprites = null;

  function rebuildRenderCache() {
    lightTheme = document.documentElement.getAttribute('data-theme') === 'light';
    pal = getPalette(lightTheme);

    bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, pal.bgTop);
    bgGrad.addColorStop(1, pal.bgBot);

    sprites = {
      pBolt: makeSprite(14, 24, (g, cx, cy) => {
        g.fillStyle = pal.pBullet;
        g.beginPath(); g.ellipse(cx, cy, 3.2, 8.2, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = pal.pBulletCore;
        g.beginPath(); g.ellipse(cx, cy, 1.5, 5.2, 0, 0, Math.PI * 2); g.fill();
      }),
      pPierce: makeSprite(16, 30, (g, cx, cy) => {
        g.fillStyle = pal.pPierce;
        g.beginPath(); g.ellipse(cx, cy, 3.8, 12.2, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = pal.pBulletCore;
        g.beginPath(); g.ellipse(cx, cy, 1.8, 8.5, 0, 0, Math.PI * 2); g.fill();
      }),
      pDrone: makeSprite(10, 18, (g, cx, cy) => {
        g.fillStyle = pal.drone;
        g.beginPath(); g.ellipse(cx, cy, 2.5, 6.2, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = pal.pBulletCore;
        g.beginPath(); g.ellipse(cx, cy, 1.1, 3.6, 0, 0, Math.PI * 2); g.fill();
      }),
      eDart: makeSprite(16, 16, (g, cx, cy) => {
        g.fillStyle = pal.eBulletRim;
        g.beginPath(); g.arc(cx, cy, 5.6, 0, Math.PI * 2); g.fill();
        g.fillStyle = pal.eBulletMid;
        g.beginPath(); g.arc(cx, cy, 4.1, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fff';
        g.beginPath(); g.arc(cx, cy, 2.0, 0, Math.PI * 2); g.fill();
      }),
      eShard: makeSprite(18, 18, (g, cx, cy) => {
        g.fillStyle = pal.eShardRim;
        g.beginPath();
        g.moveTo(cx, cy - 6.8); g.lineTo(cx + 5.6, cy);
        g.lineTo(cx, cy + 6.8); g.lineTo(cx - 5.6, cy);
        g.closePath(); g.fill();
        g.fillStyle = pal.eShardMid;
        g.beginPath();
        g.moveTo(cx, cy - 4.7); g.lineTo(cx + 3.7, cy);
        g.lineTo(cx, cy + 4.7); g.lineTo(cx - 3.7, cy);
        g.closePath(); g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.moveTo(cx, cy - 2.3); g.lineTo(cx + 1.8, cy);
        g.lineTo(cx, cy + 2.3); g.lineTo(cx - 1.8, cy);
        g.closePath(); g.fill();
      }),
      expGlow: makeSprite(72, 72, (g, cx, cy) => {
        const rg = g.createRadialGradient(cx, cy, 2, cx, cy, 35);
        rg.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
        rg.addColorStop(0.28, 'rgba(254, 240, 138, 0.85)');
        rg.addColorStop(0.58, 'rgba(249, 115, 22, 0.45)');
        rg.addColorStop(1, 'rgba(239, 68, 68, 0)');
        g.fillStyle = rg;
        g.fillRect(0, 0, 72, 72);
      }),
      smokeGlow: makeSprite(56, 56, (g, cx, cy) => {
        const rg = g.createRadialGradient(cx, cy, 4, cx, cy, 27);
        rg.addColorStop(0, lightTheme ? 'rgba(71, 85, 105, 0.42)' : 'rgba(148, 163, 184, 0.28)');
        rg.addColorStop(0.6, lightTheme ? 'rgba(51, 65, 85, 0.16)' : 'rgba(71, 85, 105, 0.12)');
        rg.addColorStop(1, 'rgba(30, 41, 59, 0)');
        g.fillStyle = rg;
        g.fillRect(0, 0, 56, 56);
      }),
    };
  }
  rebuildRenderCache();

  /* ---------- Rich Bassy Studio Web Audio Synth + 94 BPM Smooth R&B Groove ---------- */
  let sfxOn = true;
  let bgmOn = true;
  let userMutedBgm = false;
  let userMutedSfx = false;
  let audioCtx = null;
  let masterBus = null;
  let bgmBus = null;
  let bgmFilter = null;
  let noiseBuf = null;
  let lastShotSfx = 0;
  let lastGrazeSfx = 0;

  // Lush 94 BPM F-minor R&B / Trap-Soul lookahead scheduler (swung 16ths!)
  const BGM_BPM = 94;
  const BGM_STEP_SEC = 60 / BGM_BPM / 4; // 16th note (~0.16s)
  const BGM_SWING = 0.018; // subtle human R&B pocket swing on odd 16ths
  let bgmTimer = null;
  let bgmStep = 0;
  let bgmNextTime = 0;

  // Neo-soul chord voicings: Fm9 -> DbMaj9 -> Bbm9 -> C7#5 (4 bars x 16 steps)
  const RNB_CHORDS = [
    // bar 0: Fm9 (F3, Ab3, C4, Eb4, G4)
    [174.61, 207.65, 261.63, 311.13, 392.00],
    // bar 1: DbMaj9 (Db3, F3, Ab3, C4, Eb4)
    [138.59, 174.61, 207.65, 261.63, 311.13],
    // bar 2: Bbm9 (Bb2, Db3, F3, Ab3, C4)
    [116.54, 138.59, 174.61, 207.65, 261.63],
    // bar 3: C7#9/#5 lush turnaround (C3, E3, G#3, Bb3, D#4)
    [130.81, 164.81, 207.65, 233.08, 311.13],
  ];
  // Deep gliding 808 sub roots per bar
  const RNB_808 = [43.65, 34.65, 29.14, 32.70]; // F1, Db1, Bb0(up->58.27), C1
  // Sparse silky bell-lead motif (64 steps, 0 = rest)
  const RNB_LEAD = [
    0, 0, 523.25, 0, 0, 0, 466.16, 0,
    415.30, 0, 0, 392.00, 0, 0, 0, 0,
    0, 0, 466.16, 0, 0, 0, 523.25, 0,
    622.25, 0, 0, 523.25, 0, 0, 0, 0,
    0, 0, 415.30, 0, 0, 0, 466.16, 0,
    523.25, 0, 0, 415.30, 0, 0, 392.00, 0,
    0, 0, 392.00, 0, 0, 466.16, 0, 0,
    523.25, 0, 622.25, 0, 466.16, 0, 0, 0,
  ];

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      audioCtx = new AC();

      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 4.5;
      comp.attack.value = 0.006;
      comp.release.value = 0.18;

      const shaper = audioCtx.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) {
        const x = (i / 127.5) - 1;
        curve[i] = Math.tanh(x * 1.35);
      }
      shaper.curve = curve;

      const masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.68;

      // Warm velvet lowpass for lush R&B tone (never shrill!)
      bgmFilter = audioCtx.createBiquadFilter();
      bgmFilter.type = 'lowpass';
      bgmFilter.frequency.value = 1850;
      bgmFilter.Q.value = 0.85;

      bgmBus = audioCtx.createGain();
      bgmBus.gain.value = 0.52;
      bgmBus.connect(bgmFilter);
      bgmFilter.connect(comp);

      masterBus = shaper;
      shaper.connect(comp);
      comp.connect(masterGain);
      masterGain.connect(audioCtx.destination);

      const len = audioCtx.sampleRate;
      noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    return true;
  }

  function playRhodesChord(freqs, startT, dur) {
    freqs.forEach((f, idx) => {
      const osc = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const lp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, startT);
      // Slight chorus detune for warm electric-piano shimmer
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(f * (idx % 2 === 0 ? 1.003 : 0.997), startT);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1450, startT);
      lp.frequency.exponentialRampToValueAtTime(620, startT + dur);
      const peak = 0.048 / Math.sqrt(freqs.length * 0.65);
      g.gain.setValueAtTime(0.0005, startT);
      g.gain.linearRampToValueAtTime(peak, startT + 0.028);
      g.gain.exponentialRampToValueAtTime(peak * 0.52, startT + dur * 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, startT + dur);
      osc.connect(lp); osc2.connect(lp);
      lp.connect(g); g.connect(bgmBus);
      osc.start(startT); osc2.start(startT);
      osc.stop(startT + dur + 0.05); osc2.stop(startT + dur + 0.05);
    });
  }

  function scheduleBgmStep(stepIdx, rawT) {
    if (!audioCtx || !bgmBus || !bgmFilter) return;
    const isBoss = enemies.some((e) => e.kind === 'boss');
    const stepInBar = stepIdx % 16;
    const barIdx = Math.floor(stepIdx / 16) % 4;
    // Human swing offset on odd 16th notes
    const t = rawT + (stepInBar % 2 === 1 ? BGM_SWING : 0);
    bgmFilter.frequency.setTargetAtTime(isBoss ? 2250 : 1850, t, 0.12);

    // 1. Lush Rhodes electric-piano chord on beat 1 (and soft anticipation push on beat 3.5!)
    if (stepInBar === 0) {
      playRhodesChord(RNB_CHORDS[barIdx], t, BGM_STEP_SEC * 11.5);
    } else if (stepInBar === 10) {
      playRhodesChord(RNB_CHORDS[barIdx], t, BGM_STEP_SEC * 5.2);
    }

    // 2. Smooth syncopated R&B Kick (0, ghost 7, 10 — + 14 on Boss!)
    if (stepInBar === 0 || stepInBar === 7 || stepInBar === 10 || (isBoss && stepInBar === 14)) {
      const k = audioCtx.createOscillator();
      const kg = audioCtx.createGain();
      k.type = 'sine';
      k.frequency.setValueAtTime(stepInBar === 7 ? 112 : 128, t);
      k.frequency.exponentialRampToValueAtTime(44, t + 0.11);
      kg.gain.setValueAtTime(0.001, t);
      kg.gain.linearRampToValueAtTime(stepInBar === 7 ? 0.3 : 0.56, t + 0.005);
      kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);
      k.connect(kg); kg.connect(bgmBus);
      k.start(t); k.stop(t + 0.21);
    }

    // 3. Deep silky 808 Sub-Bass with slight pitch-knock attack
    if (stepInBar === 0 || stepInBar === 10 || (isBoss && stepInBar === 6)) {
      const rawRoot = RNB_808[barIdx];
      const f808 = rawRoot < 38 ? rawRoot * 2 : rawRoot; // audible warm sub range (43.65-69.3 Hz)
      const sub = audioCtx.createOscillator();
      const sg = audioCtx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(f808 * 1.9, t);
      sub.frequency.exponentialRampToValueAtTime(f808, t + 0.055);
      const dur = stepInBar === 0 ? BGM_STEP_SEC * 7.8 : BGM_STEP_SEC * 4.8;
      sg.gain.setValueAtTime(0.001, t);
      sg.gain.linearRampToValueAtTime(isBoss ? 0.44 : 0.38, t + 0.012);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      sub.connect(sg); sg.connect(bgmBus);
      sub.start(t); sub.stop(t + dur + 0.03);
    }

    // 4. Crisp R&B Snare + Woody Rimshot Clap on beats 2 & 4 (steps 4, 12)
    if (stepInBar === 4 || stepInBar === 12) {
      // Filtered soft clap-snare body
      const sn = audioCtx.createBufferSource();
      sn.buffer = noiseBuf;
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 1650; bp.Q.value = 1.1;
      const sg = audioCtx.createGain();
      sg.gain.setValueAtTime(0.24, t);
      sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      sn.connect(bp); bp.connect(sg); sg.connect(bgmBus);
      sn.start(t); sn.stop(t + 0.15);
      // Warm rim knock transient
      const rim = audioCtx.createOscillator();
      const rg = audioCtx.createGain();
      rim.type = 'triangle';
      rim.frequency.setValueAtTime(340, t);
      rim.frequency.exponentialRampToValueAtTime(165, t + 0.035);
      rg.gain.setValueAtTime(0.16, t);
      rg.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      rim.connect(rg); rg.connect(bgmBus);
      rim.start(t); rim.stop(t + 0.05);
    }

    // 5. Swung closed Hi-Hats + crisp trap-soul triplet roll at bar turnaround!
    if (stepInBar % 2 === 0 || (isBoss && stepInBar === 9)) {
      const hh = audioCtx.createBufferSource();
      hh.buffer = noiseBuf;
      const hp = audioCtx.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = stepInBar === 6 || stepInBar === 14 ? 6600 : 8800;
      const hg = audioCtx.createGain();
      const open = stepInBar === 6;
      hg.gain.setValueAtTime(open ? 0.075 : 0.042, t);
      hg.gain.exponentialRampToValueAtTime(0.0001, t + (open ? 0.11 : 0.032));
      hh.connect(hp); hp.connect(hg); hg.connect(bgmBus);
      hh.start(t); hh.stop(t + 0.12);
    }
    if (stepInBar === 15 || (barIdx === 3 && stepInBar === 14)) {
      // Silky 32nd-note R&B hat stutter fill
      [0, BGM_STEP_SEC * 0.34, BGM_STEP_SEC * 0.67].forEach((off, rIdx) => {
        const hh = audioCtx.createBufferSource();
        hh.buffer = noiseBuf;
        const hp = audioCtx.createBiquadFilter();
        hp.type = 'highpass'; hp.frequency.value = 9200;
        const hg = audioCtx.createGain();
        hg.gain.setValueAtTime(0.038 - rIdx * 0.006, t + off);
        hg.gain.exponentialRampToValueAtTime(0.0001, t + off + 0.025);
        hh.connect(hp); hp.connect(hg); hg.connect(bgmBus);
        hh.start(t + off); hh.stop(t + off + 0.03);
      });
    }

    // 6. Sparse velvety bell-pluck motif + soft echo repeat
    const note = RNB_LEAD[stepIdx % RNB_LEAD.length];
    if (note > 0) {
      [0, BGM_STEP_SEC * 1.5].forEach((dOff, i) => {
        const lo = audioCtx.createOscillator();
        const lg = audioCtx.createGain();
        lo.type = 'sine';
        lo.frequency.setValueAtTime(note, t + dOff);
        const amp = i === 0 ? (isBoss ? 0.078 : 0.068) : 0.024;
        lg.gain.setValueAtTime(0.0005, t + dOff);
        lg.gain.linearRampToValueAtTime(amp, t + dOff + 0.012);
        lg.gain.exponentialRampToValueAtTime(0.0001, t + dOff + 0.36);
        lo.connect(lg); lg.connect(bgmBus);
        lo.start(t + dOff); lo.stop(t + dOff + 0.38);
      });
    }
  }

  function startBgm() {
    if (!bgmOn || mode !== 'playing' || !activeTab || document.hidden || panelEl?.hidden) return;
    if (!ensureAudio()) return;
    if (bgmTimer) return;
    bgmNextTime = audioCtx.currentTime + 0.04;
    bgmTimer = setInterval(() => {
      if (!audioCtx || !bgmOn || mode !== 'playing' || document.hidden || panelEl?.hidden) {
        stopBgm();
        return;
      }
      const ahead = audioCtx.currentTime + 0.14;
      while (bgmNextTime < ahead) {
        scheduleBgmStep(bgmStep, bgmNextTime);
        bgmStep = (bgmStep + 1) % 64;
        bgmNextTime += BGM_STEP_SEC;
      }
    }, 32);
  }

  function stopBgm() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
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

  function sfxLevelClear() {
    if (!sfxOn || !ensureAudio()) return;
    const t = audioCtx.currentTime;
    [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      const lp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.07);
      lp.type = 'lowpass'; lp.frequency.value = 1800;
      g.gain.setValueAtTime(0.001, t + i * 0.07);
      g.gain.linearRampToValueAtTime(0.14, t + i * 0.07 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.34);
      osc.connect(lp); lp.connect(g); g.connect(masterBus);
      osc.start(t + i * 0.07); osc.stop(t + i * 0.07 + 0.36);
    });
  }

  function sfxShot(level) {
    if (!sfxOn || animTime - lastShotSfx < 0.14 || !ensureAudio()) return;
    lastShotSfx = animTime;
    const t = audioCtx.currentTime;

    const sub = audioCtx.createOscillator();
    const sg = audioCtx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(175 + level * 14, t);
    sub.frequency.exponentialRampToValueAtTime(54, t + 0.095);
    sg.gain.setValueAtTime(0.001, t);
    sg.gain.linearRampToValueAtTime(0.16, t + 0.006);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    sub.connect(sg); sg.connect(masterBus);
    sub.start(t); sub.stop(t + 0.11);

    const osc = audioCtx.createOscillator();
    const lp = audioCtx.createBiquadFilter();
    const g = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420 + level * 42, t);
    osc.frequency.exponentialRampToValueAtTime(115, t + 0.075);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1150, t);
    lp.frequency.exponentialRampToValueAtTime(280, t + 0.075);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.075, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    osc.connect(lp); lp.connect(g); g.connect(masterBus);
    osc.start(t); osc.stop(t + 0.09);
  }

  function sfxBoom(tier = 1) {
    if (!sfxOn || !ensureAudio()) return;
    const t = audioCtx.currentTime;
    const dur = tier === 3 ? 0.92 : tier === 2 ? 0.44 : 0.26;

    const sub = audioCtx.createOscillator();
    const sg = audioCtx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(tier === 3 ? 145 : tier === 2 ? 128 : 112, t);
    sub.frequency.exponentialRampToValueAtTime(tier === 3 ? 22 : 30, t + dur * 0.92);
    sg.gain.setValueAtTime(0.001, t);
    sg.gain.linearRampToValueAtTime(tier === 3 ? 0.48 : tier === 2 ? 0.32 : 0.22, t + 0.01);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    sub.connect(sg); sg.connect(masterBus);
    sub.start(t); sub.stop(t + dur + 0.02);

    const ns = audioCtx.createBufferSource();
    ns.buffer = noiseBuf;
    const lp = audioCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(tier === 3 ? 980 : tier === 2 ? 780 : 640, t);
    lp.frequency.exponentialRampToValueAtTime(68, t + dur);
    const ng = audioCtx.createGain();
    ng.gain.setValueAtTime(tier === 3 ? 0.36 : tier === 2 ? 0.24 : 0.16, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    ns.connect(lp); lp.connect(ng); ng.connect(masterBus);
    ns.start(t); ns.stop(t + dur + 0.02);

    if (tier >= 2) {
      const crunch = audioCtx.createOscillator();
      const clp = audioCtx.createBiquadFilter();
      const cg = audioCtx.createGain();
      crunch.type = 'sawtooth';
      crunch.frequency.setValueAtTime(tier === 3 ? 72 : 92, t);
      crunch.frequency.exponentialRampToValueAtTime(24, t + dur * 0.8);
      clp.type = 'lowpass'; clp.frequency.value = 320;
      cg.gain.setValueAtTime(tier === 3 ? 0.22 : 0.14, t);
      cg.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.85);
      crunch.connect(clp); clp.connect(cg); cg.connect(masterBus);
      crunch.start(t); crunch.stop(t + dur * 0.88);
    }
  }

  function sfxNova() {
    if (!sfxOn || !ensureAudio()) return;
    const t = audioCtx.currentTime;
    sfxBoom(3);
    [110, 165, 220].forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      const lp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f * 1.5, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.65);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400, t);
      lp.frequency.exponentialRampToValueAtTime(240, t + 0.65);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.1 / (i + 1), t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.68);
      osc.connect(lp); lp.connect(g); g.connect(masterBus);
      osc.start(t); osc.stop(t + 0.7);
    });
  }

  function sfxPickup(kind) {
    if (!sfxOn || !ensureAudio()) return;
    const t = audioCtx.currentTime;
    const notes = kind === 'weapon' ? [261.6, 392, 523.2]
      : kind === 'shield' ? [220, 329.6, 440]
      : kind === 'drone' ? [293.7, 440, 587.3]
      : [329.6, 493.9, 659.2];
    notes.forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      const lp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.055);
      lp.type = 'lowpass'; lp.frequency.value = 1200;
      g.gain.setValueAtTime(0.001, t + i * 0.055);
      g.gain.linearRampToValueAtTime(0.13, t + i * 0.055 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.055 + 0.24);
      osc.connect(lp); lp.connect(g); g.connect(masterBus);
      osc.start(t + i * 0.055); osc.stop(t + i * 0.055 + 0.26);
    });
  }

  function sfxGraze() {
    if (!sfxOn || animTime - lastGrazeSfx < 0.08 || !ensureAudio()) return;
    lastGrazeSfx = animTime;
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.05);
    g.gain.setValueAtTime(0.055, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    osc.connect(g); g.connect(masterBus);
    osc.start(t); osc.stop(t + 0.07);
  }

  function sfxBossHorn() {
    if (!sfxOn || !ensureAudio()) return;
    const t = audioCtx.currentTime;
    [92, 96].forEach((f) => {
      const osc = audioCtx.createOscillator();
      const lp = audioCtx.createBiquadFilter();
      const g = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.linearRampToValueAtTime(f * 0.72, t + 0.65);
      lp.type = 'lowpass'; lp.frequency.value = 340;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.08);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      osc.connect(lp); lp.connect(g); g.connect(masterBus);
      osc.start(t); osc.stop(t + 0.72);
    });
  }

  function sfxPlayerHit() {
    sfxBoom(2);
    if (!sfxOn || !ensureAudio()) return;
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.34);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
    osc.connect(g); g.connect(masterBus);
    osc.start(t); osc.stop(t + 0.38);
  }

  /* ---------- Game State ---------- */
  let mode = 'ready'; // 'ready' | 'playing' | 'paused' | 'levelclear' | 'gameover'
  let activeTab = false;
  let rafId = null;
  let lastTime = 0;
  let animTime = 0;
  let volleyCount = 0;

  let score = 0;
  let sector = 1;
  let wave = 1;
  let waveSpawned = false;
  let waveClearCd = 0;
  let lastClearBonus = 0;
  let bossWarningCd = 0;
  let clearedWasSector = false;

  let lives = 3;
  let weaponLevel = 1;
  let shield = true;
  let novas = 2;
  let novaCharge = 0;
  let combo = 1;
  let comboTimer = 0;
  let trauma = 0;
  let fireCd = 0;

  let shockwaves = [];
  let explosions = [];
  let bossBlasts = [];
  let sparks = [];
  let popups = [];
  let enemyBullets = [];
  let playerBullets = [];
  let enemies = [];
  let pickups = [];

  const ship = {
    x: W * 0.5, y: H - 82,
    vx: 0, vy: 0,
    tx: W * 0.5, ty: H - 82,
    bank: 0, thrust: 0.75,
    invuln: 0, focus: false, drones: 0,
  };
  const dronePos = [
    { x: W * 0.5 - 40, y: H - 72 },
    { x: W * 0.5 + 40, y: H - 72 },
  ];

  const stars = Array.from({ length: 48 }, () => ({
    x: rand(0, W), y: rand(0, H),
    z: Math.random() < 0.55 ? 0.45 : Math.random() < 0.85 ? 0.85 : 1.35,
    size: rand(1.1, 2.1),
    colorIdx: Math.floor(Math.random() * 4),
  }));

  const keys = new Set();
  let pointerActive = false;
  let pointerId = null;
  let hudTick = 0;
  let hudDirty = true;

  // Double-tap Play/Pause tracking
  let lastTapAt = 0;
  let tapDownX = 0;
  let tapDownY = 0;
  let lastToggleAt = 0;

  function addTrauma(amount) {
    trauma = Math.min(1, trauma + amount);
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

  function updateHud(force = false) {
    if (!force && !hudDirty) return;
    hudDirty = false;
    if (scoreEl) scoreEl.textContent = `${Math.floor(score)}`;
    if (highEl) highEl.textContent = `${Math.floor(highScore)}`;
    if (livesEl) livesEl.textContent = `${'◆'.repeat(Math.max(0, lives))}${shield ? ' ◈' : ''}` || '—';
    if (sectorEl) sectorEl.textContent = `${sector}-${wave}`;
    if (weaponEl) weaponEl.textContent = `Lv${weaponLevel}${ship.drones ? ` +${ship.drones}D` : ''}`;
    if (novaBtn) {
      novaBtn.textContent = `Nova (${novas})`;
      novaBtn.disabled = mode !== 'playing' || novas <= 0;
    }
  }

  function setStatus(txt) {
    if (statusEl && statusEl.textContent !== txt) statusEl.textContent = txt;
  }

  function addPopup(x, y, text, color, scale = 1) {
    if (popups.length >= MAX_POPUPS) popups.shift();
    popups.push({ x: clamp(x, 54, W - 54), y, text, color, life: 1, scale });
  }

  function spawnShockwave(x, y, maxR, color, lineW = 3, dur = 0.4) {
    if (shockwaves.length >= 8) shockwaves.shift();
    shockwaves.push({ x, y, r: 6, maxR, color, lineW, t: 0, dur });
  }

  function spawnSparks(x, y, count, color, speed = 170, len = 10) {
    const n = Math.min(count, MAX_SPARKS - sparks.length);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(speed * 0.35, speed);
      sparks.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        color,
        len: rand(len * 0.65, len * 1.35),
        life: rand(0.22, 0.52),
        maxLife: 0.52,
      });
    }
  }

  // Neat layered explosion: hot flash core + expanding smoke halo + shockwave + spark streaks
  function spawnExplosion(x, y, tier = 1) {
    if (explosions.length >= MAX_EXPLOSIONS) explosions.shift();
    const scale = tier === 3 ? 2.15 : tier === 2 ? 1.35 : 0.92;
    const dur = tier === 3 ? 0.62 : tier === 2 ? 0.44 : 0.32;
    explosions.push({ x, y, t: 0, dur, scale });

    const ringCol = tier === 3 ? '#fef08a' : tier === 2 ? '#fb923c' : pal.amber;
    spawnShockwave(x, y, tier === 3 ? 130 : tier === 2 ? 62 : 40, ringCol, tier === 3 ? 4.5 : 2.5, tier === 3 ? 0.55 : 0.34);
    if (tier >= 2) {
      spawnShockwave(x, y, tier === 3 ? 92 : 44, pal.danger, 2, tier === 3 ? 0.42 : 0.28);
    }

    spawnSparks(x, y, tier === 3 ? 24 : tier === 2 ? 14 : 9, '#fef08a', tier === 3 ? 280 : tier === 2 ? 210 : 165, tier === 3 ? 14 : 10);
    spawnSparks(x, y, tier === 3 ? 14 : tier === 2 ? 7 : 4, '#f97316', tier === 3 ? 190 : 135, 8);
  }

  function spawnPickup(x, y, kind) {
    pickups.push({ x: clamp(x, 32, W - 32), y, vy: 56, kind, phase: rand(0, 6.28) });
  }

  function maybeDropPickup(enemy) {
    if (enemy.dropKind) { spawnPickup(enemy.x, enemy.y, enemy.dropKind); return; }
    const r = Math.random();
    if (r < 0.08 && weaponLevel < 4) spawnPickup(enemy.x, enemy.y, 'weapon');
    else if (r < 0.13 && ship.drones < 2) spawnPickup(enemy.x, enemy.y, 'drone');
    else if (r < 0.18 && !shield) spawnPickup(enemy.x, enemy.y, 'shield');
    else if (r < 0.22 && novas < 3) spawnPickup(enemy.x, enemy.y, 'nova');
  }

  function fireEBullet(x, y, vx, vy, r = 4.5, kind = 'dart') {
    if (enemyBullets.length >= MAX_EBULLETS) return;
    enemyBullets.push({ x, y, vx, vy, r, kind, grazed: false });
  }

  function fireAimed(x, y, speed, spreadRad = 0, count = 1, r = 4.5, kind = 'dart') {
    const base = Math.atan2(ship.y - y, ship.x - x);
    for (let i = 0; i < count; i++) {
      const off = count === 1 ? 0 : (i - (count - 1) / 2) * spreadRad;
      fireEBullet(x, y, Math.cos(base + off) * speed, Math.sin(base + off) * speed, r, kind);
    }
  }

  /* ---------- Escalating Wave Director ---------- */
  function getLevelScale() {
    const s = sector - 1;
    const w = wave - 1;
    return {
      hp: 1 + s * 0.36 + w * 0.08,
      moveSpd: Math.min(1.9, 1 + s * 0.14 + w * 0.03),
      bulletSpd: Math.min(2.05, 1 + s * 0.18 + w * 0.05),
      fireRate: Math.min(2.3, 1 + s * 0.24 + w * 0.06),
    };
  }

  function spawnWave(waveNum) {
    const sc = getLevelScale();
    waveSpawned = true;

    if (waveNum === 1) {
      const count = Math.min(18, 8 + sector * 2);
      const cols = count >= 14 ? 5 : 4;
      for (let i = 0; i < count; i++) {
        const fromLeft = i % 2 === 0;
        const row = Math.floor(i / cols);
        const col = i % cols;
        const span = cols === 5 ? 78 : 98;
        const x0 = cols === 5 ? 72 : 80;
        enemies.push({
          kind: 'dart',
          x: fromLeft ? -24 : W + 24, y: 54 + row * 38,
          targetX: x0 + col * span, targetY: 82 + row * 48,
          age: -i * Math.max(0.08, 0.14 - sector * 0.01),
          hp: Math.ceil(2.8 * sc.hp), maxHp: Math.ceil(2.8 * sc.hp),
          r: 14, hitFlash: 0, fireCd: rand(0.95, 2.0) / sc.fireRate, score: 140 + sector * 20,
          dropKind: i === count - 1 ? 'weapon' : null, phase: rand(0, 6.28),
        });
      }
      setStatus(`Sector ${sector} · Wave 1 — Scout Interceptors (×${sc.bulletSpd.toFixed(1)} fire)`);
    } else if (waveNum === 2) {
      const rocks = Math.min(10, 5 + sector);
      for (let i = 0; i < rocks; i++) {
        enemies.push({
          kind: 'asteroid', x: rand(42, W - 42), y: -40 - i * 74,
          vx: rand(-28, 28) * sc.moveSpd, vy: rand(72, 106) * Math.min(1.65, sc.moveSpd),
          rot: rand(0, 6.28), vrot: rand(-2.4, 2.4),
          verts: Array.from({ length: 7 }, (_, k) => ({ a: (k / 7) * Math.PI * 2, rad: rand(0.78, 1.12) })),
          size: 2, hp: Math.ceil(5.2 * sc.hp), maxHp: Math.ceil(5.2 * sc.hp),
          r: 21, age: 0, hitFlash: 0, score: 210 + sector * 25,
          dropKind: i === 2 ? 'drone' : null,
        });
      }
      const vipers = Math.min(9, 4 + sector);
      for (let i = 0; i < vipers; i++) {
        const left = i % 2 === 0;
        enemies.push({
          kind: 'viper', x: left ? -26 : W + 26, y: 86 + (i % 3) * 42,
          targetX: left ? 82 + (i % 2) * 56 : W - 82 - (i % 2) * 56,
          targetY: 88 + Math.floor(i / 2) * 54,
          age: -0.45 - i * 0.2, hp: Math.ceil(5 * sc.hp), maxHp: Math.ceil(5 * sc.hp),
          r: 17, hitFlash: 0, fireCd: rand(0.85, 1.65) / sc.fireRate, score: 270 + sector * 35,
          dropKind: i === Math.min(3, vipers - 1) ? 'shield' : null, phase: rand(0, 6.28),
        });
      }
      setStatus(`Sector ${sector} · Wave 2 — Strike Vipers & Asteroids`);
    } else if (waveNum === 3) {
      const heavies = Math.min(4, 2 + Math.floor(sector / 2));
      for (let i = 0; i < heavies; i++) {
        const tx = (W / (heavies + 1)) * (i + 1);
        enemies.push({
          kind: 'heavy', x: tx, y: -50 - i * 32, targetX: tx, targetY: 108 + (i % 2) * 28,
          age: -i * 0.22, hp: Math.ceil(17 * sc.hp), maxHp: Math.ceil(17 * sc.hp),
          r: 26, hitFlash: 0, fireCd: rand(0.95, 1.55) / sc.fireRate, score: 560 + sector * 80,
          dropKind: i === 0 ? 'weapon' : 'nova', phase: i * 1.4,
        });
      }
      const escorts = Math.min(10, 5 + sector);
      for (let i = 0; i < escorts; i++) {
        enemies.push({
          kind: 'dart', x: i % 2 === 0 ? -24 : W + 24, y: 60,
          targetX: 56 + ((i * 74) % (W - 112)), targetY: 184 + (i % 2) * 32,
          age: -0.9 - i * 0.18, hp: Math.ceil(3.4 * sc.hp), maxHp: Math.ceil(3.4 * sc.hp),
          r: 14, hitFlash: 0, fireCd: rand(0.9, 1.8) / sc.fireRate, score: 160 + sector * 25, phase: i,
        });
      }
      setStatus(`Sector ${sector} · Wave 3 — Armored Corvettes`);
    } else {
      bossWarningCd = 1.65;
      addTrauma(0.35);
      sfxBossHorn();
      const bossHp = Math.ceil(118 * sc.hp);
      enemies.push({
        kind: 'boss', x: W * 0.5, y: -80, targetX: W * 0.5, targetY: 108,
        age: 0, hp: bossHp, maxHp: bossHp, r: 44, hitFlash: 0,
        fireCd: 1.25 / sc.fireRate, spiralCd: 0.45 / Math.min(1.85, sc.fireRate),
        spiralAngle: 0, score: 2600 * sector,
        dropKind: 'weapon',
      });
      setStatus(`WARNING · Sector ${sector} Boss: ECLIPSE CARRIER`);
    }
    hudDirty = true;
  }

  function clearEnemyBullets(cx, cy, radius = 9999, scoreEach = 0) {
    let cleared = 0;
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const b = enemyBullets[i];
      if (Math.hypot(b.x - cx, b.y - cy) <= radius) {
        if (sparks.length < MAX_SPARKS) {
          spawnSparks(b.x, b.y, 1, pal.accent, 65, 5);
        }
        enemyBullets.splice(i, 1);
        cleared += 1;
      }
    }
    if (scoreEach && cleared) score += cleared * scoreEach;
  }

  function triggerNova() {
    if (mode !== 'playing' || novas <= 0) return;
    novas -= 1;
    ship.invuln = Math.max(ship.invuln, 1.15);
    addTrauma(0.8);
    sfxNova();
    spawnShockwave(ship.x, ship.y, W * 1.15, pal.accent, 5, 0.52);
    spawnSparks(ship.x, ship.y, 16, pal.accent, 240, 12);
    clearEnemyBullets(ship.x, ship.y, 9999, 20);
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (!e || e.age < 0) continue;
      e.hp -= e.kind === 'boss' ? 32 : 18;
      e.hitFlash = 0.12;
      if (e.hp <= 0) killEnemy(i);
    }
    addPopup(W * 0.5, H * 0.4, 'NOVA PULSE!', pal.accent, 1.3);
    setStatus('Nova Pulse cleared the sector!');
    hudDirty = true;
    updateHud(true);
  }

  function killEnemy(idx) {
    const e = enemies[idx];
    if (!e) return;
    enemies.splice(idx, 1);
    score += Math.floor(e.score * combo);
    combo = Math.min(8, combo + (e.kind === 'heavy' || e.kind === 'boss' ? 0.5 : 0.25));
    comboTimer = 4.2;
    novaCharge = Math.min(100, novaCharge + (e.kind === 'boss' ? 40 : e.kind === 'heavy' ? 14 : 6));
    if (novaCharge >= 100 && novas < 3) {
      novaCharge = 0; novas += 1;
      addPopup(ship.x, ship.y - 26, '+1 NOVA!', pal.amber, 1.1);
    }
    hudDirty = true;

    if (e.kind === 'asteroid' && e.size > 1) {
      sfxBoom(2); addTrauma(0.24);
      spawnExplosion(e.x, e.y, 1);
      for (const s of [-1, 1]) {
        enemies.push({
          kind: 'asteroid', x: e.x + s * 10, y: e.y,
          vx: e.vx + s * rand(36, 62), vy: rand(86, 120),
          rot: rand(0, 6.28), vrot: rand(-3.5, 3.5),
          verts: Array.from({ length: 6 }, (_, k) => ({ a: (k / 6) * Math.PI * 2, rad: rand(0.75, 1.12) })),
          size: 1, hp: 3, maxHp: 3, r: 12, age: 0, hitFlash: 0.08, score: 100,
        });
      }
      return;
    }

    if (e.kind === 'boss') {
      sfxBoom(3); addTrauma(1.0);
      clearEnemyBullets(e.x, e.y, 9999, 25);
      // Staged cinematic chain detonation across the dreadnought!
      spawnExplosion(e.x, e.y, 3);
      bossBlasts.push(
        { x: e.x - 42, y: e.y + 6, delay: 0.14, tier: 2 },
        { x: e.x + 42, y: e.y - 4, delay: 0.28, tier: 2 },
        { x: e.x, y: e.y + 18, delay: 0.42, tier: 3 },
      );
      spawnPickup(e.x - 24, e.y, weaponLevel < 4 ? 'weapon' : 'shield');
      spawnPickup(e.x + 24, e.y, novas < 3 ? 'nova' : 'drone');
      addPopup(e.x, e.y, 'CARRIER DESTROYED!', pal.amber, 1.25);
      setStatus(`Sector ${sector} cleared!`);
      saveRecord();
      return;
    }

    const tier = e.kind === 'heavy' ? 2 : 1;
    sfxBoom(tier);
    addTrauma(tier === 2 ? 0.38 : 0.14);
    spawnExplosion(e.x, e.y, tier);
    maybeDropPickup(e);
  }

  function handlePlayerHit() {
    if (ship.invuln > 0 || mode !== 'playing') return;
    hudDirty = true;
    if (shield) {
      shield = false; ship.invuln = 1.25;
      addTrauma(0.5); sfxBoom(2);
      spawnShockwave(ship.x, ship.y, 115, pal.shield, 3.5, 0.38);
      clearEnemyBullets(ship.x, ship.y, 115, 0);
      addPopup(ship.x, ship.y - 24, 'SHIELD BROKEN!', pal.accent, 1.05);
      setStatus('Shield absorbed the hit — watch out!');
      updateHud(true);
      return;
    }

    lives -= 1; combo = 1; comboTimer = 0;
    weaponLevel = Math.max(1, weaponLevel - 1);
    ship.invuln = 2.0; addTrauma(0.85); sfxPlayerHit();
    spawnExplosion(ship.x, ship.y, 2);
    clearEnemyBullets(ship.x, ship.y, 150, 0);

    if (lives <= 0) {
      lives = 0; mode = 'gameover'; saveRecord(); stopBgm();
      if (playBtn) playBtn.textContent = 'Retry';
      setStatus(`Ship down in Sector ${sector}-${wave} · Score ${Math.floor(score)}`);
    } else {
      addPopup(ship.x, ship.y - 24, 'HULL HIT!', pal.danger, 1.1);
      setStatus(`Hull breached! ${lives} ship${lives === 1 ? '' : 's'} left.`);
    }
    updateHud(true);
  }

  function firePlayerVolley() {
    if (playerBullets.length >= MAX_PBULLETS - 4) return;
    volleyCount += 1;
    const x = ship.x;
    const y = ship.y - 16;
    const spd = -600;
    sfxShot(weaponLevel);

    if (weaponLevel === 1) {
      playerBullets.push({ x, y, vx: 0, vy: spd, dmg: 2.2, r: 4, kind: 'pBolt' });
    } else if (weaponLevel === 2) {
      playerBullets.push({ x: x - 7, y, vx: 0, vy: spd, dmg: 1.7, r: 3.5, kind: 'pBolt' });
      playerBullets.push({ x: x + 7, y, vx: 0, vy: spd, dmg: 1.7, r: 3.5, kind: 'pBolt' });
    } else if (weaponLevel === 3) {
      playerBullets.push({ x, y: y - 4, vx: 0, vy: spd - 35, dmg: 2.1, r: 3.8, kind: 'pBolt' });
      playerBullets.push({ x: x - 9, y: y + 2, vx: -72, vy: spd + 20, dmg: 1.6, r: 3.2, kind: 'pBolt' });
      playerBullets.push({ x: x + 9, y: y + 2, vx: 72, vy: spd + 20, dmg: 1.6, r: 3.2, kind: 'pBolt' });
    } else {
      playerBullets.push({ x, y: y - 5, vx: 0, vy: spd - 90, dmg: 3.1, r: 4.5, kind: 'pPierce', piercing: true });
      playerBullets.push({ x: x - 11, y: y + 2, vx: -86, vy: spd + 20, dmg: 1.85, r: 3.4, kind: 'pBolt' });
      playerBullets.push({ x: x + 11, y: y + 2, vx: 86, vy: spd + 20, dmg: 1.85, r: 3.4, kind: 'pBolt' });
    }

    if (volleyCount % 2 === 0) {
      for (let i = 0; i < ship.drones; i++) {
        const dp = dronePos[i];
        playerBullets.push({ x: dp.x, y: dp.y - 10, vx: 0, vy: spd + 20, dmg: 1.4, r: 3, kind: 'pDrone' });
      }
    }
  }

  function resetGame() {
    score = 0; sector = 1; wave = 1; lives = 3;
    weaponLevel = 1; shield = true; novas = 2; novaCharge = 0;
    combo = 1; comboTimer = 0; trauma = 0; fireCd = 0; volleyCount = 0;
    waveSpawned = false; waveClearCd = 0; lastClearBonus = 0; bossWarningCd = 0; clearedWasSector = false;
    enemyBullets = []; playerBullets = []; enemies = []; pickups = [];
    sparks = []; explosions = []; bossBlasts = []; shockwaves = []; popups = [];
    ship.x = W * 0.5; ship.y = H - 82; ship.tx = W * 0.5; ship.ty = H - 82;
    ship.vx = 0; ship.vy = 0; ship.bank = 0; ship.invuln = 0; ship.drones = 0;
    dronePos[0] = { x: ship.x - 38, y: ship.y + 8 };
    dronePos[1] = { x: ship.x + 38, y: ship.y + 8 };
    spawnWave(1);
    hudDirty = true;
    updateHud(true);
  }

  function advanceToNextLevel() {
    if (mode !== 'levelclear') return;
    enemyBullets = [];
    waveSpawned = false;
    if (wave < 4) wave += 1;
    else { wave = 1; sector += 1; saveRecord(); }
    spawnWave(wave);
    mode = 'playing';
    ship.invuln = Math.max(ship.invuln, 0.9);
    if (playBtn) playBtn.textContent = 'Pause';
    canvas.focus?.({ preventScroll: true });
    hudDirty = true;
    updateHud(true);
    startLoop();
    startBgm();
  }

  /* ---------- Silky Update Loop ---------- */
  function update(dt) {
    animTime += dt;
    trauma = Math.max(0, trauma - dt * 2.1);
    bossWarningCd = Math.max(0, bossWarningCd - dt);

    const starSpeed = mode === 'playing' ? 1.0 : 0.4;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.y += s.z * 70 * starSpeed * dt;
      if (s.y > H + 10) { s.y = -10; s.x = rand(0, W); }
    }

    if (mode !== 'playing') return;

    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 1;
    }

    ship.invuln = Math.max(0, ship.invuln - dt);
    ship.focus = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const maxSpd = ship.focus ? 185 : 360;
    let kx = 0, ky = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) kx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) kx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) ky -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) ky += 1;

    if (kx !== 0 || ky !== 0) {
      pointerActive = false;
      const m = Math.hypot(kx, ky);
      const blend = 1 - Math.exp(-18 * dt);
      ship.vx += ((kx / m) * maxSpd - ship.vx) * blend;
      ship.vy += ((ky / m) * maxSpd - ship.vy) * blend;
      ship.x = clamp(ship.x + ship.vx * dt, 22, W - 22);
      ship.y = clamp(ship.y + ship.vy * dt, 54, H - 28);
    } else if (pointerActive) {
      const dx = ship.tx - ship.x;
      const dy = ship.ty - ship.y;
      const blend = 1 - Math.exp(-16 * dt);
      ship.vx = (dx * blend) / Math.max(0.001, dt);
      ship.vy = (dy * blend) / Math.max(0.001, dt);
      ship.x = clamp(ship.x + dx * blend, 22, W - 22);
      ship.y = clamp(ship.y + dy * blend, 54, H - 28);
    } else {
      ship.vx *= Math.pow(0.002, dt);
      ship.vy *= Math.pow(0.002, dt);
    }

    ship.bank += (clamp(ship.vx / 310, -1, 1) - ship.bank) * Math.min(1, dt * 12);
    ship.thrust += (clamp(0.75 - ship.vy / 600, 0.38, 1.3) - ship.thrust) * Math.min(1, dt * 11);

    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const gx = ship.x + side * (ship.focus ? 24 : 36);
      const gy = ship.y + (ship.focus ? -12 : 8) + Math.sin(animTime * 3.8 + i * 3.14) * 3.5;
      dronePos[i].x += (gx - dronePos[i].x) * Math.min(1, dt * 11);
      dronePos[i].y += (gy - dronePos[i].y) * Math.min(1, dt * 11);
    }

    fireCd -= dt;
    if (fireCd <= 0) {
      fireCd = weaponLevel >= 4 ? 0.2 : weaponLevel === 3 ? 0.22 : weaponLevel === 2 ? 0.23 : 0.24;
      firePlayerVolley();
    }

    for (let i = playerBullets.length - 1; i >= 0; i--) {
      const b = playerBullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < -20 || b.x < -20 || b.x > W + 20) {
        playerBullets.splice(i, 1);
        continue;
      }
      let remove = false;
      for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        if (!e || e.age < -0.1 || e.y < -30) continue;
        const dx = b.x - e.x; const dy = b.y - e.y;
        const rr = e.r + b.r;
        if (dx * dx + dy * dy <= rr * rr) {
          e.hp -= b.dmg;
          e.hitFlash = 0.07;
          spawnSparks(b.x, b.y, 2, pal.pBulletCore, 90, 5);
          if (e.hp <= 0) killEnemy(j);
          if (!b.piercing) { remove = true; break; }
        }
      }
      if (remove) playerBullets.splice(i, 1);
    }

    const sc = getLevelScale();
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (!e) continue;
      e.age += dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.age < 0) continue;

      if (e.kind === 'asteroid') {
        e.x += e.vx * dt; e.y += e.vy * dt; e.rot += e.vrot * dt;
        if (e.x < 18 || e.x > W - 18) e.vx *= -1;
        if (e.y > H + 40) { enemies.splice(i, 1); continue; }
      } else if (e.kind === 'dart') {
        const tx = e.targetX + Math.sin(e.age * 1.9 * sc.moveSpd + e.phase) * 34;
        const ty = e.targetY + Math.cos(e.age * 1.35 * sc.moveSpd + e.phase) * 16 + (e.age > 7.5 ? (e.age - 7.5) * 48 * sc.moveSpd : 0);
        e.x += (tx - e.x) * Math.min(1, dt * 4.0);
        e.y += (ty - e.y) * Math.min(1, dt * 4.0);
        e.fireCd -= dt;
        if (e.fireCd <= 0 && e.y > 24 && e.y < H - 140) {
          e.fireCd = rand(1.9, 3.0) / sc.fireRate;
          const cnt = sector >= 3 ? 3 : sector >= 2 ? 2 : 1;
          fireAimed(e.x, e.y + 12, 182 * sc.bulletSpd, 0.22, cnt, 4.2, 'dart');
        }
        if (e.y > H + 30) { enemies.splice(i, 1); continue; }
      } else if (e.kind === 'viper') {
        const tx = e.targetX + Math.sin(e.age * 2.4 * sc.moveSpd + e.phase) * 58;
        const ty = e.targetY + Math.sin(e.age * 1.25 * sc.moveSpd + e.phase) * 22;
        e.x += (tx - e.x) * Math.min(1, dt * 3.8);
        e.y += (ty - e.y) * Math.min(1, dt * 3.8);
        e.fireCd -= dt;
        if (e.fireCd <= 0 && e.y > 30) {
          e.fireCd = rand(1.5, 2.25) / sc.fireRate;
          const cnt = Math.min(4, 2 + Math.floor((sector - 1) * 0.8 + 0.5));
          fireAimed(e.x, e.y + 14, 204 * sc.bulletSpd, 0.2, cnt, 4.2, 'dart');
        }
      } else if (e.kind === 'heavy') {
        e.x += (e.targetX + Math.sin(e.age * 1.25 * sc.moveSpd + e.phase) * 36 - e.x) * Math.min(1, dt * 2.9);
        e.y += (e.targetY - e.y) * Math.min(1, dt * 2.9);
        e.fireCd -= dt;
        if (e.fireCd <= 0 && e.y > 40) {
          e.fireCd = 2.05 / sc.fireRate;
          const n = Math.min(16, 6 + sector * 2);
          for (let k = 0; k < n; k++) {
            const a = (k / n) * Math.PI * 2 + e.age * 0.42;
            fireEBullet(e.x, e.y + 6, Math.cos(a) * 124 * sc.bulletSpd, Math.sin(a) * 124 * sc.bulletSpd, 4.4, 'shard');
          }
          if (sector >= 2) {
            fireAimed(e.x, e.y + 18, 205 * sc.bulletSpd, 0.22, Math.min(3, sector), 4.2, 'dart');
          }
        }
      } else if (e.kind === 'boss') {
        const hr = e.hp / e.maxHp;
        const speedMul = (hr < 0.55 ? 1.18 : 0.78) * Math.min(1.5, sc.moveSpd);
        e.x += (W * 0.5 + Math.sin(e.age * speedMul) * (hr < 0.55 ? 128 : 96) - e.x) * Math.min(1, dt * 3.0);
        e.y += (e.targetY - e.y) * Math.min(1, dt * 2.6);
        e.fireCd -= dt;
        if (e.fireCd <= 0 && e.y > 45) {
          e.fireCd = (hr < 0.55 ? 1.12 : 1.48) / Math.min(1.85, sc.fireRate);
          const wingCnt = Math.min(5, (hr < 0.55 ? 3 : 2) + Math.floor((sector - 1) / 2));
          fireAimed(e.x - 36, e.y + 24, 198 * sc.bulletSpd, 0.14, wingCnt, 4.2, 'dart');
          fireAimed(e.x + 36, e.y + 24, 198 * sc.bulletSpd, 0.14, wingCnt, 4.2, 'dart');
        }
        e.spiralCd -= dt;
        if (e.spiralCd <= 0 && e.y > 60) {
          e.spiralCd = (hr < 0.55 ? 0.34 : 0.46) / Math.min(1.8, sc.fireRate);
          e.spiralAngle += 0.48 + Math.min(0.18, sector * 0.03);
          const arms = Math.min(7, (hr < 0.55 ? 4 : 3) + Math.floor(sector / 2));
          for (let a = 0; a < arms; a++) {
            const ang = e.spiralAngle + (a / arms) * Math.PI * 2;
            fireEBullet(e.x, e.y + 12, Math.cos(ang) * 116 * sc.bulletSpd, Math.sin(ang) * 116 * sc.bulletSpd, 4.5, 'shard');
          }
        }
      }

      const cdx = e.x - ship.x; const cdy = e.y - ship.y;
      const crr = e.r * 0.78 + CORE_RADIUS;
      if (cdx * cdx + cdy * cdy <= crr * crr) { handlePlayerHit(); break; }
    }

    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const b = enemyBullets[i];
      if (!b) continue;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < -26 || b.y > H + 26 || b.x < -26 || b.x > W + 26) {
        enemyBullets.splice(i, 1);
        continue;
      }
      const dx = b.x - ship.x; const dy = b.y - ship.y;
      const d2 = dx * dx + dy * dy;
      const hitR = CORE_RADIUS + b.r * 0.65;
      if (d2 <= hitR * hitR) {
        enemyBullets.splice(i, 1);
        handlePlayerHit();
        break;
      }
      const grR = GRAZE_RADIUS + b.r;
      if (!b.grazed && ship.invuln <= 0 && d2 <= grR * grR) {
        b.grazed = true;
        score += 25 * combo;
        novaCharge = Math.min(100, novaCharge + 5);
        if (novaCharge >= 100 && novas < 3) {
          novaCharge = 0; novas += 1;
          addPopup(ship.x, ship.y - 26, '+1 NOVA!', pal.amber, 1.1);
        }
        hudDirty = true;
        sfxGraze();
        spawnSparks((b.x + ship.x) * 0.5, (b.y + ship.y) * 0.5, 2, pal.amber, 80, 5);
      }
    }

    for (let i = pickups.length - 1; i >= 0; i--) {
      const pk = pickups[i];
      pk.phase += dt * 4;
      const dx = ship.x - pk.x; const dy = ship.y - pk.y;
      const d = Math.hypot(dx, dy);
      if (d < 105) {
        const pull = 310 * dt / Math.max(1, d);
        pk.x += dx * pull; pk.y += dy * pull;
      } else {
        pk.y += pk.vy * dt;
      }
      if (d < 24) {
        sfxPickup(pk.kind);
        spawnShockwave(pk.x, pk.y, 44, pal.emerald, 2.5, 0.28);
        if (pk.kind === 'weapon') {
          if (weaponLevel < 4) { weaponLevel += 1; addPopup(pk.x, pk.y, `WEAPON Lv${weaponLevel}!`, pal.accent, 1.08); }
          else { score += 500; addPopup(pk.x, pk.y, 'MAX +500', pal.amber, 1.05); }
        } else if (pk.kind === 'drone') {
          if (ship.drones < 2) { ship.drones += 1; addPopup(pk.x, pk.y, 'WING DRONE!', pal.drone, 1.08); }
          else { score += 450; addPopup(pk.x, pk.y, '+450', pal.amber, 1.0); }
        } else if (pk.kind === 'shield') {
          shield = true; addPopup(pk.x, pk.y, 'SHIELD UP!', pal.accent, 1.08);
        } else {
          if (novas < 3) { novas += 1; addPopup(pk.x, pk.y, 'NOVA +1!', pal.amber, 1.08); }
          else { score += 400; addPopup(pk.x, pk.y, '+400', pal.amber, 1.0); }
        }
        pickups.splice(i, 1);
        hudDirty = true;
        updateHud(true);
        continue;
      }
      if (pk.y > H + 30) pickups.splice(i, 1);
    }

    // Staged boss chain explosions
    for (let i = bossBlasts.length - 1; i >= 0; i--) {
      const bb = bossBlasts[i];
      bb.delay -= dt;
      if (bb.delay <= 0) {
        spawnExplosion(bb.x, bb.y, bb.tier);
        sfxBoom(bb.tier);
        addTrauma(0.5);
        bossBlasts.splice(i, 1);
      }
    }

    for (let i = explosions.length - 1; i >= 0; i--) {
      explosions[i].t += dt;
      if (explosions[i].t >= explosions[i].dur) explosions.splice(i, 1);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i]; sw.t += dt;
      const p = Math.min(1, sw.t / sw.dur);
      sw.r = sw.maxR * (1 - (1 - p) * (1 - p) * (1 - p));
      if (sw.t >= sw.dur) shockwaves.splice(i, 1);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.x += sp.vx * dt; sp.y += sp.vy * dt;
      sp.vx *= 0.9; sp.vy *= 0.9;
      sp.life -= dt;
      if (sp.life <= 0) sparks.splice(i, 1);
    }
    for (let i = popups.length - 1; i >= 0; i--) {
      popups[i].y -= 32 * dt; popups[i].life -= dt * 1.15;
      if (popups[i].life <= 0) popups.splice(i, 1);
    }

    if (waveSpawned && enemies.length === 0 && bossBlasts.length === 0) {
      if (waveClearCd <= 0) {
        waveClearCd = 0.85;
        lastClearBonus = 250 * sector * wave;
        score += lastClearBonus;
        clearedWasSector = wave === 4;
        clearEnemyBullets(W * 0.5, H * 0.5, 9999, 0);
        sfxLevelClear();
        hudDirty = true;
        addPopup(W * 0.5, H * 0.42, `${clearedWasSector ? 'SECTOR' : 'WAVE'} CLEAR +${lastClearBonus}`, pal.emerald, 1.18);
      } else {
        waveClearCd -= dt;
        if (waveClearCd <= 0) {
          mode = 'levelclear';
          stopBgm();
          if (playBtn) playBtn.textContent = 'Continue';
          const nextLbl = clearedWasSector ? `Sector ${sector + 1}-1` : `Sector ${sector}-${wave + 1}`;
          setStatus(`${clearedWasSector ? `Sector ${sector}` : `Wave ${sector}-${wave}`} cleared! Tap screen for ${nextLbl}`);
          hudDirty = true;
          updateHud(true);
        }
      }
    }

    hudTick += dt;
    if (hudTick >= 0.1) { hudTick = 0; updateHud(); }
  }

  /* ---------- Realistic Sculpted Enemy Warship Renderers ---------- */
  function drawEnemyShip(e, p) {
    const ex = e.x;
    const ey = e.y;
    const flash = e.hitFlash > 0;
    const engineFlicker = 0.8 + Math.sin(animTime * 42 + e.age * 7) * 0.25;

    if (e.kind === 'asteroid') {
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(e.rot);
      ctx.beginPath();
      for (let k = 0; k < e.verts.length; k++) {
        const v = e.verts[k];
        const rx = Math.cos(v.a) * e.r * v.rad;
        const ry = Math.sin(v.a) * e.r * v.rad;
        if (k === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.fillStyle = flash ? '#fff' : p.rockFill;
      ctx.fill();
      if (!flash) {
        // Faceted inner highlight & shadow crater for 3D rock look
        ctx.fillStyle = p.rockLit;
        ctx.beginPath();
        ctx.moveTo(-e.r * 0.35, -e.r * 0.45);
        ctx.lineTo(e.r * 0.28, -e.r * 0.5);
        ctx.lineTo(e.r * 0.05, 0);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = p.rockShade;
        ctx.beginPath(); ctx.arc(e.r * 0.2, e.r * 0.2, e.r * 0.24, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = flash ? p.accent : p.rockStroke;
      ctx.lineWidth = 1.8; ctx.stroke();
      ctx.restore();
      return;
    }

    if (e.kind === 'dart') {
      // Scout Interceptor: swept wings, metallic hull, canopy, twin rear thrusters
      ctx.fillStyle = p.engineGlow;
      ctx.fillRect(ex - 6, ey - 14 - 5 * engineFlicker, 3, 5 * engineFlicker);
      ctx.fillRect(ex + 3, ey - 14 - 5 * engineFlicker, 3, 5 * engineFlicker);

      // Swept outer wings
      ctx.fillStyle = flash ? '#fff' : p.hullDark;
      ctx.strokeStyle = flash ? '#fff' : p.danger;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(ex, ey + 15);
      ctx.lineTo(ex - 15, ey - 6);
      ctx.lineTo(ex - 12, ey - 12);
      ctx.lineTo(ex - 4, ey - 9);
      ctx.lineTo(ex + 4, ey - 9);
      ctx.lineTo(ex + 12, ey - 12);
      ctx.lineTo(ex + 15, ey - 6);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      if (!flash) {
        // Armored fuselage spine
        ctx.fillStyle = p.hullMid;
        ctx.beginPath();
        ctx.moveTo(ex, ey + 14); ctx.lineTo(ex - 5, ey - 10); ctx.lineTo(ex + 5, ey - 10);
        ctx.closePath(); ctx.fill();
        // Glowing cockpit canopy
        ctx.fillStyle = p.cockpitRed;
        ctx.beginPath(); ctx.ellipse(ex, ey + 1, 2.6, 5.2, 0, 0, Math.PI * 2); ctx.fill();
        // Wingtip gun barrels
        ctx.fillStyle = p.hullLight;
        ctx.fillRect(ex - 13, ey - 4, 2, 7);
        ctx.fillRect(ex + 11, ey - 4, 2, 7);
      }
      return;
    }

    if (e.kind === 'viper') {
      // Delta Strike Fighter: twin-boom forward-swept gunship
      ctx.fillStyle = p.cockpitAmber;
      ctx.fillRect(ex - 8, ey - 18 - 6 * engineFlicker, 3.5, 6 * engineFlicker);
      ctx.fillRect(ex + 4.5, ey - 18 - 6 * engineFlicker, 3.5, 6 * engineFlicker);

      ctx.fillStyle = flash ? '#fff' : p.hullDark;
      ctx.strokeStyle = flash ? '#fff' : p.amber;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ex, ey + 19);
      ctx.lineTo(ex - 6, ey + 6);
      ctx.lineTo(ex - 19, ey + 3);
      ctx.lineTo(ex - 16, ey - 11);
      ctx.lineTo(ex - 7, ey - 15);
      ctx.lineTo(ex + 7, ey - 15);
      ctx.lineTo(ex + 16, ey - 11);
      ctx.lineTo(ex + 19, ey + 3);
      ctx.lineTo(ex + 6, ey + 6);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      if (!flash) {
        ctx.fillStyle = p.hullMid;
        ctx.beginPath();
        ctx.moveTo(ex, ey + 16); ctx.lineTo(ex - 7, ey - 12); ctx.lineTo(ex + 7, ey - 12);
        ctx.closePath(); ctx.fill();
        // Under-wing twin blasters
        ctx.fillStyle = p.hullLight;
        ctx.fillRect(ex - 14, ey - 1, 3, 10);
        ctx.fillRect(ex + 11, ey - 1, 3, 10);
        // Amber visor slit
        ctx.fillStyle = p.cockpitAmber;
        ctx.fillRect(ex - 4, ey - 2, 8, 3.5);
      }
      return;
    }

    if (e.kind === 'heavy') {
      // Armored Corvette Frigate: layered plates, turret sponsons, reactor dome, HP arc
      ctx.fillStyle = p.engineGlow;
      ctx.fillRect(ex - 12, ey - 24 - 8 * engineFlicker, 5, 8 * engineFlicker);
      ctx.fillRect(ex + 7, ey - 24 - 8 * engineFlicker, 5, 8 * engineFlicker);

      ctx.fillStyle = flash ? '#fff' : p.hullDark;
      ctx.strokeStyle = flash ? '#fff' : p.amber;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ex, ey + 24);
      ctx.lineTo(ex - 12, ey + 18);
      ctx.lineTo(ex - 26, ey + 4);
      ctx.lineTo(ex - 22, ey - 14);
      ctx.lineTo(ex - 10, ey - 22);
      ctx.lineTo(ex + 10, ey - 22);
      ctx.lineTo(ex + 22, ey - 14);
      ctx.lineTo(ex + 26, ey + 4);
      ctx.lineTo(ex + 12, ey + 18);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      if (!flash) {
        // Raised inner armor deck
        ctx.fillStyle = p.hullMid;
        ctx.fillRect(ex - 12, ey - 15, 24, 28);
        // Turret sponsons + gun barrels
        ctx.fillStyle = p.hullLight;
        ctx.fillRect(ex - 21, ey + 2, 6, 13);
        ctx.fillRect(ex + 15, ey + 2, 6, 13);
        // Reactor core dome
        ctx.fillStyle = p.danger;
        ctx.beginPath(); ctx.arc(ex, ey + 1, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(ex, ey + 1, 2.8, 0, Math.PI * 2); ctx.fill();
      }
      const hr = clamp(e.hp / e.maxHp, 0, 1);
      ctx.strokeStyle = p.amber; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(ex, ey, 31, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hr); ctx.stroke();
      return;
    }

    // ECLIPSE CARRIER Dreadnought Boss
    ctx.fillStyle = p.engineGlow;
    [-34, -14, 10, 30].forEach((ox) => {
      ctx.fillRect(ex + ox, ey - 38 - 11 * engineFlicker, 5, 11 * engineFlicker);
    });

    ctx.fillStyle = flash ? '#fff' : p.hullDark;
    ctx.strokeStyle = flash ? '#fff' : p.bossRim;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(ex, ey + 42);
    ctx.lineTo(ex - 22, ey + 30);
    ctx.lineTo(ex - 48, ey + 24);
    ctx.lineTo(ex - 64, ey + 2);
    ctx.lineTo(ex - 54, ey - 24);
    ctx.lineTo(ex - 24, ey - 34);
    ctx.lineTo(ex + 24, ey - 34);
    ctx.lineTo(ex + 54, ey - 24);
    ctx.lineTo(ex + 64, ey + 2);
    ctx.lineTo(ex + 48, ey + 24);
    ctx.lineTo(ex + 22, ey + 30);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    if (!flash) {
      // Chamfered flight deck panels
      ctx.fillStyle = p.hullMid;
      ctx.fillRect(ex - 40, ey - 22, 80, 36);
      // Recessed central hangar bay runway
      ctx.fillStyle = '#090d16';
      ctx.fillRect(ex - 9, ey - 18, 18, 46);
      ctx.fillStyle = p.amber;
      for (let ry = -12; ry <= 18; ry += 10) {
        ctx.fillRect(ex - 1.5, ey + ry, 3, 4);
      }
      // 4 wing gun batteries
      ctx.fillStyle = p.hullLight;
      [-44, -26, 20, 38].forEach((bx) => {
        ctx.fillRect(ex + bx, ey + 14, 6, 15);
      });
      // Pulsing core reactor ring
      const cr = 11 + Math.sin(animTime * 8) * 1.8;
      ctx.fillStyle = p.danger;
      ctx.beginPath(); ctx.arc(ex, ey + 4, cr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(ex, ey + 4, cr * 0.42, 0, Math.PI * 2); ctx.fill();
      // Raised bridge tower
      ctx.strokeStyle = p.hullEdge; ctx.lineWidth = 1.5;
      ctx.strokeRect(ex - 18, ey - 26, 36, 12);
    }
  }

  /* ---------- Fast, Glitch-Free Layered Renderer ---------- */
  function draw() {
    const p = pal;
    const shakeMag = reduceMotionQuery.matches ? 0 : trauma * trauma * 11;
    const hasShake = shakeMag > 0.2;

    if (hasShake) {
      ctx.save();
      ctx.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag);
    }

    ctx.fillStyle = bgGrad;
    ctx.fillRect(-14, -14, W + 28, H + 28);

    const pxOff = (ship.x - W * 0.5) * -0.05;
    ctx.strokeStyle = p.grid; ctx.lineWidth = 1;
    ctx.beginPath();
    const gx0 = ((pxOff % 48) + 48) % 48;
    const gy0 = (animTime * 26) % 48;
    for (let x = gx0; x < W; x += 48) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
    for (let y = gy0; y < H; y += 48) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();

    ctx.strokeStyle = p.arc; ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(W * 0.5 + pxOff * 0.55, H + 90, 290, Math.PI, Math.PI * 2);
    ctx.moveTo(W * 0.5 + pxOff * 0.55 - 410, H + 90);
    ctx.arc(W * 0.5 + pxOff * 0.55, H + 90, 410, Math.PI, Math.PI * 2);
    ctx.stroke();

    const drawStreaks = !reduceMotionQuery.matches;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      ctx.fillStyle = p.stars[s.colorIdx];
      ctx.fillRect(s.x + pxOff * s.z * 0.65, s.y, s.size, drawStreaks && s.z > 1 ? 7 : s.size);
    }

    // Layer 1: Neat Layered Explosions (smoke halo + fiery core flash + shockwaves + spark streaks)
    const expSpr = sprites.expGlow;
    const smokeSpr = sprites.smokeGlow;
    for (let i = 0; i < explosions.length; i++) {
      const ex = explosions[i];
      const u = ex.t / ex.dur;
      const smSize = 68 * ex.scale * (0.55 + u * 0.85);
      ctx.globalAlpha = Math.max(0, (1 - u) * 0.72);
      ctx.drawImage(smokeSpr, ex.x - smSize * 0.5, ex.y - smSize * 0.5, smSize, smSize);
      const flSize = 72 * ex.scale * (0.35 + Math.sin(Math.min(1, u * 1.35) * Math.PI * 0.5) * 0.78);
      ctx.globalAlpha = Math.max(0, Math.pow(1 - u, 1.45));
      ctx.drawImage(expSpr, ex.x - flSize * 0.5, ex.y - flSize * 0.5, flSize, flSize);
    }
    for (let i = 0; i < shockwaves.length; i++) {
      const sw = shockwaves[i];
      ctx.globalAlpha = Math.max(0, 1 - sw.t / sw.dur);
      ctx.strokeStyle = sw.color; ctx.lineWidth = sw.lineW;
      ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < sparks.length; i++) {
      const sp = sparks[i];
      const alpha = Math.max(0, sp.life / sp.maxLife);
      const spd = Math.hypot(sp.vx, sp.vy) || 1;
      const tx = sp.x - (sp.vx / spd) * sp.len * alpha;
      const ty = sp.y - (sp.vy / spd) * sp.len * alpha;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(sp.x, sp.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Layer 2: Power-Up Badges (distinct chamfered chips: W, D, S, N — zero yellow dots!)
    for (let i = 0; i < pickups.length; i++) {
      const pk = pickups[i];
      const col = pk.kind === 'weapon' ? p.accent : pk.kind === 'drone' ? p.drone : pk.kind === 'shield' ? p.emerald : p.danger;
      const lbl = pk.kind === 'weapon' ? 'W' : pk.kind === 'drone' ? 'D' : pk.kind === 'shield' ? 'S' : 'N';
      ctx.fillStyle = lightTheme ? 'rgba(255,255,255,0.92)' : 'rgba(9,17,34,0.92)';
      ctx.strokeStyle = col; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pk.x - 7, pk.y - 11); ctx.lineTo(pk.x + 7, pk.y - 11);
      ctx.lineTo(pk.x + 11, pk.y - 7); ctx.lineTo(pk.x + 11, pk.y + 7);
      ctx.lineTo(pk.x + 7, pk.y + 11); ctx.lineTo(pk.x - 7, pk.y + 11);
      ctx.lineTo(pk.x - 11, pk.y + 7); ctx.lineTo(pk.x - 11, pk.y - 7);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = col; ctx.font = 'bold 11px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center'; ctx.fillText(lbl, pk.x, pk.y + 4);
    }

    // Player Bullets
    for (let i = 0; i < playerBullets.length; i++) {
      const b = playerBullets[i];
      const spr = sprites[b.kind];
      ctx.drawImage(spr, b.x - spr.width * 0.5, b.y - spr.height * 0.5);
    }

    // Layer 3: Sculpted Enemy Warships
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e || e.age < -0.1) continue;
      drawEnemyShip(e, p);
    }

    // Layer 4: Wing-Drones + Player Ship
    for (let i = 0; i < ship.drones; i++) {
      const dp = dronePos[i];
      ctx.strokeStyle = p.drone; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dp.x, dp.y - 8); ctx.lineTo(dp.x + 7, dp.y);
      ctx.lineTo(dp.x, dp.y + 8); ctx.lineTo(dp.x - 7, dp.y);
      ctx.closePath(); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fillRect(dp.x - 1.5, dp.y - 1.5, 3, 3);
    }

    if (!(ship.invuln > 0 && Math.floor(animTime * 16) % 2 === 0)) {
      ctx.save();
      ctx.translate(ship.x, ship.y);
      ctx.rotate(ship.bank * 0.2);
      const wingScaleX = 1 - Math.abs(ship.bank) * 0.22;

      const pl = (13 + Math.sin(animTime * 36) * 3) * ship.thrust;
      ctx.fillStyle = p.thruster;
      ctx.beginPath();
      ctx.moveTo(-10, 12); ctx.lineTo(-7, 12 + pl); ctx.lineTo(-4, 12);
      ctx.moveTo(4, 12); ctx.lineTo(7, 12 + pl); ctx.lineTo(10, 12);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(-8, 12, 2, pl * 0.52);
      ctx.fillRect(6, 12, 2, pl * 0.52);

      ctx.scale(wingScaleX, 1);
      ctx.fillStyle = p.shipWing;
      ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(-20, 12); ctx.lineTo(-7, 10); ctx.lineTo(0, 16); ctx.lineTo(7, 10); ctx.lineTo(20, 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = p.shipBody;
      ctx.beginPath(); ctx.moveTo(0, -21); ctx.lineTo(-8, 8); ctx.lineTo(0, 14); ctx.lineTo(8, 8); ctx.closePath(); ctx.fill();
      ctx.restore();

      if (shield) {
        ctx.strokeStyle = p.shield; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(ship.x, ship.y, 24, 0, Math.PI * 2); ctx.stroke();
      }

      ctx.fillStyle = p.coreFill;
      ctx.strokeStyle = p.coreRim; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(ship.x, ship.y, ship.focus ? CORE_RADIUS + 1.5 : CORE_RADIUS, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }

    // Layer 5: Enemy Projectiles ALWAYS render ON TOP (crimson darts & violet/rose plasma shards — zero yellow dots!)
    const dartSpr = sprites.eDart;
    const shardSpr = sprites.eShard;
    for (let i = 0; i < enemyBullets.length; i++) {
      const b = enemyBullets[i];
      if (b.kind === 'shard') ctx.drawImage(shardSpr, b.x - 9, b.y - 9);
      else ctx.drawImage(dartSpr, b.x - 8, b.y - 8);
    }

    const boss = enemies.find((e) => e.kind === 'boss');
    if (boss) {
      const bw = W - 64;
      ctx.fillStyle = lightTheme ? 'rgba(15,23,42,0.16)' : 'rgba(255,255,255,0.15)';
      ctx.fillRect(32, 16, bw, 8);
      ctx.fillStyle = p.danger;
      ctx.fillRect(32, 16, Math.max(0, bw * (boss.hp / boss.maxHp)), 8);
      ctx.fillStyle = p.text; ctx.font = 'bold 10px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center'; ctx.fillText('ECLIPSE CARRIER', W * 0.5, 36);
    }

    if (mode === 'playing') {
      ctx.fillStyle = lightTheme ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.12)';
      ctx.fillRect(0, H - 3, W, 3);
      ctx.fillStyle = p.amber;
      ctx.fillRect(0, H - 3, W * (novaCharge / 100), 3);
      if (combo >= 1.5) {
        ctx.fillStyle = p.amber; ctx.font = 'bold 12px ui-monospace, Menlo, monospace';
        ctx.textAlign = 'left'; ctx.fillText(`×${combo.toFixed(1)}`, 14, 24);
      }
    }

    if (bossWarningCd > 0 && Math.sin(animTime * 22) > -0.25) {
      ctx.fillStyle = p.danger; ctx.font = '700 20px "Space Grotesk", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = p.textStroke;
      ctx.strokeText('WARNING · CARRIER INBOUND', W * 0.5, H * 0.44);
      ctx.fillText('WARNING · CARRIER INBOUND', W * 0.5, H * 0.44);
    }

    for (let i = 0; i < popups.length; i++) {
      const pop = popups[i];
      ctx.globalAlpha = Math.max(0, pop.life);
      ctx.font = `700 ${Math.round(13 * pop.scale)}px ui-monospace, Menlo, monospace`;
      ctx.textAlign = 'center'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round';
      ctx.strokeStyle = p.textStroke;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';

    if (hasShake) ctx.restore();

    if (mode === 'ready' || mode === 'paused' || mode === 'levelclear' || mode === 'gameover') {
      ctx.fillStyle = p.overlayBg;
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      if (mode === 'levelclear') {
        const nextTitle = clearedWasSector ? `SECTOR ${sector + 1}-1` : `WAVE ${sector}-${wave + 1}`;
        ctx.fillStyle = p.emerald;
        ctx.font = '700 12px ui-monospace, Menlo, monospace';
        ctx.fillText(`BONUS +${lastClearBonus} · SCORE ${Math.floor(score)}`, W * 0.5, H * 0.41);
        ctx.fillStyle = p.text;
        ctx.font = '700 28px "Space Grotesk", system-ui, sans-serif';
        ctx.fillText(clearedWasSector ? `SECTOR ${sector} CLEARED` : `WAVE ${sector}-${wave} CLEARED`, W * 0.5, H * 0.47);
        ctx.fillStyle = p.accent;
        ctx.font = '600 13px ui-monospace, Menlo, monospace';
        ctx.fillText(`Next: ${nextTitle} · Faster Enemy Fire`, W * 0.5, H * 0.52);
        const pulse = 0.65 + 0.35 * Math.sin(animTime * 5.2);
        ctx.globalAlpha = pulse;
        ctx.fillStyle = p.text;
        ctx.font = '700 13px ui-monospace, Menlo, monospace';
        ctx.fillText('TAP SCREEN TO CONTINUE ▸', W * 0.5, H * 0.60);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = p.text;
        ctx.font = '700 30px "Space Grotesk", system-ui, sans-serif';
        ctx.fillText(mode === 'ready' ? 'APOGEE' : mode === 'paused' ? 'PAUSED' : 'SIGNAL LOST', W * 0.5, H * 0.45);
        ctx.fillStyle = p.accent;
        ctx.font = '600 12px ui-monospace, Menlo, monospace';
        ctx.fillText(
          mode === 'ready' ? 'Tap or Play · Glide / WASD · Space = Nova'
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
    lastTime = 0;
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  }

  function startOrToggle() {
    const now = Date.now();
    if (now - lastToggleAt < 220) return;
    lastToggleAt = now;

    if (mode === 'levelclear') {
      advanceToNextLevel();
      return;
    }

    if (mode === 'ready' || mode === 'gameover') {
      resetGame();
      mode = 'playing';
      if (!userMutedBgm) bgmOn = true;
      if (!userMutedSfx) sfxOn = true;
      syncAudioButtons();
      if (playBtn) playBtn.textContent = 'Pause';
      canvas.focus?.({ preventScroll: true });
      startLoop();
      startBgm();
    } else if (mode === 'playing') {
      mode = 'paused';
      stopBgm();
      if (playBtn) playBtn.textContent = 'Resume';
      setStatus('Paused');
      stopLoop(); draw();
    } else {
      mode = 'playing';
      if (playBtn) playBtn.textContent = 'Pause';
      setStatus(`Sector ${sector} · Wave ${wave}`);
      startLoop();
      startBgm();
    }
    hudDirty = true; updateHud(true);
  }

  /* ---------- Controls (incl. Double-Tap Play / Pause on Frame!) ---------- */
  function mapPointer(e, isTouch) {
    const r = canvas.getBoundingClientRect();
    ship.tx = clamp((e.clientX - r.left) * (W / r.width), 22, W - 22);
    ship.ty = clamp((e.clientY - r.top) * (H / r.height) + (isTouch ? -38 : 0), 54, H - 28);
  }

  canvas.addEventListener('pointerdown', (e) => {
    pointerId = e.pointerId;
    pointerActive = true;
    tapDownX = e.clientX;
    tapDownY = e.clientY;
    mapPointer(e, e.pointerType === 'touch');
    if (sfxOn) ensureAudio();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' && pointerId !== null && e.pointerId !== pointerId) return;
    pointerActive = true;
    mapPointer(e, e.pointerType === 'touch');
  });
  canvas.addEventListener('pointerup', (e) => {
    pointerId = null;
    if (Math.hypot(e.clientX - tapDownX, e.clientY - tapDownY) < 16) {
      if (mode === 'levelclear') {
        advanceToNextLevel();
        return;
      }
      if (mode === 'ready') {
        startOrToggle();
        return;
      }
      const now = Date.now();
      if (now - lastTapAt <= 320) {
        lastTapAt = 0;
        startOrToggle();
      } else {
        lastTapAt = now;
      }
    }
  });
  canvas.addEventListener('pointercancel', () => { pointerId = null; });
  canvas.addEventListener('dblclick', () => {
    if (mode !== 'levelclear') startOrToggle();
  });
  canvas.addEventListener('contextmenu', (e) => {
    if (mode === 'playing') { e.preventDefault(); triggerNova(); }
  });

  window.addEventListener('keydown', (e) => {
    if (!activeTab || panelEl?.hidden) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter'].includes(e.code) && (mode === 'playing' || mode === 'levelclear')) {
      e.preventDefault();
    }
    keys.add(e.code);
    if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && mode === 'levelclear') {
      advanceToNextLevel();
      return;
    }
    if (e.code === 'Space' && !e.repeat && mode === 'playing') triggerNova();
    if (e.code === 'KeyN' && !e.repeat && mode === 'playing') triggerNova();
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.code); });

  playBtn?.addEventListener('click', startOrToggle);
  novaBtn?.addEventListener('click', triggerNova);
  resetBtn?.addEventListener('click', () => {
    resetGame(); mode = 'playing';
    if (!userMutedBgm) bgmOn = true;
    if (!userMutedSfx) sfxOn = true;
    syncAudioButtons();
    if (playBtn) playBtn.textContent = 'Pause';
    startLoop(); startBgm(); hudDirty = true; updateHud(true);
  });
  bgmBtn?.addEventListener('click', () => {
    bgmOn = !bgmOn;
    userMutedBgm = !bgmOn;
    if (bgmOn) { ensureAudio(); startBgm(); }
    else stopBgm();
    syncAudioButtons();
  });
  sfxBtn?.addEventListener('click', () => {
    sfxOn = !sfxOn;
    userMutedSfx = !sfxOn;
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
    rebuildRenderCache();
    draw();
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  syncAudioButtons();
  updateHud(true);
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
