/* ==========================================================================
   Deep-Space Warp Starfield Canvas & 10.75s Orbit Warp Intro Controller
   - Pre-allocated star pool + precomputed color buckets (zero GC hitches)
   - Pure compositor Web Animations API (zero forced offsetWidth reflows,
     zero letter-spacing relayout, zero box-shadow scaling lag)
   - Smooth 120Hz monotonic clock synced cleanly to assets/audio/intro.mp3
   - Orchestral-beat sequence: YOU -> ARE -> ENTERING -> MY -> ORBIT (buttery zoom into hero)
   - Auto-unlocks audio on first click/tap/keypress during intro when Chrome
     blocks cold unmuted autoplay
   ========================================================================== */

import { createCosmicAudio } from './cosmic-audio.js';

const STAR_COUNT = 210;
const INTRO_DURATION_SEC = 10.75;
const HERO_REVEAL_SEC = 9.54;

// Scaled ÷1.2 to stay locked to the 1.2× playback speed of assets/audio/intro.mp3:
// opening cuts (0-3.88s), letter-by-letter ORBIT (3.88-7.04s climax), finale zoom (8.54s)
const INTRO_ACTS = [
  { start: 0.0,  end: 0.96,  mode: 'ignition',     title: 'YOU',      warp: 32,  shake: 0.8 },
  { start: 0.96, end: 1.88,  mode: 'jump',         title: 'ARE',      warp: 46,  shake: 1.3 },
  { start: 1.88, end: 2.96,  mode: 'alert',        title: 'ENTERING', warp: 58,  shake: 1.8 },
  { start: 2.96, end: 3.88,  mode: 'climax',       title: 'MY',       warp: 66,  shake: 2.1 },
  { start: 3.88, end: 8.54,  mode: 'breakthrough', title: 'ORBIT',    warp: 72,  shake: 2.2 },
  { start: 8.54, end: 10.75, mode: 'landing',      title: 'ORBIT',    warp: 114, shake: 1.1 },
];

const ORBIT_WORD = 'ORBIT';
const ORBIT_LETTER_CUES = [
  { at: 3.88, warp: 70, shake: 1.8 },
  { at: 4.67, warp: 76, shake: 2.1 },
  { at: 5.5,  warp: 82, shake: 2.5 },
  { at: 6.29, warp: 89, shake: 2.8 },
  { at: 7.04, warp: 98, shake: 3.3 },
];

// Precompute static color strings so drawFrame() does zero string allocation
const HUES = [212, 196, 238, 34, 162];
const ALPHA_STEPS = 5;
const DARK_COLORS = HUES.map((h) =>
  Array.from({ length: ALPHA_STEPS }, (_, i) =>
    `hsla(${h}, 92%, ${80 + i * 4}%, ${(0.35 + i * 0.16).toFixed(2)})`,
  ),
);
const LIGHT_COLORS = HUES.map((h) =>
  Array.from({ length: ALPHA_STEPS }, (_, i) =>
    `hsla(${h}, 68%, 38%, ${(0.24 + i * 0.11).toFixed(2)})`,
  ),
);

const EASE_ORBITAL = 'cubic-bezier(0.16, 1, 0.3, 1)';
const EASE_CINEMATIC = 'cubic-bezier(0.22, 1, 0.36, 1)';
const EASE_ZOOM_IN = 'cubic-bezier(0.45, 0, 0.18, 1)';

export function createSpaceEngine({ canvas, overlay, skipBtn, soundBtn }) {
  const ctx = canvas?.getContext('2d', { alpha: true });
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let lastTime = 0;

  let warp = 1;
  let targetWarp = 1;
  let shakeAmp = 0;
  let pointerX = 0;
  let pointerY = 0;
  let smoothPX = 0;
  let smoothPY = 0;

  let paused = false;
  let isIntroRunning = false;
  let heroRevealed = false;
  let introWaitingForVisible = false;
  let pendingFromGesture = false;
  let introStartPerf = 0;
  let currentActIdx = -1;
  let revealedOrbitLetters = 0;
  let orbitLetterEls = [];
  let audioSyncedOnce = false;
  let lastRenderedSec = -1;
  let lastRenderedWarp = -1;
  let exitCleanupTimer = null;
  let calmTimer = null;

  const activeAnims = new Map();

  const callsignEl = document.getElementById('intro-callsign');
  const wordmarkEl = document.getElementById('intro-wordmark');
  const subEl = document.getElementById('intro-sub');
  const barFillEl = document.getElementById('intro-bar-fill');
  const timeEl = document.getElementById('intro-time');
  const warpEl = document.getElementById('intro-warp-readout');
  const slashEl = document.getElementById('intro-slash');
  const slash2El = document.getElementById('intro-slash-2');
  const flashEl = document.getElementById('intro-flash');
  const shockEl = document.getElementById('intro-shockwave');
  const beamsEl = document.getElementById('intro-beams');
  const portalEl = document.getElementById('intro-portal');
  const ringsEl = document.getElementById('intro-rings');

  const cosmicAudio = createCosmicAudio({
    onStateChange: (nextState) => {
      syncSoundBtn(nextState);
      if (nextState === 'playing' && isIntroRunning && !audioSyncedOnce) {
        const audioSec = cosmicAudio.getTimeSec();
        const visualElapsed = (performance.now() - introStartPerf) / 1000;
        if (audioSec !== null && audioSec >= 0 && audioSec < 1.0 && visualElapsed < 1.0) {
          introStartPerf = performance.now() - audioSec * 1000;
          audioSyncedOnce = true;
        }
      }
    },
  });

  // Pre-allocated star pool
  const stars = Array.from({ length: STAR_COUNT }, () => makeStar(true));

  function makeStar(randomZ = false) {
    const roll = Math.random();
    const hueIdx = roll < 0.2 ? 1 : roll < 0.34 ? 2 : 0;
    return {
      x: (Math.random() - 0.5) * 2.4,
      y: (Math.random() - 0.5) * 2.4,
      z: randomZ ? Math.random() * 0.96 + 0.04 : 1,
      size: Math.random() * 1.45 + 0.5,
      hueIdx,
      alphaIdx: Math.min(ALPHA_STEPS - 1, Math.floor(Math.random() * ALPHA_STEPS)),
    };
  }

  function syncSoundBtn(state) {
    if (!soundBtn) return;
    soundBtn.dataset.state = state;
    if (state === 'playing') {
      soundBtn.textContent = 'Sound: On';
      soundBtn.setAttribute('aria-pressed', 'true');
      soundBtn.setAttribute('aria-label', 'Mute intro soundtrack');
    } else if (state === 'blocked') {
      soundBtn.textContent = 'Tap for sound';
      soundBtn.setAttribute('aria-pressed', 'false');
      soundBtn.setAttribute('aria-label', 'Play intro soundtrack');
    } else {
      soundBtn.textContent = 'Sound: Off';
      soundBtn.setAttribute('aria-pressed', 'false');
      soundBtn.setAttribute('aria-label', 'Enable intro soundtrack');
    }
  }

  // Zero-reflow compositor animation helper (Web Animations API)
  function runAnim(el, keyframes, options) {
    if (!el || typeof el.animate !== 'function' || reduceQuery.matches) return;
    const prev = activeAnims.get(el);
    if (prev) prev.cancel();
    const anim = el.animate(keyframes, { fill: 'both', ...options });
    activeAnims.set(el, anim);
  }

  function resetAllAnims() {
    for (const anim of activeAnims.values()) {
      anim.cancel();
    }
    activeAnims.clear();
  }

  function buildOrbitLetters() {
    if (!wordmarkEl) return;
    wordmarkEl.textContent = '';
    wordmarkEl.classList.add('is-orbit-letters');
    wordmarkEl.setAttribute('aria-label', ORBIT_WORD);
    orbitLetterEls = [];
    for (const ch of ORBIT_WORD) {
      const span = document.createElement('span');
      span.className = 'orbit-letter';
      span.textContent = ch;
      span.setAttribute('aria-hidden', 'true');
      wordmarkEl.appendChild(span);
      orbitLetterEls.push(span);
    }
    revealedOrbitLetters = 0;
  }

  function clearOrbitLetters() {
    if (!wordmarkEl) return;
    wordmarkEl.classList.remove('is-orbit-letters');
    wordmarkEl.removeAttribute('aria-label');
    orbitLetterEls = [];
    revealedOrbitLetters = 0;
  }

  function triggerOrbitLetter(letterIdx, animate = true) {
    const el = orbitLetterEls[letterIdx];
    const cue = ORBIT_LETTER_CUES[letterIdx];
    if (!el || !cue) return;

    if (!animate || reduceQuery.matches) {
      el.style.opacity = '1';
      el.style.transform = reduceQuery.matches ? 'none' : 'translate3d(0, 0, 0) scale(1)';
      return;
    }

    targetWarp = cue.warp;
    shakeAmp = cue.shake;
    const isFinalT = letterIdx === ORBIT_LETTER_CUES.length - 1;

    runAnim(
      el,
      isFinalT
        ? [
            { opacity: 0, transform: 'translate3d(0, 22px, 0) scale(1.62)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)', offset: 0.34 },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1.06)', offset: 0.7 },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
          ]
        : [
            { opacity: 0, transform: 'translate3d(0, 18px, 0) scale(1.4)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)', offset: 0.42 },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
          ],
      { duration: isFinalT ? 720 : 520, easing: EASE_ORBITAL },
    );

    if (letterIdx === 0) {
      // O: portal ping + crisp ring snap
      runAnim(
        portalEl,
        [
          { opacity: 0, transform: 'translate3d(0, 0, 0) scale(0.28)' },
          { opacity: 0.56, transform: 'translate3d(0, 0, 0) scale(1.08)', offset: 0.34 },
          { opacity: 0, transform: 'translate3d(0, 0, 0) scale(2.8)' },
        ],
        { duration: 640, easing: EASE_ORBITAL },
      );
      runAnim(
        ringsEl,
        [
          { opacity: 0.72, transform: 'translate3d(0, 0, 0) scale(0.88)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
        ],
        { duration: 460, easing: EASE_ORBITAL },
      );
    } else if (letterIdx === 1) {
      // R: diagonal lens-flare sweep
      runAnim(
        slashEl,
        [
          { opacity: 0, transform: 'translate3d(-110%, 0, 0)' },
          { opacity: 0.78, transform: 'translate3d(0%, 0, 0)', offset: 0.3 },
          { opacity: 0, transform: 'translate3d(110%, 0, 0)' },
        ],
        { duration: 580, easing: EASE_CINEMATIC },
      );
    } else if (letterIdx === 2) {
      // B: shockwave + cross slash on brass hit
      runAnim(
        shockEl,
        [
          { opacity: 0.74, transform: 'translate3d(0, 0, 0) scale(0.34)' },
          { opacity: 0, transform: 'translate3d(0, 0, 0) scale(2.9)' },
        ],
        { duration: 720, easing: EASE_ORBITAL },
      );
      runAnim(
        slash2El,
        [
          { opacity: 0, transform: 'translate3d(110%, 0, 0)' },
          { opacity: 0.74, transform: 'translate3d(0%, 0, 0)', offset: 0.3 },
          { opacity: 0, transform: 'translate3d(-110%, 0, 0)' },
        ],
        { duration: 580, easing: EASE_CINEMATIC },
      );
    } else if (letterIdx === 3) {
      // I: portal swell + beam acceleration into the drop
      runAnim(
        portalEl,
        [
          { opacity: 0, transform: 'translate3d(0, 0, 0) scale(0.28)' },
          { opacity: 0.68, transform: 'translate3d(0, 0, 0) scale(1.22)', offset: 0.36 },
          { opacity: 0, transform: 'translate3d(0, 0, 0) scale(3.2)' },
        ],
        { duration: 660, easing: EASE_ORBITAL },
      );
      runAnim(
        beamsEl,
        [
          { opacity: 0.22, transform: 'translate3d(0, 0, 0) rotate(0deg) scale(0.95)' },
          { opacity: 0.42, transform: 'translate3d(0, 0, 0) rotate(12deg) scale(1.18)', offset: 0.4 },
          { opacity: 0.26, transform: 'translate3d(0, 0, 0) rotate(22deg) scale(1.26)' },
        ],
        { duration: 780, easing: EASE_CINEMATIC },
      );
    } else if (isFinalT) {
      // T: main climax lock-on — shockwave + cross-flares + soft bloom + beam surge
      runAnim(
        shockEl,
        [
          { opacity: 0.92, transform: 'translate3d(0, 0, 0) scale(0.32)' },
          { opacity: 0, transform: 'translate3d(0, 0, 0) scale(3.45)' },
        ],
        { duration: 880, easing: EASE_ORBITAL },
      );
      runAnim(
        slashEl,
        [
          { opacity: 0, transform: 'translate3d(-110%, 0, 0)' },
          { opacity: 0.85, transform: 'translate3d(0%, 0, 0)', offset: 0.28 },
          { opacity: 0, transform: 'translate3d(110%, 0, 0)' },
        ],
        { duration: 620, easing: EASE_CINEMATIC },
      );
      runAnim(
        slash2El,
        [
          { opacity: 0, transform: 'translate3d(110%, 0, 0)' },
          { opacity: 0.82, transform: 'translate3d(0%, 0, 0)', offset: 0.3 },
          { opacity: 0, transform: 'translate3d(-110%, 0, 0)' },
        ],
        { duration: 620, easing: EASE_CINEMATIC },
      );
      runAnim(
        flashEl,
        [
          { opacity: 0 },
          { opacity: 0.4, offset: 0.22 },
          { opacity: 0 },
        ],
        { duration: 740, easing: EASE_CINEMATIC },
      );
      runAnim(
        beamsEl,
        [
          { opacity: 0.28, transform: 'translate3d(0, 0, 0) rotate(0deg) scale(0.95)' },
          { opacity: 0.52, transform: 'translate3d(0, 0, 0) rotate(18deg) scale(1.24)', offset: 0.4 },
          { opacity: 0.3, transform: 'translate3d(0, 0, 0) rotate(32deg) scale(1.34)' },
        ],
        { duration: 960, easing: EASE_CINEMATIC },
      );
      runAnim(
        ringsEl,
        [
          { opacity: 0.72, transform: 'translate3d(0, 0, 0) scale(0.86)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
        ],
        { duration: 520, easing: EASE_ORBITAL },
      );
    }
  }

  function applyAct(actIdx) {
    const act = INTRO_ACTS[actIdx];
    if (!act || !overlay) return;

    overlay.dataset.mode = act.mode;
    targetWarp = act.warp;
    shakeAmp = act.shake;

    if (callsignEl && callsignEl.textContent) callsignEl.textContent = '';
    if (subEl && subEl.textContent) subEl.textContent = '';

    if (actIdx < 4) {
      clearOrbitLetters();
      if (wordmarkEl && wordmarkEl.textContent !== act.title) {
        wordmarkEl.textContent = act.title;
      }
      if (reduceQuery.matches) {
        const prev = activeAnims.get(wordmarkEl);
        if (prev) prev.cancel();
        if (wordmarkEl) {
          wordmarkEl.style.opacity = '1';
          wordmarkEl.style.transform = 'none';
        }
        return;
      }
      // Snappy pure-GPU scale+opacity word cut (zero letter-spacing relayout!)
      runAnim(
        wordmarkEl,
        [
          { opacity: 0, transform: 'translate3d(0, 14px, 0) scale(1.24)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)', offset: 0.28 },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1.04)' },
        ],
        { duration: 520, easing: EASE_ORBITAL },
      );
    }

    if (actIdx === 1) {
      // ARE: slash flare + compact portal punch
      runAnim(
        slashEl,
        [
          { opacity: 0, transform: 'translate3d(-110%, 0, 0)' },
          { opacity: 0.88, transform: 'translate3d(0%, 0, 0)', offset: 0.28 },
          { opacity: 0, transform: 'translate3d(110%, 0, 0)' },
        ],
        { duration: 540, easing: EASE_CINEMATIC },
      );
      runAnim(
        portalEl,
        [
          { opacity: 0, transform: 'translate3d(0, 0, 0) scale(0.28)' },
          { opacity: 0.72, transform: 'translate3d(0, 0, 0) scale(1.15)', offset: 0.34 },
          { opacity: 0, transform: 'translate3d(0, 0, 0) scale(3.4)' },
        ],
        { duration: 600, easing: EASE_ORBITAL },
      );
      runAnim(
        ringsEl,
        [
          { opacity: 0.65, transform: 'translate3d(0, 0, 0) scale(0.84)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
        ],
        { duration: 460, easing: EASE_ORBITAL },
      );
    } else if (actIdx === 2) {
      // ENTERING: amber shockwave + soft pulse bloom + beam surge
      runAnim(
        shockEl,
        [
          { opacity: 0.82, transform: 'translate3d(0, 0, 0) scale(0.32)' },
          { opacity: 0, transform: 'translate3d(0, 0, 0) scale(3.1)' },
        ],
        { duration: 700, easing: EASE_ORBITAL },
      );
      runAnim(
        flashEl,
        [
          { opacity: 0 },
          { opacity: 0.3, offset: 0.26 },
          { opacity: 0 },
        ],
        { duration: 600, easing: EASE_CINEMATIC },
      );
      runAnim(
        beamsEl,
        [
          { opacity: 0.2, transform: 'translate3d(0, 0, 0) rotate(0deg) scale(0.92)' },
          { opacity: 0.42, transform: 'translate3d(0, 0, 0) rotate(14deg) scale(1.18)', offset: 0.36 },
          { opacity: 0.22, transform: 'translate3d(0, 0, 0) rotate(28deg) scale(1.3)' },
        ],
        { duration: 760, easing: EASE_CINEMATIC },
      );
    } else if (actIdx === 3) {
      // MY: cross lens-flares + portal zoom cut
      runAnim(
        slashEl,
        [
          { opacity: 0, transform: 'translate3d(-110%, 0, 0)' },
          { opacity: 0.8, transform: 'translate3d(0%, 0, 0)', offset: 0.28 },
          { opacity: 0, transform: 'translate3d(110%, 0, 0)' },
        ],
        { duration: 540, easing: EASE_CINEMATIC },
      );
      runAnim(
        slash2El,
        [
          { opacity: 0, transform: 'translate3d(110%, 0, 0)' },
          { opacity: 0.76, transform: 'translate3d(0%, 0, 0)', offset: 0.3 },
          { opacity: 0, transform: 'translate3d(-110%, 0, 0)' },
        ],
        { duration: 540, easing: EASE_CINEMATIC },
      );
      runAnim(
        portalEl,
        [
          { opacity: 0, transform: 'translate3d(0, 0, 0) scale(0.28)' },
          { opacity: 0.7, transform: 'translate3d(0, 0, 0) scale(1.18)', offset: 0.34 },
          { opacity: 0, transform: 'translate3d(0, 0, 0) scale(3.4)' },
        ],
        { duration: 600, easing: EASE_ORBITAL },
      );
    } else if (actIdx === 4) {
      // ORBIT: pre-build centered 5-letter flex container (zero horizontal jump as letters light up)
      const prev = activeAnims.get(wordmarkEl);
      if (prev) prev.cancel();
      if (wordmarkEl) {
        wordmarkEl.style.opacity = '1';
        wordmarkEl.style.transform = reduceQuery.matches ? 'none' : 'translate3d(0, 0, 0) scale(1)';
      }
      buildOrbitLetters();
    } else if (actIdx === 5) {
      // Ensure every letter is lit before the unified finale zoom
      if (!orbitLetterEls.length) buildOrbitLetters();
      for (let i = revealedOrbitLetters; i < ORBIT_LETTER_CUES.length; i++) {
        triggerOrbitLetter(i, false);
      }
      revealedOrbitLetters = ORBIT_LETTER_CUES.length;

      if (reduceQuery.matches) {
        if (wordmarkEl) {
          wordmarkEl.style.opacity = '1';
          wordmarkEl.style.transform = 'none';
        }
        return;
      }

      // ORBIT finale: buttery GPU zoom synced to the final chord swell into the hero at ~9.54s
      runAnim(
        wordmarkEl,
        [
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1.7)', offset: 0.48 },
          { opacity: 0.88, transform: 'translate3d(0, 0, 0) scale(2.85)', offset: 0.8 },
          { opacity: 0, transform: 'translate3d(0, 0, 0) scale(3.6)' },
        ],
        { duration: 1290, easing: EASE_ZOOM_IN },
      );
      runAnim(
        ringsEl,
        [
          { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
          { opacity: 0.86, transform: 'translate3d(0, 0, 0) scale(2.15)', offset: 0.72 },
          { opacity: 0, transform: 'translate3d(0, 0, 0) scale(2.85)' },
        ],
        { duration: 1270, easing: EASE_ZOOM_IN },
      );
      runAnim(
        portalEl,
        [
          { opacity: 0, transform: 'translate3d(0, 0, 0) scale(0.26)' },
          { opacity: 0.94, transform: 'translate3d(0, 0, 0) scale(1.3)', offset: 0.42 },
          { opacity: 0.74, transform: 'translate3d(0, 0, 0) scale(3.2)', offset: 0.76 },
          { opacity: 0, transform: 'translate3d(0, 0, 0) scale(4.2)' },
        ],
        { duration: 1350, easing: EASE_CINEMATIC },
      );
      runAnim(
        flashEl,
        [
          { opacity: 0 },
          { opacity: 0.86, offset: 0.54 },
          { opacity: 0 },
        ],
        { duration: 1330, easing: EASE_CINEMATIC },
      );
      runAnim(
        beamsEl,
        [
          { opacity: 0.28, transform: 'translate3d(0, 0, 0) rotate(0deg) scale(1)' },
          { opacity: 0.56, transform: 'translate3d(0, 0, 0) rotate(22deg) scale(1.32)', offset: 0.48 },
          { opacity: 0, transform: 'translate3d(0, 0, 0) rotate(40deg) scale(1.45)' },
        ],
        { duration: 1300, easing: EASE_CINEMATIC },
      );
    }
  }

  function resize() {
    if (!canvas || !ctx) return;
    // Cap DPR at 1.5 to keep high-speed canvas streaks locked at 60/120fps on Retina screens
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (paused || reduceQuery.matches) drawFrame(0.016, 0);
  }

  function isLightTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light';
  }

  function drawFrame(dt, elapsedSec) {
    if (!ctx || width === 0 || height === 0) return;

    const lerpRate = isIntroRunning ? 4.4 : 3.2;
    warp += (targetWarp - warp) * (1 - Math.exp(-lerpRate * dt));

    const pLerp = 1 - Math.exp(-4.5 * dt);
    smoothPX += (pointerX - smoothPX) * pLerp;
    smoothPY += (pointerY - smoothPY) * pLerp;

    // Silky dual-sine orbital turbulence instead of twitchy Math.random() jitter
    let jx = 0;
    let jy = 0;
    if (isIntroRunning && shakeAmp > 0.1 && !reduceQuery.matches) {
      jx = (Math.sin(elapsedSec * 29) + Math.sin(elapsedSec * 17) * 0.45) * shakeAmp;
      jy = (Math.cos(elapsedSec * 23) + Math.sin(elapsedSec * 13) * 0.45) * shakeAmp;
    }

    ctx.clearRect(0, 0, width, height);

    const cx = width * 0.5 + smoothPX * 22 + jx;
    const cy = height * 0.5 + smoothPY * 16 + jy;
    const scale = Math.max(width, height) * 0.56;
    const light = isLightTheme();
    const palette = light && !isIntroRunning ? LIGHT_COLORS : DARK_COLORS;
    const speed = (0.045 + warp * 0.045) * dt;
    const streak = Math.max(0, (warp - 1.3) * 0.0112);
    const mode = overlay?.dataset?.mode || '';
    const isAlert = isIntroRunning && mode === 'alert';
    const isClimax = isIntroRunning && (mode === 'climax' || mode === 'landing');
    const drawStreaks = streak > 0.001 && !reduceQuery.matches;

    ctx.lineCap = 'butt';

    for (let i = 0; i < STAR_COUNT; i++) {
      const s = stars[i];
      const prevZ = s.z;
      if (!paused && !reduceQuery.matches) {
        s.z -= speed;
      }

      if (s.z <= 0.025) {
        s.x = (Math.random() - 0.5) * 2.4;
        s.y = (Math.random() - 0.5) * 2.4;
        s.z = 1;
        continue;
      }

      const px = cx + (s.x / s.z) * scale;
      const py = cy + (s.y / s.z) * scale;
      if (px < -40 || px > width + 40 || py < -40 || py > height + 40) continue;

      const depth = 1 - s.z;
      const radius = Math.max(0.6, s.size * (0.55 + depth * 1.35));
      const hueIdx = isAlert && i % 3 === 0 ? 3 : isClimax && i % 4 === 0 ? 4 : s.hueIdx;
      const bIdx = Math.min(ALPHA_STEPS - 1, Math.floor((s.alphaIdx + depth * 2) * 0.72));
      const color = palette[hueIdx][bIdx];

      if (drawStreaks) {
        const tailZ = Math.min(1, prevZ + streak * (mode === 'landing' ? 2.4 : 2.1));
        const tx = cx + (s.x / tailZ) * scale;
        const ty = cy + (s.y / tailZ) * scale;
        ctx.strokeStyle = color;
        ctx.lineWidth = radius * (mode === 'landing' ? 1.55 : 1.2);
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(px, py);
        ctx.stroke();
      } else {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function updateIntroTimeline(now) {
    if (!isIntroRunning) return;

    // Strictly monotonic 120Hz visual clock — toggling/seeking sound NEVER restarts the intro
    const elapsed = Math.max(0, (now - introStartPerf) / 1000);
    if (cosmicAudio.isRunning()) {
      cosmicAudio.setTailFade(elapsed, INTRO_DURATION_SEC);
    }

    // Begin melting the overlay directly into the landing page right after the flash peak
    if (!heroRevealed && elapsed >= HERO_REVEAL_SEC) {
      revealHeroNow();
    }

    if (elapsed >= INTRO_DURATION_SEC) {
      finishIntro({ skipped: false });
      return;
    }

    const pct = Math.min(1, Math.max(0, elapsed / INTRO_DURATION_SEC));
    if (barFillEl) barFillEl.style.transform = `scaleX(${pct.toFixed(4)})`;

    // Throttle HUD text updates to 10Hz so DOM text nodes never thrash every frame
    const decSec = Math.floor(elapsed * 10);
    if (decSec !== lastRenderedSec && timeEl) {
      lastRenderedSec = decSec;
      timeEl.textContent = `T+${(decSec / 10).toFixed(1).padStart(4, '0')}S / ${INTRO_DURATION_SEC.toFixed(1)}S`;
    }
    const decWarp = reduceQuery.matches ? -2 : Math.floor(warp);
    if (decWarp !== lastRenderedWarp && warpEl) {
      lastRenderedWarp = decWarp;
      warpEl.textContent = reduceQuery.matches ? 'CALM' : `WARP ${(decWarp / 10).toFixed(1)}`;
    }

    const actIdx = INTRO_ACTS.findIndex((a) => elapsed >= a.start && elapsed < a.end);
    if (actIdx !== -1 && actIdx !== currentActIdx) {
      currentActIdx = actIdx;
      applyAct(actIdx);
    }

    if (currentActIdx === 4 && orbitLetterEls.length) {
      while (
        revealedOrbitLetters < ORBIT_LETTER_CUES.length &&
        elapsed >= ORBIT_LETTER_CUES[revealedOrbitLetters].at
      ) {
        const isBehind =
          revealedOrbitLetters + 1 < ORBIT_LETTER_CUES.length &&
          elapsed >= ORBIT_LETTER_CUES[revealedOrbitLetters + 1].at;
        triggerOrbitLetter(revealedOrbitLetters, !isBehind);
        revealedOrbitLetters += 1;
      }
    }
  }

  function tick(now) {
    rafId = null;
    if (document.hidden || paused || reduceQuery.matches) return;
    const rawDt = lastTime ? (now - lastTime) / 1000 : 0.016;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    lastTime = now;

    const elapsedSec = isIntroRunning ? Math.max(0, (now - introStartPerf) / 1000) : now / 1000;
    if (isIntroRunning) updateIntroTimeline(now);
    drawFrame(dt, elapsedSec);
    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (rafId || document.hidden || paused || reduceQuery.matches) return;
    lastTime = 0;
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function startCalmTimer() {
    if (calmTimer || !isIntroRunning || paused) return;
    calmTimer = setInterval(() => {
      if (document.hidden || paused || !isIntroRunning) return;
      updateIntroTimeline(performance.now());
    }, 80);
  }

  function stopCalmTimer() {
    if (calmTimer) {
      clearInterval(calmTimer);
      calmTimer = null;
    }
  }

  function revealHeroNow() {
    if (heroRevealed) return;
    heroRevealed = true;
    targetWarp = 1;
    shakeAmp = 0;
    overlay?.classList.remove('is-active');
    if (overlay) overlay.dataset.mode = '';
    document.documentElement.classList.remove('intro-playing', 'hero-instant');
    document.documentElement.classList.add('hero-ready');
  }

  function finishIntro({ skipped = false } = {}) {
    introWaitingForVisible = false;
    stopCalmTimer();
    if (!isIntroRunning) {
      overlay?.classList.remove('is-active');
      if (overlay) overlay.dataset.mode = '';
      document.documentElement.classList.remove('intro-playing');
      return;
    }
    isIntroRunning = false;
    currentActIdx = -1;
    targetWarp = 1;
    shakeAmp = 0;

    if (exitCleanupTimer) {
      clearTimeout(exitCleanupTimer);
      exitCleanupTimer = null;
    }

    overlay?.classList.remove('is-active');
    if (overlay) overlay.dataset.mode = '';
    document.documentElement.classList.remove('intro-playing');

    if (skipped) {
      heroRevealed = true;
      resetAllAnims();
      cosmicAudio.stop({ fadeMs: 180 });
      document.documentElement.classList.remove('hero-ready');
      document.documentElement.classList.add('hero-instant');
    } else if (heroRevealed) {
      // Overlay already faded in sync with the hero reveal — clear animations cleanly now
      resetAllAnims();
    } else {
      heroRevealed = true;
      exitCleanupTimer = setTimeout(() => {
        exitCleanupTimer = null;
        if (!isIntroRunning) resetAllAnims();
      }, 600);
      document.documentElement.classList.remove('hero-instant');
      document.documentElement.classList.add('hero-ready');
    }
  }

  function restartTimeline() {
    if (exitCleanupTimer) {
      clearTimeout(exitCleanupTimer);
      exitCleanupTimer = null;
    }
    resetAllAnims();
    clearOrbitLetters();
    if (wordmarkEl) {
      wordmarkEl.style.opacity = '';
      wordmarkEl.style.transform = '';
    }
    heroRevealed = false;
    introStartPerf = performance.now();
    currentActIdx = -1;
    audioSyncedOnce = false;
    lastRenderedSec = -1;
    lastRenderedWarp = -1;
    warp = reduceQuery.matches ? 1 : 24;
    if (warpEl) warpEl.textContent = reduceQuery.matches ? 'CALM' : 'WARP 1.0';
    if (barFillEl) barFillEl.style.transform = 'scaleX(0)';
    applyAct(0);
    currentActIdx = 0;
    if (reduceQuery.matches) {
      drawFrame(0.016, 0);
      startCalmTimer();
    } else {
      startLoop();
    }
  }

  function beginIntroNow({ force = false, fromGesture = false } = {}) {
    introWaitingForVisible = false;
    isIntroRunning = true;
    restartTimeline();

    if (fromGesture) cosmicAudio.setEnabled(true);
    // Track ALWAYS starts running by default (muted only if user muted or browser blocks cold unmuted audio)
    cosmicAudio.play({ force: fromGesture, restart: force }).then((nextState) => {
      syncSoundBtn(nextState);
    });
  }

  function playIntro({ force = false, fromGesture = false } = {}) {
    if (paused) {
      introWaitingForVisible = false;
      stopCalmTimer();
      document.documentElement.classList.remove('intro-playing');
      document.documentElement.classList.add('hero-ready');
      overlay?.classList.remove('is-active');
      drawFrame(0.016, 0);
      return;
    }

    if (force) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }

    document.documentElement.classList.remove('hero-ready', 'hero-instant');
    document.documentElement.classList.add('intro-playing');
    overlay?.classList.add('is-active');

    // Defer clock & audio if opened in a background or prerendered tab so the intro never expires unseen
    if ((document.hidden || document.prerendering) && !force) {
      introWaitingForVisible = true;
      pendingFromGesture = fromGesture;
      if (wordmarkEl) wordmarkEl.textContent = INTRO_ACTS[0].title;
      if (timeEl) timeEl.textContent = `T+00.0S / ${INTRO_DURATION_SEC.toFixed(1)}S`;
      if (warpEl) warpEl.textContent = reduceQuery.matches ? 'CALM' : 'WARP 1.0';
      return;
    }

    beginIntroNow({ force, fromGesture });
  }

  function setPaused(nextPaused) {
    paused = nextPaused;
    if (paused) {
      cosmicAudio.stop({ fadeMs: 140 });
      if (isIntroRunning) finishIntro({ skipped: true });
      stopLoop();
      drawFrame(0.016, 0);
    } else {
      startLoop();
    }
  }

  // Pure mute/unmute toggle — track keeps running continuously so it NEVER restarts from 0
  function toggleIntroSound() {
    if (!isIntroRunning) return;
    if (!cosmicAudio.isMuted() && cosmicAudio.isRunning()) {
      cosmicAudio.setMuted(true);
      syncSoundBtn('off');
    } else {
      const elapsed = Math.max(0, (performance.now() - introStartPerf) / 1000);
      audioSyncedOnce = true;
      cosmicAudio.setMuted(false, Math.min(elapsed, INTRO_DURATION_SEC - 0.15));
      syncSoundBtn(cosmicAudio.isRunning() && !cosmicAudio.isMuted() ? 'playing' : 'blocked');
    }
  }

  // Event bindings
  window.addEventListener('resize', resize, { passive: true });
  function handleBecomeVisible() {
    if (document.hidden || document.prerendering) {
      stopLoop();
      return;
    }
    if (introWaitingForVisible) {
      beginIntroNow({ force: false, fromGesture: pendingFromGesture });
      return;
    }
    if (isIntroRunning && reduceQuery.matches) startCalmTimer();
    else startLoop();
  }
  document.addEventListener('visibilitychange', handleBecomeVisible);
  document.addEventListener('prerenderingchange', handleBecomeVisible);

  if (window.matchMedia('(hover: hover)').matches) {
    window.addEventListener(
      'pointermove',
      (e) => {
        pointerX = (e.clientX / Math.max(1, width) - 0.5) * 2;
        pointerY = (e.clientY / Math.max(1, height) - 0.5) * 2;
      },
      { passive: true },
    );
  }

  skipBtn?.addEventListener('click', () => finishIntro({ skipped: true }));
  soundBtn?.addEventListener('click', () => toggleIntroSound());

  // Touch or click anywhere on the intro overlay toggles sound on/off seamlessly
  overlay?.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    if (isIntroRunning) toggleIntroSound();
  }, { passive: true });

  document.addEventListener('keydown', (e) => {
    if (
      isIntroRunning &&
      (e.key === 'Escape' ||
        ((e.key === 'Enter' || e.key === ' ') && e.target !== soundBtn && e.target !== skipBtn))
    ) {
      e.preventDefault();
      finishIntro({ skipped: true });
    } else if (isIntroRunning && cosmicAudio.isEnabled() && (cosmicAudio.isMuted() || !cosmicAudio.isRunning())) {
      const elapsed = Math.max(0, (performance.now() - introStartPerf) / 1000);
      cosmicAudio.setMuted(false, Math.min(elapsed, INTRO_DURATION_SEC - 0.15));
    }
  });

  syncSoundBtn(cosmicAudio.isEnabled() ? 'idle' : 'off');

  reduceQuery.addEventListener('change', () => {
    if (reduceQuery.matches) {
      stopLoop();
      resetAllAnims();
      drawFrame(0.016, 0);
      if (isIntroRunning) {
        if (wordmarkEl) {
          wordmarkEl.style.opacity = '1';
          wordmarkEl.style.transform = 'none';
        }
        for (let i = 0; i < revealedOrbitLetters; i++) {
          const el = orbitLetterEls[i];
          if (el) {
            el.style.opacity = '1';
            el.style.transform = 'none';
          }
        }
        startCalmTimer();
      }
    } else {
      stopCalmTimer();
      startLoop();
    }
  });

  resize();
  drawFrame(0.016, 0);
  startLoop();

  return {
    playIntro,
    finishIntro,
    setPaused,
    redraw: () => drawFrame(0.016, 0),
  };
}
