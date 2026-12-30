/* ==========================================================================
   Original Mischievous Chibi Space-Cat Cursor Buddy ("Mochi")
   - 100% original 3D-shaded inline SVG sprite (desktop fine-pointer only)
   - Native OS pointer stays visible & accurate (buddy floats slightly offset)
   - Playful moods: idle (smug), smirk (hovering controls), dash (fast move),
     laugh (on click, rosy blush + speech bubble), dizzy (rapid clicks)
   - Respects Pause motion, prefers-reduced-motion, hidden tab & toggle pref
   - Auto-stops rAF when settled (zero idle CPU cost)
   ========================================================================== */

const STORAGE_KEY = 'ng_mascot_buddy_v1';
const QUIPS_LAUGH = ['hehe!', 'gotcha!', 'sneaky!', 'nyeh~'];
const QUIP_DIZZY = 'whoa!';

function isStoredEnabled() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

function setStoredEnabled(enabled) {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    /* ignore storage block */
  }
}

const BUDDY_SVG = `
<svg class="buddy-svg" viewBox="0 0 80 86" width="54" height="58" aria-hidden="true">
  <defs>
    <radialGradient id="b-head" cx="35%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#3b4d70"/>
      <stop offset="52%" stop-color="#1c2740"/>
      <stop offset="100%" stop-color="#0d1424"/>
    </radialGradient>
    <radialGradient id="b-body" cx="38%" cy="30%" r="75%">
      <stop offset="0%" stop-color="#334569"/>
      <stop offset="60%" stop-color="#182238"/>
      <stop offset="100%" stop-color="#0c1220"/>
    </radialGradient>
    <linearGradient id="b-scarf" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="100%" stop-color="#0284c7"/>
    </linearGradient>
    <radialGradient id="b-blush" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fb7185" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#fb7185" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="b-ear" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7dd3fc"/>
      <stop offset="100%" stop-color="#4338ca"/>
    </linearGradient>
  </defs>

  <!-- Curly mischievous tail -->
  <path class="buddy-tail" d="M56 64 C70 60, 74 44, 64 41 C59 40, 58 46, 63 48"
    fill="none" stroke="#263554" stroke-width="6" stroke-linecap="round"/>
  <circle cx="63" cy="42" r="2.6" fill="#38bdf8"/>

  <!-- Tiny chibi body -->
  <ellipse cx="40" cy="65" rx="16" ry="13" fill="url(#b-body)"/>
  <ellipse cx="40" cy="65" rx="9" ry="7.5" fill="#cbd5e1" opacity="0.22"/>
  <ellipse cx="32" cy="76" rx="6" ry="3.5" fill="#0d1424"/>
  <ellipse cx="48" cy="76" rx="6" ry="3.5" fill="#0d1424"/>

  <!-- Floating ocean-blue scarf + gold bell -->
  <path d="M23 53 Q40 62 57 53 Q54 61 40 62 Q26 61 23 53 Z" fill="url(#b-scarf)"/>
  <path class="buddy-scarf-tail" d="M50 56 Q60 61 62 69 Q54 68 48 60 Z" fill="#0284c7"/>
  <circle cx="40" cy="59.5" r="4" fill="#fbbf24" stroke="#b45309" stroke-width="1"/>
  <circle cx="40" cy="60.5" r="1" fill="#78350f"/>

  <!-- Pointed galaxy ears -->
  <path d="M18 30 L12 8 L33 20 Z" fill="url(#b-head)"/>
  <path d="M19 25 L16 14 L27 21 Z" fill="url(#b-ear)" opacity="0.88"/>
  <path d="M62 30 L68 8 L47 20 Z" fill="url(#b-head)"/>
  <path d="M61 25 L64 14 L53 21 Z" fill="url(#b-ear)" opacity="0.88"/>

  <!-- Round 3D-shaded head -->
  <ellipse cx="40" cy="36" rx="25" ry="21.5" fill="url(#b-head)"/>
  <!-- Glossy 3D forehead highlight -->
  <ellipse cx="30" cy="23" rx="9" ry="4.2" transform="rotate(-18 30 23)" fill="#e0f2fe" opacity="0.28"/>
  <!-- Little cyan tuft -->
  <path d="M36 16 Q41 8 44 16" fill="none" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round"/>

  <!-- Soft blush cheeks (brighter in laugh / smirk moods) -->
  <ellipse class="buddy-blush" cx="24" cy="41.5" rx="6.5" ry="3.8" fill="url(#b-blush)"/>
  <ellipse class="buddy-blush" cx="56" cy="41.5" rx="6.5" ry="3.8" fill="url(#b-blush)"/>

  <!-- Mood: IDLE (cheeky half-lidded smirk) -->
  <g class="face face-idle">
    <path d="M25 32 L34 33.5" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>
    <path d="M55 32 L46 33.5" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>
    <ellipse cx="30" cy="36.8" rx="3.4" ry="3.2" fill="#e0f2fe"/>
    <circle cx="30.8" cy="36.6" r="1.6" fill="#0f172a"/>
    <circle cx="29.4" cy="35.6" r="0.9" fill="#ffffff"/>
    <ellipse cx="50" cy="36.8" rx="3.4" ry="3.2" fill="#e0f2fe"/>
    <circle cx="50.8" cy="36.6" r="1.6" fill="#0f172a"/>
    <circle cx="49.4" cy="35.6" r="0.9" fill="#ffffff"/>
    <path d="M35 43.5 Q40 46 45.5 41.8" fill="none" stroke="#f8fafc" stroke-width="2.1" stroke-linecap="round"/>
    <path d="M44 43 L45.3 45.2" stroke="#f8fafc" stroke-width="1.6" stroke-linecap="round"/>
  </g>

  <!-- Mood: SMIRK (raised mischievous brow + sparkly eyes on link/button hover) -->
  <g class="face face-smirk">
    <path d="M24 30 Q29.5 27 35 30.5" fill="none" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M46 33 L56 32.5" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"/>
    <ellipse cx="30" cy="36.5" rx="3.8" ry="3.8" fill="#fef08a"/>
    <circle cx="30.6" cy="36.5" r="1.6" fill="#0f172a"/>
    <circle cx="29.1" cy="35.1" r="1.1" fill="#ffffff"/>
    <ellipse cx="50" cy="36.5" rx="3.4" ry="3" fill="#e0f2fe"/>
    <circle cx="50.5" cy="36.6" r="1.4" fill="#0f172a"/>
    <path d="M33.5 43 Q41 47.5 47.5 41" fill="none" stroke="#f8fafc" stroke-width="2.3" stroke-linecap="round"/>
    <path d="M43 43.2 L44.4 45.6 L45.8 42.4" fill="#f8fafc"/>
  </g>

  <!-- Mood: DASH (excited > < zoom eyes while zipping fast) -->
  <g class="face face-dash">
    <path d="M26 32.5 L33 36 L26 39.5" fill="none" stroke="#7dd3fc" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M54 32.5 L47 36 L54 39.5" fill="none" stroke="#7dd3fc" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M36 44 Q40 48.5 44 44" fill="#fb7185" stroke="#f8fafc" stroke-width="1.5" stroke-linejoin="round"/>
  </g>

  <!-- Mood: LAUGH (notorious cheeky giggle on click — rosy blush + fang grin) -->
  <g class="face face-laugh">
    <path d="M25 36.5 Q30 30 35 36.5" fill="none" stroke="#fef08a" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M45 36.5 Q50 30 55 36.5" fill="none" stroke="#fef08a" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M32 41.5 Q40 53 48 41.5 Q40 43.8 32 41.5 Z" fill="#fb7185" stroke="#f8fafc" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M35.5 42.8 L37 45.4 L38.5 43" fill="#ffffff"/>
    <!-- Little mischief sparkle -->
    <path d="M64 18 L66 22 L70 24 L66 26 L64 30 L62 26 L58 24 L62 22 Z" fill="#fbbf24"/>
  </g>

  <!-- Mood: DIZZY (silly spiral eyes after rapid clicking) -->
  <g class="face face-dizzy">
    <circle cx="30" cy="36" r="4.2" fill="none" stroke="#7dd3fc" stroke-width="1.8"/>
    <circle cx="30" cy="36" r="1.5" fill="#7dd3fc"/>
    <circle cx="50" cy="36" r="4.2" fill="none" stroke="#7dd3fc" stroke-width="1.8"/>
    <circle cx="50" cy="36" r="1.5" fill="#7dd3fc"/>
    <path d="M34 45 Q37 42.5 40 45 Q43 47.5 46 45" fill="none" stroke="#f8fafc" stroke-width="2" stroke-linecap="round"/>
  </g>
</svg>`;

export function initCursorBuddy() {
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const toggleBtns = document.querySelectorAll('[data-mascot-toggle]');

  let enabled = isStoredEnabled();
  let motionPaused = false;
  let active = false;
  let rafId = null;

  const wrap = document.createElement('div');
  wrap.className = 'cursor-buddy';
  wrap.dataset.mood = 'idle';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.innerHTML = `<span class="buddy-bubble mono" hidden></span>${BUDDY_SVG}`;
  document.body.appendChild(wrap);

  const bubbleEl = wrap.querySelector('.buddy-bubble');

  let targetX = -120;
  let targetY = -120;
  let x = -120;
  let y = -120;
  let vx = 0;
  let vy = 0;
  let lastMoveTime = 0;
  let hoverInteractive = false;
  let moodTimer = null;
  let bubbleTimer = null;
  let clickCount = 0;
  let clickWindowTimer = null;
  let quipIdx = 0;

  function syncToggleUI() {
    toggleBtns.forEach((btn) => {
      const label = btn.querySelector('[data-mascot-label]');
      if (label) label.textContent = enabled ? 'Mascot: On' : 'Mascot: Off';
      btn.setAttribute('aria-pressed', String(enabled));
      btn.setAttribute('aria-label', enabled ? 'Hide cursor mascot' : 'Show cursor mascot');
    });
    const canShow = enabled && !motionPaused && finePointer.matches && !reduceMotion.matches;
    wrap.hidden = !canShow;
    if (!canShow) {
      active = false;
      stopLoop();
    }
  }

  function setMood(mood) {
    if (wrap.dataset.mood !== mood) wrap.dataset.mood = mood;
  }

  function showBubble(text, ms = 850) {
    if (!bubbleEl) return;
    clearTimeout(bubbleTimer);
    bubbleEl.textContent = text;
    bubbleEl.hidden = false;
    bubbleEl.classList.remove('is-pop');
    // Restart lightweight opacity/transform pop
    bubbleEl.getAnimations?.().forEach((a) => a.cancel());
    bubbleEl.animate?.(
      [
        { opacity: 0, transform: 'translate3d(-50%, 6px, 0) scale(0.75)' },
        { opacity: 1, transform: 'translate3d(-50%, -2px, 0) scale(1.06)', offset: 0.28 },
        { opacity: 1, transform: 'translate3d(-50%, -4px, 0) scale(1)', offset: 0.72 },
        { opacity: 0, transform: 'translate3d(-50%, -12px, 0) scale(0.92)' },
      ],
      { duration: ms, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' },
    );
    bubbleTimer = setTimeout(() => {
      bubbleEl.hidden = true;
    }, ms);
  }

  function triggerClickMood() {
    clickCount++;
    clearTimeout(clickWindowTimer);
    clickWindowTimer = setTimeout(() => {
      clickCount = 0;
    }, 900);

    clearTimeout(moodTimer);
    if (clickCount >= 3) {
      setMood('dizzy');
      showBubble(QUIP_DIZZY, 950);
      wrap.animate?.(
        [
          { rotate: '0deg' },
          { rotate: '-18deg', offset: 0.2 },
          { rotate: '16deg', offset: 0.45 },
          { rotate: '-10deg', offset: 0.72 },
          { rotate: '0deg' },
        ],
        { duration: 680, easing: 'ease-out' },
      );
      moodTimer = setTimeout(() => {
        setMood(hoverInteractive ? 'smirk' : 'idle');
      }, 1000);
      clickCount = 0;
    } else {
      setMood('laugh');
      const quip = QUIPS_LAUGH[quipIdx % QUIPS_LAUGH.length];
      quipIdx++;
      showBubble(quip, 850);
      wrap.animate?.(
        [
          { scale: '1' },
          { scale: '1.22 0.86', offset: 0.2 },
          { scale: '0.94 1.16', offset: 0.45 },
          { scale: '1.08 0.96', offset: 0.7 },
          { scale: '1' },
        ],
        { duration: 480, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
      );
      moodTimer = setTimeout(() => {
        setMood(hoverInteractive ? 'smirk' : 'idle');
      }, 880);
    }
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function startLoop() {
    if (rafId || wrap.hidden || document.hidden || !active) return;
    rafId = requestAnimationFrame(tick);
  }

  function tick(now) {
    rafId = null;
    if (wrap.hidden || document.hidden || !active) return;

    const dx = targetX - x;
    const dy = targetY - y;
    vx = vx * 0.68 + dx * 0.2;
    vy = vy * 0.68 + dy * 0.2;
    x += vx;
    y += vy;

    const speed = Math.hypot(vx, vy);
    const tilt = Math.max(-22, Math.min(22, vx * 1.45));
    wrap.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg)`;

    const lockedMood = wrap.dataset.mood === 'laugh' || wrap.dataset.mood === 'dizzy';
    if (!lockedMood) {
      if (speed > 10) setMood('dash');
      else if (now - lastMoveTime > 90) setMood(hoverInteractive ? 'smirk' : 'idle');
    }

    if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25 || speed > 0.25) {
      rafId = requestAnimationFrame(tick);
    }
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      if (wrap.hidden || e.pointerType !== 'mouse') return;
      targetX = e.clientX + 18;
      targetY = e.clientY + 14;
      lastMoveTime = performance.now();
      if (!active) {
        x = targetX;
        y = targetY;
        active = true;
        wrap.classList.add('is-visible');
      }
      hoverInteractive = Boolean(
        e.target instanceof Element && e.target.closest('a, button, [role="button"], input, canvas'),
      );
      startLoop();
    },
    { passive: true },
  );

  document.addEventListener('pointerleave', () => {
    wrap.classList.remove('is-visible');
    active = false;
    stopLoop();
  });

  window.addEventListener(
    'pointerdown',
    (e) => {
      if (wrap.hidden || e.pointerType !== 'mouse' || document.documentElement.classList.contains('intro-playing')) return;
      if (e.target instanceof Element && e.target.closest('[data-mascot-toggle]')) return;
      if (!active) {
        x = targetX = e.clientX + 18;
        y = targetY = e.clientY + 14;
        active = true;
        wrap.classList.add('is-visible');
      }
      triggerClickMood();
      startLoop();
    },
    { passive: true },
  );

  toggleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      enabled = !enabled;
      setStoredEnabled(enabled);
      syncToggleUI();
    });
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else if (active) startLoop();
  });

  finePointer.addEventListener('change', syncToggleUI);
  reduceMotion.addEventListener('change', syncToggleUI);

  syncToggleUI();

  return {
    setPaused(paused) {
      motionPaused = paused;
      syncToggleUI();
    },
    toggle() {
      enabled = !enabled;
      setStoredEnabled(enabled);
      syncToggleUI();
      return enabled;
    },
  };
}
