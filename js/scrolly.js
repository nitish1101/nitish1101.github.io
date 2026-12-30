/* ==========================================================================
   Apple-Style Scroll-Scrubbed Storytelling Engine (js/scrolly.js)
   - Never hijacks native wheel/trackpad scrolling!
   - Smoothly damps scrollY progress via exponential inertia (zero wheel notch jitter)
   - Auto-sleeps rAF when settled (0% idle CPU)
   - Fully static & legible under prefers-reduced-motion or narrow mobile viewports
   ========================================================================== */

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (edge0, edge1, x) => {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

export function createScrollyEngine() {
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopQuery = window.matchMedia('(min-width: 821px)');

  const heroSection = document.querySelector('.hero');
  const heroText = document.querySelector('.hero-stagger');
  const heroStage = document.querySelector('.hero-stage');

  const storyTrack = document.getElementById('story');
  const storyBeats = Array.from(document.querySelectorAll('.story-beat'));
  const storyDots = Array.from(document.querySelectorAll('.story-dot'));
  const storyProgressFill = document.querySelector('.story-progress-fill');
  const stackRoot = document.querySelector('.stack-3d');
  const stackLayers = Array.from(document.querySelectorAll('.stack-layer'));
  const storyReadout = document.getElementById('story-stage-readout');

  const parallaxTargets = Array.from(document.querySelectorAll('[data-apple-zoom]'));

  const LAYER_LABELS = [
    '01 / 05 · INGESTION & CANONICAL CORE',
    '02 / 05 · CLOUD-NATIVE LAKEHOUSE SCALE',
    '03 / 05 · AUTONOMOUS AI TRIAGE',
  ];

  // Smoothed state (target vs current)
  let heroT = 0;
  let heroC = 0;
  let storyT = 0;
  let storyC = 0;
  let rafId = null;
  let lastTime = 0;

  function isActive() {
    return !reduceQuery.matches && desktopQuery.matches;
  }

  function resetToStatic() {
    if (heroText) {
      heroText.style.transform = '';
      heroText.style.opacity = '';
    }
    if (heroStage) {
      heroStage.style.transform = '';
      heroStage.style.opacity = '';
    }
    storyBeats.forEach((b) => {
      b.style.opacity = '';
      b.style.transform = '';
      b.classList.remove('is-beat-active');
    });
    stackLayers.forEach((l) => {
      l.style.transform = '';
      l.style.opacity = '';
      l.classList.remove('is-layer-lit');
    });
    if (stackRoot) stackRoot.style.transform = '';
    parallaxTargets.forEach((el) => {
      el.style.transform = '';
      el.style.opacity = '';
    });
    document.documentElement.classList.remove('scrolly-active');
  }

  function measureTargets() {
    const vh = window.innerHeight || 1;

    // 1. Hero continuous exit (0 at top -> 1 after scrolling ~0.85vh)
    if (heroSection) {
      const rect = heroSection.getBoundingClientRect();
      heroT = clamp01(-rect.top / Math.max(1, rect.height * 0.85));
    }

    // 2. Pinned Story stage progress (0 when top hits 0 -> 1 when bottom hits vh)
    if (storyTrack) {
      const rect = storyTrack.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - vh);
      storyT = clamp01(-rect.top / scrollable);
    }

    // 3. Apple subtle zoom/glide cards (computed directly for crisp scroll sync)
    if (isActive()) {
      for (const el of parallaxTargets) {
        const rect = el.getBoundingClientRect();
        const progress = clamp01((vh - rect.top) / (vh * 0.65));
        const eased = smoothstep(0, 1, progress);
        const y = (1 - eased) * 28;
        const sc = 0.965 + eased * 0.035;
        el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
        el.style.opacity = (0.35 + eased * 0.65).toFixed(3);
      }
    }
  }

  function applyTransforms() {
    // Hero Depth Exit
    if (heroText) {
      const y = heroC * -46;
      const sc = 1 - heroC * 0.055;
      const op = clamp01(1 - heroC * 1.15);
      heroText.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
      heroText.style.opacity = op.toFixed(3);
    }
    if (heroStage) {
      const y = heroC * -30;
      const sc = 1 - heroC * 0.04;
      const op = clamp01(1 - heroC * 1.05);
      heroStage.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
      heroStage.style.opacity = op.toFixed(3);
    }

    // Story Keynote Beats (3 smooth overlapping cross-fades across 0..1)
    if (storyBeats.length === 3) {
      const p = storyC;
      // Beat intervals with graceful Apple crossfade
      const w0 = (1 - smoothstep(0.26, 0.36, p));
      const w1 = smoothstep(0.27, 0.37, p) * (1 - smoothstep(0.60, 0.70, p));
      const w2 = smoothstep(0.61, 0.72, p);
      const weights = [w0, w1, w2];

      const activeIdx = p < 0.33 ? 0 : p < 0.66 ? 1 : 2;

      storyBeats.forEach((beat, i) => {
        const w = weights[i];
        const dir = i < activeIdx ? -1 : i > activeIdx ? 1 : 0;
        const y = (1 - w) * 26 * (dir || (i === 0 ? -1 : 1));
        beat.style.opacity = w.toFixed(3);
        beat.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
        beat.classList.toggle('is-beat-active', i === activeIdx);
      });

      storyDots.forEach((dot, i) => {
        dot.classList.toggle('is-active', i === activeIdx);
      });

      if (storyReadout) {
        storyReadout.textContent = LAYER_LABELS[activeIdx];
      }

      if (storyProgressFill) {
        storyProgressFill.style.transform = `scaleX(${p.toFixed(4)})`;
      }

      // Exploded 3D Spatial Glass Stack (Apple Vision Pro isometric angle — razor sharp & ZERO overlap!)
      if (stackRoot) {
        const rotX = 14 - p * 8;
        const rotY = -20 + p * 14;
        const sc = 0.92 + p * 0.06;
        stackRoot.style.transform =
          `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      }

      // Layer highlight mapping per chapter beat:
      // Beat 0: layers 0, 1, 2 (Ingest, Kafka, Canonical Core)
      // Beat 1: layer 3 (Aurora & Databricks)
      // Beat 2: layer 4 (AI Triage & Telemetry)
      const stepY = 74 + smoothstep(0.0, 0.9, p) * 20; // crisp clean gap between opaque plates
      const center = (stackLayers.length - 1) / 2;

      stackLayers.forEach((layer, idx) => {
        const offset = idx - center;
        const y = -offset * stepY;
        let lit = false;
        if (activeIdx === 0 && idx <= 2) lit = true;
        else if (activeIdx === 1 && (idx === 3 || idx === 2)) lit = true;
        else if (activeIdx === 2 && idx === 4) lit = true;

        const z = lit ? 42 : -18 + offset * 4;
        const x = lit ? -14 : 6;
        layer.style.transform = `translate3d(${x}px, ${y.toFixed(2)}px, ${z.toFixed(2)}px)`;
        layer.style.opacity = lit ? '1' : '0.46';
        layer.classList.toggle('is-layer-lit', lit);
      });
    }
  }

  function step(now) {
    rafId = null;
    if (!isActive()) {
      resetToStatic();
      return;
    }

    const rawDt = lastTime ? (now - lastTime) / 1000 : 0.016;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    lastTime = now;

    // Exponential inertia: silky Apple feel even on stepped mouse wheels
    const k = 1 - Math.exp(-10.5 * dt);
    heroC += (heroT - heroC) * k;
    storyC += (storyT - storyC) * k;

    applyTransforms();

    // Sleep rAF cleanly once settled so idle CPU stays at 0%
    if (Math.abs(heroT - heroC) > 0.0008 || Math.abs(storyT - storyC) > 0.0008) {
      rafId = requestAnimationFrame(step);
    } else {
      heroC = heroT;
      storyC = storyT;
      applyTransforms();
      lastTime = 0;
    }
  }

  function schedule() {
    if (!isActive()) {
      resetToStatic();
      return;
    }
    document.documentElement.classList.add('scrolly-active');
    measureTargets();
    if (!rafId) rafId = requestAnimationFrame(step);
  }

  function snapInitial() {
    if (!isActive()) {
      resetToStatic();
      return;
    }
    document.documentElement.classList.add('scrolly-active');
    measureTargets();
    heroC = heroT;
    storyC = storyT;
    applyTransforms();
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  reduceQuery.addEventListener('change', snapInitial);
  desktopQuery.addEventListener('change', snapInitial);

  snapInitial();

  return {
    refresh: schedule,
  };
}
