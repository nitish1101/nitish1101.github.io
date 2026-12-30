/* ==========================================================================
   Deep-Space Warp Starfield Canvas & Cinematic Intro Controller
   - Pre-allocated star pool (zero GC hitches)
   - dt-clamped rAF loop (zero jump/glitch on tab switch or variable Hz)
   - Pauses automatically on hidden tab, Pause toggle, or reduced motion
   ========================================================================== */

import { createCosmicAudio } from './cosmic-audio.js';

const STAR_COUNT = 220;
const INTRO_DURATION_MS = 2200;

export function createSpaceEngine({ canvas, overlay, skipBtn, soundBtn }) {
  const ctx = canvas?.getContext('2d', { alpha: true });
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cosmicAudio = createCosmicAudio();

  function syncSoundBtn(state) {
    if (!soundBtn) return;
    soundBtn.dataset.state = state;
    if (state === 'playing') {
      soundBtn.textContent = 'Sound: On';
      soundBtn.setAttribute('aria-pressed', 'true');
      soundBtn.setAttribute('aria-label', 'Mute cosmic intro sound');
    } else if (state === 'blocked') {
      soundBtn.textContent = 'Enable sound';
      soundBtn.setAttribute('aria-pressed', 'false');
      soundBtn.setAttribute('aria-label', 'Play cosmic intro sound');
    } else if (state === 'off') {
      soundBtn.textContent = 'Sound: Off';
      soundBtn.setAttribute('aria-pressed', 'false');
      soundBtn.setAttribute('aria-label', 'Enable cosmic intro sound');
    } else {
      soundBtn.textContent = 'Sound: On';
      soundBtn.setAttribute('aria-pressed', 'true');
      soundBtn.setAttribute('aria-label', 'Mute cosmic intro sound');
    }
  }

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let lastTime = 0;

  // Warp multiplier: 1 = calm orbital drift, ~28 = cinematic hyperspace intro
  let warp = 1;
  let targetWarp = 1;
  let pointerX = 0;
  let pointerY = 0;
  let smoothPX = 0;
  let smoothPY = 0;

  let paused = false;
  let introTimer = null;
  let isIntroRunning = false;

  // Pre-allocated typed star pool
  const stars = Array.from({ length: STAR_COUNT }, () => makeStar(true));

  function makeStar(randomZ = false) {
    // Spread across normalized space centered at origin
    return {
      x: (Math.random() - 0.5) * 2.2,
      y: (Math.random() - 0.5) * 2.2,
      z: randomZ ? Math.random() * 0.96 + 0.04 : 1,
      size: Math.random() * 1.45 + 0.45,
      hue: Math.random() < 0.16 ? 198 : Math.random() < 0.12 ? 235 : 215,
      alpha: Math.random() * 0.55 + 0.35,
    };
  }

  function resize() {
    if (!canvas || !ctx) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (paused || reduceQuery.matches) drawFrame(0.016);
  }

  function isLightTheme() {
    return document.documentElement.getAttribute('data-theme') === 'light';
  }

  function drawFrame(dt) {
    if (!ctx || width === 0 || height === 0) return;

    // Ease warp & pointer smoothly with exponential damping (never overshoots)
    const warpLerp = 1 - Math.exp(-3.4 * dt);
    warp += (targetWarp - warp) * warpLerp;

    const pLerp = 1 - Math.exp(-4.5 * dt);
    smoothPX += (pointerX - smoothPX) * pLerp;
    smoothPY += (pointerY - smoothPY) * pLerp;

    ctx.clearRect(0, 0, width, height);

    const cx = width * 0.5 + smoothPX * 26;
    const cy = height * 0.5 + smoothPY * 18;
    const scale = Math.max(width, height) * 0.56;
    const light = isLightTheme();
    const speed = (0.048 + warp * 0.042) * dt;
    const streak = Math.max(0, (warp - 1.35) * 0.008);

    ctx.lineCap = 'round';

    for (let i = 0; i < STAR_COUNT; i++) {
      const s = stars[i];
      const prevZ = s.z;
      if (!paused && !reduceQuery.matches) {
        s.z -= speed;
      }

      if (s.z <= 0.025) {
        s.x = (Math.random() - 0.5) * 2.2;
        s.y = (Math.random() - 0.5) * 2.2;
        s.z = 1;
        continue;
      }

      const px = cx + (s.x / s.z) * scale;
      const py = cy + (s.y / s.z) * scale;

      if (px < -40 || px > width + 40 || py < -40 || py > height + 40) {
        continue;
      }

      const depth = 1 - s.z;
      const radius = Math.max(0.55, s.size * (0.55 + depth * 1.35));
      const warpBoost = warp > 2 ? 1.35 : 1;
      const a = Math.min(1, s.alpha * (0.42 + depth * 0.9) * warpBoost * (light ? 0.36 : 1));
      const color = light
        ? `hsla(${s.hue}, 58%, 36%, ${a.toFixed(3)})`
        : `hsla(${s.hue}, 92%, ${Math.round(86 + depth * 14)}%, ${a.toFixed(3)})`;

      if (streak > 0.001 && !reduceQuery.matches) {
        const tailZ = Math.min(1, prevZ + streak * 1.85);
        const tx = cx + (s.x / tailZ) * scale;
        const ty = cy + (s.y / tailZ) * scale;
        ctx.strokeStyle = color;
        ctx.lineWidth = radius * 1.1;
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

  function tick(now) {
    rafId = null;
    if (document.hidden || paused || reduceQuery.matches) return;
    const rawDt = lastTime ? (now - lastTime) / 1000 : 0.016;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    lastTime = now;

    drawFrame(dt);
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

  function finishIntro({ skipped = false } = {}) {
    if (!isIntroRunning) return;
    isIntroRunning = false;
    clearTimeout(introTimer);
    targetWarp = 1;
    overlay?.classList.remove('is-active');
    document.documentElement.classList.remove('intro-playing');
    if (skipped) {
      cosmicAudio.stop({ fadeMs: 180 });
      document.documentElement.classList.remove('hero-ready');
      document.documentElement.classList.add('hero-instant');
    } else {
      document.documentElement.classList.remove('hero-instant');
      document.documentElement.classList.add('hero-ready');
    }
  }

  function playIntro({ force = false, fromGesture = false } = {}) {
    if (reduceQuery.matches || paused) {
      document.documentElement.classList.remove('intro-playing');
      document.documentElement.classList.add('hero-ready');
      overlay?.classList.remove('is-active');
      drawFrame(0.016);
      return;
    }

    // Scroll cleanly to top when replaying the cinematic intro (truly instant)
    if (force) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }

    clearTimeout(introTimer);
    isIntroRunning = true;
    document.documentElement.classList.remove('hero-ready', 'hero-instant');
    document.documentElement.classList.add('intro-playing');

    // Restart overlay CSS keyframes cleanly without flicker
    if (overlay) {
      overlay.classList.remove('is-active');
      void overlay.offsetWidth;
      overlay.classList.add('is-active');
    }

    // Hyperspace impulse smoothly eases down to orbital cruise
    warp = 24;
    targetWarp = 16;
    startLoop();

    // Only show "Sound: On" once AudioContext is genuinely running — never lie during blocked autoplay.
    if (fromGesture) {
      cosmicAudio.setEnabled(true);
    }
    if (!cosmicAudio.isEnabled() && !fromGesture) {
      syncSoundBtn('off');
    } else {
      syncSoundBtn(cosmicAudio.isRunning() ? 'playing' : 'blocked');
      cosmicAudio.play({ force: fromGesture }).then(syncSoundBtn);
    }

    // Begin silky deceleration halfway through so arrival feels effortless
    setTimeout(() => {
      if (isIntroRunning) targetWarp = 1.6;
    }, 950);

    introTimer = setTimeout(finishIntro, INTRO_DURATION_MS);
  }

  function setPaused(nextPaused) {
    paused = nextPaused;
    if (paused) {
      cosmicAudio.stop({ fadeMs: 140 });
      if (isIntroRunning) finishIntro();
      stopLoop();
      drawFrame(0.016);
    } else {
      startLoop();
    }
  }

  // Event bindings
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else startLoop();
  });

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

  const unlockAndPlay = () => {
    cosmicAudio.setEnabled(true);
    cosmicAudio.play({ force: true }).then((nextState) => {
      syncSoundBtn(nextState);
      if (nextState === 'playing' && isIntroRunning) {
        clearTimeout(introTimer);
        introTimer = setTimeout(finishIntro, 1800);
      }
    });
  };

  skipBtn?.addEventListener('click', () => finishIntro({ skipped: true }));
  soundBtn?.addEventListener('click', () => {
    const cur = cosmicAudio.getState();
    if (!cosmicAudio.isRunning() || cur === 'blocked' || cur === 'off') {
      unlockAndPlay();
    } else {
      cosmicAudio.setEnabled(false);
      cosmicAudio.stop({ fadeMs: 160 });
      syncSoundBtn('off');
    }
  });
  // Clicking the empty backdrop of the intro overlay also unlocks & plays the chime
  overlay?.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    if (isIntroRunning && (!cosmicAudio.isRunning() || cosmicAudio.getState() === 'blocked')) {
      unlockAndPlay();
    }
  });
  syncSoundBtn(cosmicAudio.isEnabled() ? 'blocked' : 'off');
  document.addEventListener('keydown', (e) => {
    if (
      isIntroRunning &&
      (e.key === 'Escape' ||
        ((e.key === 'Enter' || e.key === ' ') && e.target !== soundBtn && e.target !== skipBtn))
    ) {
      e.preventDefault();
      finishIntro({ skipped: true });
    }
  });

  reduceQuery.addEventListener('change', () => {
    if (reduceQuery.matches) {
      if (isIntroRunning) finishIntro();
      stopLoop();
      drawFrame(0.016);
    } else {
      startLoop();
    }
  });

  // Boot
  resize();
  drawFrame(0.016);
  startLoop();

  return {
    playIntro,
    finishIntro,
    setPaused,
    redraw: () => drawFrame(0.016),
  };
}
