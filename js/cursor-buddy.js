/* ==========================================================================
   Original Mischievous Chibi Space-Cat — Actual CSS Custom Cursor
   - Replaces the real mouse cursor (not a floating/hanging mascot div)
   - 100% original 3D-shaded inline SVG space-cat rendered via cursor: url()
   - Swaps instantaneously:
       • default: smug half-lidded prankster smirk
       • hover on links/buttons: golden raised-brow smirk
       • click / active press: rosy-blush fang-grin laugh
       • rapid click (3x): silly spiral dizzy face
   - Zero rAF loop, desktop fine-pointer only, respects Pause motion,
     prefers-reduced-motion, warp intro, and footer Cursor: On / Off toggle
   ========================================================================== */

const STORAGE_KEY = 'ng_mascot_buddy_v1';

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

function makeCursorUrl(faceSvg, blushOpacity = '0.55', sparkle = false) {
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="38" height="38" viewBox="0 0 64 64">
  <defs>
    <radialGradient id="h" cx="35%" cy="28%" r="72%">
      <stop offset="0%" stop-color="#43577d"/>
      <stop offset="55%" stop-color="#1e2a45"/>
      <stop offset="100%" stop-color="#0d1424"/>
    </radialGradient>
    <linearGradient id="e" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7dd3fc"/>
      <stop offset="100%" stop-color="#4338ca"/>
    </linearGradient>
    <linearGradient id="s" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="100%" stop-color="#0284c7"/>
    </linearGradient>
  </defs>
  <!-- Pointed cat ears (left ear tip at hotspot 7,5 acts like classic arrow tip) -->
  <path d="M13 28 L7 4 L29 16 Z" fill="url(#h)" stroke="#e0f2fe" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M15 24 L11 10 L23 17 Z" fill="url(#e)" opacity="0.92"/>
  <path d="M51 28 L57 4 L35 16 Z" fill="url(#h)" stroke="#e0f2fe" stroke-width="1.2" stroke-linejoin="round"/>
  <path d="M49 24 L53 10 L41 17 Z" fill="url(#e)" opacity="0.92"/>
  <!-- 3D-shaded round head -->
  <ellipse cx="32" cy="34" rx="24" ry="20.5" fill="url(#h)" stroke="#e0f2fe" stroke-width="1.2"/>
  <ellipse cx="22" cy="21" rx="8" ry="3.8" transform="rotate(-18 22 21)" fill="#e0f2fe" opacity="0.28"/>
  <!-- Tiny cyan tuft -->
  <path d="M29 14 Q33 7 36 14" fill="none" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round"/>
  <!-- Ocean-cyan collar + gold bell -->
  <path d="M17 50 Q32 58 47 50 Q45 57 32 58 Q19 57 17 50 Z" fill="url(#s)"/>
  <circle cx="32" cy="54.5" r="4.2" fill="#fbbf24" stroke="#b45309" stroke-width="1.1"/>
  <!-- Blush cheeks -->
  <ellipse cx="16.5" cy="39.5" rx="5.8" ry="3.4" fill="#fb7185" opacity="${blushOpacity}"/>
  <ellipse cx="47.5" cy="39.5" rx="5.8" ry="3.4" fill="#fb7185" opacity="${blushOpacity}"/>
  ${faceSvg}
  ${sparkle ? '<path d="M55 15 L56.8 19 L61 20.8 L56.8 22.6 L55 26.6 L53.2 22.6 L49 20.8 L53.2 19 Z" fill="#fbbf24"/>' : ''}
</svg>`.trim();
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 5 4`;
}

const CURSOR_IDLE = makeCursorUrl(
  `
  <path d="M18 30 L26 31.5" stroke="#94a3b8" stroke-width="2.2" stroke-linecap="round"/>
  <path d="M46 30 L38 31.5" stroke="#94a3b8" stroke-width="2.2" stroke-linecap="round"/>
  <ellipse cx="22.5" cy="35" rx="3.5" ry="3.3" fill="#e0f2fe"/>
  <circle cx="23.2" cy="34.9" r="1.7" fill="#0f172a"/>
  <ellipse cx="41.5" cy="35" rx="3.5" ry="3.3" fill="#e0f2fe"/>
  <circle cx="42.2" cy="34.9" r="1.7" fill="#0f172a"/>
  <path d="M26.5 42 Q32 45 38 40" fill="none" stroke="#f8fafc" stroke-width="2.3" stroke-linecap="round"/>
  <path d="M36 41.2 L37.5 44" stroke="#f8fafc" stroke-width="1.8" stroke-linecap="round"/>
  `,
  '0.45',
  false,
);

const CURSOR_SMIRK = makeCursorUrl(
  `
  <path d="M16 28 Q22 24.5 27.5 28.5" fill="none" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M37.5 31 L47 30.5" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round"/>
  <ellipse cx="22.5" cy="35" rx="4" ry="4" fill="#fef08a"/>
  <circle cx="23.2" cy="35" r="1.7" fill="#0f172a"/>
  <ellipse cx="41.5" cy="35" rx="3.4" ry="3" fill="#e0f2fe"/>
  <circle cx="42" cy="35.1" r="1.5" fill="#0f172a"/>
  <path d="M25.5 42 Q33.5 46.5 40 39.5" fill="none" stroke="#f8fafc" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M35.5 42 L37 44.8 L38.6 41.2" fill="#f8fafc"/>
  `,
  '0.72',
  true,
);

const CURSOR_LAUGH = makeCursorUrl(
  `
  <path d="M17 35 Q22.5 28 28 35" fill="none" stroke="#fef08a" stroke-width="3" stroke-linecap="round"/>
  <path d="M36 35 Q41.5 28 47 35" fill="none" stroke="#fef08a" stroke-width="3" stroke-linecap="round"/>
  <path d="M23.5 40 Q32 52 40.5 40 Q32 42.5 23.5 40 Z" fill="#fb7185" stroke="#f8fafc" stroke-width="2" stroke-linejoin="round"/>
  <path d="M27.5 41.2 L29 44.4 L30.8 41.6" fill="#ffffff"/>
  `,
  '0.95',
  true,
);

const CURSOR_DIZZY = makeCursorUrl(
  `
  <circle cx="22.5" cy="34.5" r="4.5" fill="none" stroke="#7dd3fc" stroke-width="2"/>
  <circle cx="22.5" cy="34.5" r="1.6" fill="#7dd3fc"/>
  <circle cx="41.5" cy="34.5" r="4.5" fill="none" stroke="#7dd3fc" stroke-width="2"/>
  <circle cx="41.5" cy="34.5" r="1.6" fill="#7dd3fc"/>
  <path d="M26 43.5 Q29 41 32 43.5 Q35 46 38 43.5" fill="none" stroke="#f8fafc" stroke-width="2.3" stroke-linecap="round"/>
  `,
  '0.6',
  false,
);

function injectCursorStyles() {
  if (document.getElementById('custom-cursor-style')) return;
  const style = document.createElement('style');
  style.id = 'custom-cursor-style';
  style.textContent = `
    @media (hover: hover) and (pointer: fine) {
      html.has-custom-cursor:not(.intro-playing) body,
      html.has-custom-cursor:not(.intro-playing) body * {
        cursor: ${CURSOR_IDLE}, auto;
      }
      html.has-custom-cursor:not(.intro-playing) body :is(a, button, [role="button"], summary, select, label) {
        cursor: ${CURSOR_SMIRK}, pointer;
      }
      html.has-custom-cursor:not(.intro-playing) body :is(input[type="text"], input[type="search"], textarea) {
        cursor: text;
      }
      html.has-custom-cursor:not(.intro-playing).cursor-laugh body,
      html.has-custom-cursor:not(.intro-playing).cursor-laugh body *,
      html.has-custom-cursor:not(.intro-playing) body:active,
      html.has-custom-cursor:not(.intro-playing) body :active {
        cursor: ${CURSOR_LAUGH}, pointer !important;
      }
      html.has-custom-cursor:not(.intro-playing).cursor-dizzy body,
      html.has-custom-cursor:not(.intro-playing).cursor-dizzy body * {
        cursor: ${CURSOR_DIZZY}, pointer !important;
      }
    }
  `;
  document.head.appendChild(style);
}

export function initCursorBuddy() {
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const toggleBtns = document.querySelectorAll('[data-mascot-toggle]');

  injectCursorStyles();

  let enabled = isStoredEnabled();
  let motionPaused = false;
  let moodTimer = null;
  let clickCount = 0;
  let clickWindowTimer = null;

  function syncUI() {
    toggleBtns.forEach((btn) => {
      const label = btn.querySelector('[data-mascot-label]');
      if (label) label.textContent = enabled ? 'Cursor: On' : 'Cursor: Off';
      btn.setAttribute('aria-pressed', String(enabled));
      btn.setAttribute('aria-label', enabled ? 'Use default cursor' : 'Use custom mascot cursor');
    });
    const active = enabled && !motionPaused && finePointer.matches && !reduceMotion.matches;
    document.documentElement.classList.toggle('has-custom-cursor', active);
    if (!active) {
      document.documentElement.classList.remove('cursor-laugh', 'cursor-dizzy');
    }
  }

  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      if (!document.documentElement.classList.contains('has-custom-cursor')) return;
      if (document.documentElement.classList.contains('intro-playing')) return;

      clickCount++;
      clearTimeout(clickWindowTimer);
      clickWindowTimer = setTimeout(() => {
        clickCount = 0;
      }, 900);

      clearTimeout(moodTimer);
      document.documentElement.classList.remove('cursor-laugh', 'cursor-dizzy');
      if (clickCount >= 3) {
        document.documentElement.classList.add('cursor-dizzy');
        clickCount = 0;
        moodTimer = setTimeout(() => {
          document.documentElement.classList.remove('cursor-dizzy');
        }, 900);
      } else {
        document.documentElement.classList.add('cursor-laugh');
        moodTimer = setTimeout(() => {
          document.documentElement.classList.remove('cursor-laugh');
        }, 650);
      }
    },
    { passive: true },
  );

  toggleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      enabled = !enabled;
      setStoredEnabled(enabled);
      syncUI();
    });
  });

  finePointer.addEventListener('change', syncUI);
  reduceMotion.addEventListener('change', syncUI);

  syncUI();

  return {
    setPaused(paused) {
      motionPaused = paused;
      syncUI();
    },
    toggle() {
      enabled = !enabled;
      setStoredEnabled(enabled);
      syncUI();
      return enabled;
    },
  };
}
