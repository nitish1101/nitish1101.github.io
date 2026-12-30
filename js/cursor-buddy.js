/* ==========================================================================
   Original Vibrant 2D Outlined Doodle Pointer Cursor
   - Pure hand-drawn gel-pen OUTLINES (fill="none") so the blueprint drafting
     grid shines cleanly right through the character
   - Completely original playful notebook-doodle buddy (not any existing IP)
   - Adapts automatically to Light Mode (ocean/amber/coral/indigo ink) and
     Dark Mode (sky/gold/rose/periwinkle neon ink)
   - Swaps instantly:
       • idle: cheerful goofy doodle face + scribble blush
       • hover on links/buttons: cheeky star-eye smirk + sparkle
       • click / active press: squinted laugh arcs + coral grin + burst rays
       • rapid click (3x): silly spiral dizzy eyes + squiggle mouth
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

const PALETTES = {
  light: {
    main: '#0369a1',   // blueprint ocean-blue pen
    alt: '#4338ca',    // playful indigo pen
    pop: '#f59e0b',    // sunny amber pen
    blush: '#f43f5e',  // vibrant coral-pink pen
    mint: '#059669',   // fresh teal pen
  },
  dark: {
    main: '#38bdf8',   // sky-cyan gel pen
    alt: '#a5b4fc',    // periwinkle gel pen
    pop: '#fbbf24',    // gold gel pen
    blush: '#fb7185',  // rose gel pen
    mint: '#34d399',   // emerald gel pen
  },
};

function makeDoodleCursor(pal, faceSvg, extraSvg = '') {
  // Pure outlines only (fill="none") — left horn/ear tip at (7,5) acts as precise pointer hotspot
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <!-- Playful outlined doodle head + pointy left ear tip (hotspot) -->
  <path d="M7 5 L23 17 Q33 13 43 18 L54 9 L50 25 Q56 36 49 46 Q33 56 15 47 Q8 36 12 24 Z"
    stroke="${pal.main}" stroke-width="3.2" fill="none"/>
  <!-- Cute inner ear doodle ticks -->
  <path d="M13 13 L18 20" stroke="${pal.alt}" stroke-width="2.2"/>
  <path d="M49 16 L44 22" stroke="${pal.alt}" stroke-width="2.2"/>
  <!-- Tiny curly top hair squiggle -->
  <path d="M30 14 Q34 5 39 11 Q42 15 37 16" stroke="${pal.pop}" stroke-width="2.6"/>
  <!-- Waving stubby doodle hands -->
  <path d="M11 40 Q4 44 6 50" stroke="${pal.alt}" stroke-width="2.6"/>
  <path d="M51 40 Q58 43 56 49" stroke="${pal.mint}" stroke-width="2.6"/>
  <!-- Rosy scribble blush lines (pure outline hatches) -->
  <path d="M16 37 L19 41 M20 37 L23 41" stroke="${pal.blush}" stroke-width="2"/>
  <path d="M41 37 L44 41 M45 37 L48 41" stroke="${pal.blush}" stroke-width="2"/>
  ${faceSvg}
  ${extraSvg}
</svg>`.trim();
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 5 4`;
}

function buildCursorSet(theme) {
  const p = theme === 'dark' ? PALETTES.dark : PALETTES.light;

  const idle = makeDoodleCursor(
    p,
    `
    <!-- Goofy cheerful eyes + crooked playful brow -->
    <circle cx="24" cy="30" r="2.6" stroke="${p.main}" stroke-width="2.6"/>
    <circle cx="40" cy="30" r="2.6" stroke="${p.main}" stroke-width="2.6"/>
    <path d="M20 23 L27 25" stroke="${p.alt}" stroke-width="2.4"/>
    <path d="M37 24.5 L44 23" stroke="${p.alt}" stroke-width="2.4"/>
    <!-- Cheeky doodle smirk -->
    <path d="M26 39 Q32 45 39 38" stroke="${p.blush}" stroke-width="2.8"/>
    `,
  );

  const smirk = makeDoodleCursor(
    p,
    `
    <!-- One sparkling star eye + cheeky raised amber brow -->
    <path d="M24 26 L25.4 29 L28.5 30 L25.4 31 L24 34 L22.6 31 L19.5 30 L22.6 29 Z" stroke="${p.pop}" stroke-width="2.2"/>
    <path d="M36 30 Q40 27 44 30" stroke="${p.main}" stroke-width="2.6"/>
    <path d="M19 22 Q24 19 28 22.5" stroke="${p.pop}" stroke-width="2.4"/>
    <!-- Sly crooked grin -->
    <path d="M25 40 Q33 46 41 37" stroke="${p.blush}" stroke-width="2.9"/>
    `,
    `<path d="M58 10 L59.4 13 L62 14 L59.4 15 L58 18 L56.6 15 L54 14 L56.6 13 Z" stroke="${p.pop}" stroke-width="1.9"/>`,
  );

  const laugh = makeDoodleCursor(
    p,
    `
    <!-- Squinted happy ^ ^ arcs + open outlined giggle grin -->
    <path d="M19 32 Q24 25 29 32" stroke="${p.pop}" stroke-width="2.8"/>
    <path d="M35 32 Q40 25 45 32" stroke="${p.pop}" stroke-width="2.8"/>
    <path d="M24 38 Q32 49 40 38 Q32 40.5 24 38 Z" stroke="${p.blush}" stroke-width="2.8"/>
    `,
    `
    <path d="M57 8 L61 4 M60 15 L63 15 M55 21 L59 24" stroke="${p.pop}" stroke-width="2.1"/>
    <path d="M10 52 L6 56 M26 57 L26 61 M42 56 L45 60" stroke="${p.mint}" stroke-width="2.1"/>
    `,
  );

  const dizzy = makeDoodleCursor(
    p,
    `
    <!-- Silly spiral doodle eyes + wavy squiggle mouth -->
    <path d="M24 30 m-4 0 a4 4 0 1 0 8 0 a2.5 2.5 0 1 0 -5 0 a1.2 1.2 0 1 0 2.4 0" stroke="${p.alt}" stroke-width="2.2"/>
    <path d="M40 30 m-4 0 a4 4 0 1 0 8 0 a2.5 2.5 0 1 0 -5 0 a1.2 1.2 0 1 0 2.4 0" stroke="${p.alt}" stroke-width="2.2"/>
    <path d="M25 41 Q28 37.5 32 41 Q36 44.5 39 41" stroke="${p.blush}" stroke-width="2.6"/>
    `,
    `<path d="M27 7 L31 3 M36 6 L39 2" stroke="${p.pop}" stroke-width="2.2"/>`,
  );

  return { idle, smirk, laugh, dizzy };
}

function updateCursorStyleTag() {
  const theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  const { idle, smirk, laugh, dizzy } = buildCursorSet(theme);

  let style = document.getElementById('custom-cursor-style');
  if (!style) {
    style = document.createElement('style');
    style.id = 'custom-cursor-style';
    document.head.appendChild(style);
  }
  style.textContent = `
    @media (hover: hover) and (pointer: fine) {
      html.has-custom-cursor:not(.intro-playing) body,
      html.has-custom-cursor:not(.intro-playing) body * {
        cursor: ${idle}, auto;
      }
      html.has-custom-cursor:not(.intro-playing) body :is(a, button, [role="button"], summary, select, label) {
        cursor: ${smirk}, pointer;
      }
      html.has-custom-cursor:not(.intro-playing) body :is(input[type="text"], input[type="search"], textarea) {
        cursor: text;
      }
      html.has-custom-cursor:not(.intro-playing).cursor-laugh body,
      html.has-custom-cursor:not(.intro-playing).cursor-laugh body *,
      html.has-custom-cursor:not(.intro-playing) body:active,
      html.has-custom-cursor:not(.intro-playing) body :active {
        cursor: ${laugh}, pointer !important;
      }
      html.has-custom-cursor:not(.intro-playing).cursor-dizzy body,
      html.has-custom-cursor:not(.intro-playing).cursor-dizzy body * {
        cursor: ${dizzy}, pointer !important;
      }
    }
  `;
}

export function initCursorBuddy() {
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const toggleBtns = document.querySelectorAll('[data-mascot-toggle]');

  updateCursorStyleTag();

  // Keep outline pen colors perfectly matched whenever user toggles Light / Dark theme
  const themeObserver = new MutationObserver(() => updateCursorStyleTag());
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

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
      btn.setAttribute('aria-label', enabled ? 'Use default cursor' : 'Use custom doodle cursor');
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
