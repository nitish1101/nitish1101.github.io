/* ==========================================================================
   Deep-Space Warp Starfield Canvas & 11.4s Climax Warship Intro Controller
   - Pre-allocated star pool (zero GC hitches, compositor-smooth transforms)
   - 8-act rapid cinematic sequence synced to assets/audio/intro.mp3 (11.35s)
   - Rapid zoom-in portal fill-page transitions, radial hyperspace light beams,
     cross lens-flares, and smooth non-strobing radial blooms
   - Instant skip (Esc / button) & pauses cleanly on hidden tab / Pause motion
   ========================================================================== */

import { createCosmicAudio } from './cosmic-audio.js';

const STAR_COUNT = 320;
const INTRO_DURATION_SEC = 11.35;

// 8-act rapid climax warship choreography locked to the 11.35s audio cut
const INTRO_ACTS = [
  { start: 0.0,   end: 1.5,   mode: 'ignition',     callsign: 'ORBITAL COMMAND · STANDBY', title: 'ENGAGE',            sub: 'WARP DRIVE INITIALIZING',      warp: 30,  shake: 1.0 },
  { start: 1.5,   end: 3.0,   mode: 'jump',         callsign: 'JUMP DRIVE · LOCKED',       title: 'HYPERSPACE',        sub: 'VELOCITY ESCALATING',          warp: 50,  shake: 1.9 },
  { start: 3.0,   end: 4.45,  mode: 'alert',        callsign: 'SECTOR BREACH · FULL BURN', title: '100+ GLOBAL CCPS',  sub: 'ONE CANONICAL CORE',           warp: 64,  shake: 2.8 },
  { start: 4.45,  end: 5.75,  mode: 'alert',        callsign: 'THROUGHPUT OVERDRIVE',      title: '20M+ TRADES / DAY', sub: 'KAFKA · AWS · DATABRICKS',     warp: 72,  shake: 3.1 },
  { start: 5.75,  end: 7.05,  mode: 'climax',       callsign: 'AUTONOMOUS FLEET',          title: 'LANGGRAPH AGENTS',  sub: '5 SPECIALISTS · 95% FASTER',   warp: 80,  shake: 3.5 },
  { start: 7.05,  end: 8.65,  mode: 'climax',       callsign: 'CLIMAX · MAXIMUM THRUST',   title: 'ORBITAL SCALE',     sub: 'ZERO-DOWNTIME SYSTEMS',        warp: 92,  shake: 4.4 },
  { start: 8.65,  end: 10.15, mode: 'breakthrough', callsign: 'SYSTEMS ONLINE · ARRIVAL',  title: 'NITISH GUPTA',      sub: 'SDE-2 · DISTRIBUTED SYSTEMS & AI', warp: 38, shake: 2.6 },
  { start: 10.15, end: 11.35, mode: 'landing',      callsign: 'BREACH COMPLETE',           title: 'ENTERING ORBIT',    sub: 'HYPERSPACE EXIT',              warp: 110, shake: 1.4 },
];

export function createSpaceEngine({ canvas, overlay, skipBtn, soundBtn }) {
  const ctx = canvas?.getContext('2d', { alpha: true });
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cosmicAudio = createCosmicAudio();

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
  let introStartPerf = 0;
  let currentActIdx = -1;

  // Pre-allocated star pool
  const stars = Array.from({ length: STAR_COUNT }, () => makeStar(true));

  function makeStar(randomZ = false) {
    return {
      x: (Math.random() - 0.5) * 2.4,
      y: (Math.random() - 0.5) * 2.4,
      z: randomZ ? Math.random() * 0.96 + 0.04 : 1,
      size: Math.random() * 1.55 + 0.45,
      hue: Math.random() < 0.2 ? 196 : Math.random() < 0.14 ? 238 : Math.random() < 0.08 ? 38 : 212,
      alpha: Math.random() * 0.55 + 0.35,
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
      soundBtn.textContent = 'Enable sound';
      soundBtn.setAttribute('aria-pressed', 'false');
      soundBtn.setAttribute('aria-label', 'Play intro soundtrack from start');
    } else {
      soundBtn.textContent = 'Sound: Off';
      soundBtn.setAttribute('aria-pressed', 'false');
      soundBtn.setAttribute('aria-label', 'Enable intro soundtrack');
    }
  }

  function pulseElement(el, className) {
    if (!el) return;
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
  }

  function resetFxClasses() {
    portalEl?.classList.remove('is-zoom-cut', 'is-zoom-final');
    ringsEl?.classList.remove('is-punch-zoom', 'is-exit-dive');
    flashEl?.classList.remove('is-blooming', 'is-pulse');
    beamsEl?.classList.remove('is-surging');
    slashEl?.classList.remove('is-sweeping');
    slash2El?.classList.remove('is-sweeping-cross');
    shockEl?.classList.remove('is-bursting');
  }

  function applyAct(actIdx) {
    const act = INTRO_ACTS[actIdx];
    if (!act || !overlay) return;

    overlay.dataset.mode = act.mode;
    targetWarp = act.warp;
    shakeAmp = act.shake;

    if (callsignEl) callsignEl.textContent = act.callsign;
    if (wordmarkEl) wordmarkEl.textContent = act.title;
    if (subEl) subEl.textContent = act.sub;

    // Crisp beat-cut typography on every act change
    pulseElement(wordmarkEl, 'is-cut');
    pulseElement(callsignEl, 'is-cut-fast');
    pulseElement(subEl, 'is-cut-fast');

    if (actIdx === 1) {
      // Jump into hyperspace: rapid portal zoom + slash
      pulseElement(slashEl, 'is-sweeping');
      pulseElement(portalEl, 'is-zoom-cut');
      pulseElement(ringsEl, 'is-punch-zoom');
    } else if (actIdx === 2) {
      // Sector breach: amber shockwave + soft pulse light flare + surging beams
      pulseElement(shockEl, 'is-bursting');
      pulseElement(flashEl, 'is-pulse');
      pulseElement(beamsEl, 'is-surging');
    } else if (actIdx === 3) {
      // Throughput overdrive: dual cross-flare + zoom cut
      pulseElement(slashEl, 'is-sweeping');
      pulseElement(slash2El, 'is-sweeping-cross');
      pulseElement(portalEl, 'is-zoom-cut');
      pulseElement(ringsEl, 'is-punch-zoom');
    } else if (actIdx === 4) {
      // Autonomous fleet: emerald surge + shockwave + soft pulse flare
      pulseElement(shockEl, 'is-bursting');
      pulseElement(flashEl, 'is-pulse');
      pulseElement(beamsEl, 'is-surging');
    } else if (actIdx === 5) {
      // Climax maximum thrust: dual cross-flare + shockwave + rapid zoom
      pulseElement(slashEl, 'is-sweeping');
      pulseElement(slash2El, 'is-sweeping-cross');
      pulseElement(shockEl, 'is-bursting');
      pulseElement(portalEl, 'is-zoom-cut');
      pulseElement(ringsEl, 'is-punch-zoom');
    } else if (actIdx === 6) {
      // Breakthrough arrival: NITISH GUPTA + shockwave + beams + cross flare
      pulseElement(shockEl, 'is-bursting');
      pulseElement(beamsEl, 'is-surging');
      pulseElement(slash2El, 'is-sweeping-cross');
      pulseElement(ringsEl, 'is-punch-zoom');
    } else if (actIdx === 7) {
      // Final page-filling zoom-in transition bursting straight into the hero
      portalEl?.classList.remove('is-zoom-cut');
      ringsEl?.classList.remove('is-punch-zoom');
      flashEl?.classList.remove('is-pulse');
      pulseElement(portalEl, 'is-zoom-final');
      pulseElement(ringsEl, 'is-exit-dive');
      pulseElement(flashEl, 'is-blooming');
      pulseElement(beamsEl, 'is-surging');
    }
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

    // Aggressive acceleration in intro, silky damping on arrival
    const lerpRate = isIntroRunning ? 4.8 : 3.2;
    warp += (targetWarp - warp) * (1 - Math.exp(-lerpRate * dt));

    const pLerp = 1 - Math.exp(-4.5 * dt);
    smoothPX += (pointerX - smoothPX) * pLerp;
    smoothPY += (pointerY - smoothPY) * pLerp;

    // Subtle compositor camera shake during warship climax hits
    let jx = 0;
    let jy = 0;
    if (isIntroRunning && shakeAmp > 0.1 && !reduceQuery.matches) {
      jx = (Math.random() - 0.5) * shakeAmp * 2.2;
      jy = (Math.random() - 0.5) * shakeAmp * 2.2;
    }

    ctx.clearRect(0, 0, width, height);

    const cx = width * 0.5 + smoothPX * 26 + jx;
    const cy = height * 0.5 + smoothPY * 18 + jy;
    const scale = Math.max(width, height) * 0.58;
    const light = isLightTheme();
    const speed = (0.048 + warp * 0.048) * dt;
    const streak = Math.max(0, (warp - 1.3) * 0.0118);
    const mode = overlay?.dataset?.mode || '';
    const isAlert = isIntroRunning && mode === 'alert';
    const isClimax = isIntroRunning && mode === 'climax';
    const isLanding = isIntroRunning && mode === 'landing';

    ctx.lineCap = 'round';

    for (let i = 0; i < STAR_COUNT; i++) {
      const s = stars[i];
      const prevZ = s.z;
      if (!paused && !reduceQuery.matches) {
        s.z -= speed;
      }

      if (s.z <= 0.022) {
        s.x = (Math.random() - 0.5) * 2.4;
        s.y = (Math.random() - 0.5) * 2.4;
        s.z = 1;
        continue;
      }

      const px = cx + (s.x / s.z) * scale;
      const py = cy + (s.y / s.z) * scale;
      if (px < -60 || px > width + 60 || py < -60 || py > height + 60) continue;

      const depth = 1 - s.z;
      const radius = Math.max(0.55, s.size * (0.55 + depth * 1.45));
      const warpBoost = warp > 2 ? (isLanding ? 1.75 : 1.45) : 1;
      const a = Math.min(1, s.alpha * (0.42 + depth * 0.9) * warpBoost * (light && !isIntroRunning ? 0.36 : 1));
      const hue = isAlert && i % 3 === 0 ? 34 : (isClimax || isLanding) && i % 4 === 0 ? 162 : s.hue;
      const color = light && !isIntroRunning
        ? `hsla(${hue}, 58%, 36%, ${a.toFixed(3)})`
        : `hsla(${hue}, 95%, ${Math.round((isLanding ? 88 : 82) + depth * 18)}%, ${a.toFixed(3)})`;

      if (streak > 0.001 && !reduceQuery.matches) {
        const tailZ = Math.min(1, prevZ + streak * (isLanding ? 2.65 : 2.25));
        const tx = cx + (s.x / tailZ) * scale;
        const ty = cy + (s.y / tailZ) * scale;
        ctx.strokeStyle = color;
        ctx.lineWidth = radius * (isLanding ? 1.75 : warp > 45 ? 1.45 : 1.15);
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

    // Lock visuals directly to MP3 playback time when running so hits never drift
    const audioSec = cosmicAudio.getTimeSec();
    const elapsed = audioSec !== null && audioSec >= 0
      ? audioSec
      : (now - introStartPerf) / 1000;

    if (elapsed >= INTRO_DURATION_SEC) {
      finishIntro({ skipped: false });
      return;
    }

    // Smooth studio tail fade-out over the last ~0.65s of the trimmed MP3
    cosmicAudio.setTailFade(elapsed, INTRO_DURATION_SEC);

    const pct = Math.min(1, elapsed / INTRO_DURATION_SEC);
    if (barFillEl) barFillEl.style.transform = `scaleX(${pct.toFixed(4)})`;
    if (timeEl) timeEl.textContent = `T+${elapsed.toFixed(1).padStart(4, '0')}S / ${INTRO_DURATION_SEC.toFixed(1)}S`;
    if (warpEl) warpEl.textContent = `WARP ${(warp / 10).toFixed(1)}`;

    const actIdx = INTRO_ACTS.findIndex((a) => elapsed >= a.start && elapsed < a.end);
    if (actIdx !== -1 && actIdx !== currentActIdx) {
      currentActIdx = actIdx;
      applyAct(actIdx);
    }
  }

  function tick(now) {
    rafId = null;
    if (document.hidden || paused || reduceQuery.matches) return;
    const rawDt = lastTime ? (now - lastTime) / 1000 : 0.016;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    lastTime = now;

    if (isIntroRunning) updateIntroTimeline(now);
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
    currentActIdx = -1;
    targetWarp = 1;
    shakeAmp = 0;
    overlay?.classList.remove('is-active');
    if (overlay) overlay.dataset.mode = '';
    document.documentElement.classList.remove('intro-playing');

    if (skipped) {
      resetFxClasses();
      cosmicAudio.stop({ fadeMs: 180 });
      document.documentElement.classList.remove('hero-ready');
      document.documentElement.classList.add('hero-instant');
    } else {
      // Smoothly clean up FX after overlay fades so Replay intro starts spotless
      setTimeout(() => {
        if (!isIntroRunning) resetFxClasses();
      }, 720);
      document.documentElement.classList.remove('hero-instant');
      document.documentElement.classList.add('hero-ready');
    }
  }

  function restartTimeline() {
    introStartPerf = performance.now();
    currentActIdx = -1;
    warp = 24;
    resetFxClasses();
    applyAct(0);
    currentActIdx = 0;
    startLoop();
  }

  function playIntro({ force = false, fromGesture = false } = {}) {
    if (reduceQuery.matches || paused) {
      document.documentElement.classList.remove('intro-playing');
      document.documentElement.classList.add('hero-ready');
      overlay?.classList.remove('is-active');
      drawFrame(0.016);
      return;
    }

    if (force) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }

    isIntroRunning = true;
    document.documentElement.classList.remove('hero-ready', 'hero-instant');
    document.documentElement.classList.add('intro-playing');

    if (overlay) {
      overlay.classList.remove('is-active');
      void overlay.offsetWidth;
      overlay.classList.add('is-active');
    }

    restartTimeline();

    if (fromGesture) cosmicAudio.setEnabled(true);
    if (!cosmicAudio.isEnabled() && !fromGesture) {
      syncSoundBtn('off');
    } else {
      syncSoundBtn(cosmicAudio.isRunning() ? 'playing' : 'blocked');
      cosmicAudio.play({ force: fromGesture, restart: true }).then((nextState) => {
        syncSoundBtn(nextState);
        if (nextState === 'playing' && isIntroRunning) {
          // Resync timeline start to exact moment MP3 actually starts playing
          restartTimeline();
        }
      });
    }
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

  const unlockAndPlay = () => {
    cosmicAudio.setEnabled(true);
    cosmicAudio.play({ force: true, restart: true }).then((nextState) => {
      syncSoundBtn(nextState);
      if (nextState === 'playing' && isIntroRunning) {
        // Restart the 11.4s climax timeline from 0.0s in exact lockstep with the MP3
        restartTimeline();
      }
    });
  };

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
