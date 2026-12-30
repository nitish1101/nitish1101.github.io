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
  // Pure outlines only (fill="none") — sharp arrow-pointer tip at (2,2) => CSS hotspot (1,1)
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <!-- Sharp arrow-pointer head flowing smoothly into a playful outlined doodle face -->
  <path d="M2 2 L41 19 Q55 25 53 40 Q51 54 34 56 Q18 57 12 43 Z"
    stroke="${pal.main}" stroke-width="3.4" fill="none"/>
  <!-- Crisp amber tip-band accent making click precision unmistakable -->
  <path d="M8.5 16 Q14 13 18 8.5" stroke="${pal.pop}" stroke-width="2.6"/>
  <!-- Tiny curly top hair squiggle on outer edge -->
  <path d="M44 20 Q49 11 55 16 Q57 19 52 21" stroke="${pal.alt}" stroke-width="2.4"/>
  <!-- Waving stubby doodle hand -->
  <path d="M51 45 Q58 47 57 53" stroke="${pal.mint}" stroke-width="2.6"/>
  <!-- Rosy scribble blush hatches -->
  <path d="M18 39 L20.5 43 M22 39 L24.5 43" stroke="${pal.blush}" stroke-width="2"/>
  <path d="M41 39 L43.5 43 M45 39 L47.5 43" stroke="${pal.blush}" stroke-width="2"/>
  ${faceSvg}
  ${extraSvg}
</svg>`.trim();
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 1 1`;
}

function buildCursorSet(theme) {
  const p = theme === 'dark' ? PALETTES.dark : PALETTES.light;

  const idle = makeDoodleCursor(
    p,
    `
    <!-- Goofy cheerful eyes + crooked playful brow -->
    <circle cx="26" cy="33" r="2.6" stroke="${p.main}" stroke-width="2.6"/>
    <circle cx="40" cy="33" r="2.6" stroke="${p.main}" stroke-width="2.6"/>
    <path d="M22 26.5 L29 28" stroke="${p.alt}" stroke-width="2.4"/>
    <path d="M37 27.5 L44 26" stroke="${p.alt}" stroke-width="2.4"/>
    <!-- Cheeky doodle smirk -->
    <path d="M27 42.5 Q33 48 40 41.5" stroke="${p.blush}" stroke-width="2.8"/>
    `,
  );

  const smirk = makeDoodleCursor(
    p,
    `
    <!-- Sparkling star eye + raised amber brow -->
    <path d="M26 29 L27.3 32 L30.2 33 L27.3 34 L26 37 L24.7 34 L21.8 33 L24.7 32 Z" stroke="${p.pop}" stroke-width="2.2"/>
    <path d="M36 33 Q40 30 44 33" stroke="${p.main}" stroke-width="2.6"/>
    <path d="M21 25 Q26 22 30 25.5" stroke="${p.pop}" stroke-width="2.4"/>
    <!-- Sly crooked grin -->
    <path d="M26 43 Q34 49 42 40.5" stroke="${p.blush}" stroke-width="2.9"/>
    `,
    `<path d="M58 6 L59.4 9 L62 10 L59.4 11 L58 14 L56.6 11 L54 10 L56.6 9 Z" stroke="${p.pop}" stroke-width="1.9"/>`,
  );

  const laugh = makeDoodleCursor(
    p,
    `
    <!-- Squinted happy ^ ^ arcs + open outlined giggle grin -->
    <path d="M21 35 Q26 28 31 35" stroke="${p.pop}" stroke-width="2.8"/>
    <path d="M35 35 Q40 28 45 35" stroke="${p.pop}" stroke-width="2.8"/>
    <path d="M25 41.5 Q33 52 41 41.5 Q33 44 25 41.5 Z" stroke="${p.blush}" stroke-width="2.8"/>
    `,
    `
    <path d="M57 8 L61 4 M60 15 L63 15 M55 21 L59 24" stroke="${p.pop}" stroke-width="2.1"/>
    <path d="M10 53 L6 57 M26 59 L26 62 M43 58 L46 61" stroke="${p.mint}" stroke-width="2.1"/>
    `,
  );

  const dizzy = makeDoodleCursor(
    p,
    `
    <!-- Silly spiral doodle eyes + wavy squiggle mouth -->
    <path d="M26 33 m-4 0 a4 4 0 1 0 8 0 a2.5 2.5 0 1 0 -5 0 a1.2 1.2 0 1 0 2.4 0" stroke="${p.alt}" stroke-width="2.2"/>
    <path d="M40 33 m-4 0 a4 4 0 1 0 8 0 a2.5 2.5 0 1 0 -5 0 a1.2 1.2 0 1 0 2.4 0" stroke="${p.alt}" stroke-width="2.2"/>
    <path d="M26 44 Q29 40.5 33 44 Q37 47.5 40 44" stroke="${p.blush}" stroke-width="2.6"/>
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
