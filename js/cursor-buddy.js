/* ==========================================================================
   Original 2D Outlined Upside-Down Hanging Monkey Cursor
   - Pure gel-pen OUTLINES (fill="none") matching the page's light/dark theme
   - Compact 32x38 pointer — curly tail tip at top-left (2,2) acts as exact
     click pointer (CSS hotspot 1 1)
   - Monkey hangs playfully upside down from its tail:
       • idle: cheeky upside-down monkey smile + blush hatches
       • hover on links/buttons: golden star eye + smirk + sparkle
       • click / active press: rosy giggle grin + burst ticks
       • rapid click (3x): silly spiral dizzy eyes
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

function makeMonkeyCursor(pal, faceSvg, extraSvg = '') {
  // Compact 32x38 pure-outline monkey: tail curves UP ending in a sharp arrow tip at (2,2) => hotspot (1,1), head UPRIGHT
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="38" viewBox="0 0 56 68" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <!-- Pointed arrowhead tip on the monkey's tail at (2,2) for exact click precision -->
  <path d="M2 2 L12 3.5 M2 2 L4.5 12" stroke="${pal.main}" stroke-width="3.6"/>
  <!-- Curly tail arching up from behind the monkey's hip right to the arrow tip -->
  <path d="M2 2 Q16 6 14 21 Q12 35 16 49 Q19 56 26 56" stroke="${pal.main}" stroke-width="3.1"/>
  <path d="M8 10 Q12 9 13 13" stroke="${pal.pop}" stroke-width="2.1"/>
  <!-- Tiny cute upright hair tuft on top of head -->
  <path d="M28 24 Q31 17 35 22 Q37 24 33 25" stroke="${pal.pop}" stroke-width="2.3"/>
  <!-- Round monkey ears on sides of upright head -->
  <circle cx="17.5" cy="36" r="4.8" stroke="${pal.alt}" stroke-width="2.6"/>
  <circle cx="44.5" cy="36" r="4.8" stroke="${pal.alt}" stroke-width="2.6"/>
  <!-- Normal UPRIGHT round monkey head -->
  <circle cx="31" cy="36.5" r="12.5" stroke="${pal.main}" stroke-width="3.2"/>
  <!-- Rosy scribble blush hatches on cheeks -->
  <path d="M22 39 L24 42 M25 39 L27 42" stroke="${pal.blush}" stroke-width="1.9"/>
  <path d="M35 39 L37 42 M38 39 L40 42" stroke="${pal.blush}" stroke-width="1.9"/>
  <!-- Compact little body + waving stubby arms + tiny feet -->
  <ellipse cx="31" cy="55" rx="7.8" ry="6.2" stroke="${pal.main}" stroke-width="2.8"/>
  <path d="M23.5 52 Q18 54 18 59" stroke="${pal.mint}" stroke-width="2.4"/>
  <path d="M38.5 52 Q45 49 46 44" stroke="${pal.mint}" stroke-width="2.4"/>
  <path d="M27.5 61 L26 65.5" stroke="${pal.alt}" stroke-width="2.5"/>
  <path d="M34.5 61 L36 65.5" stroke="${pal.alt}" stroke-width="2.5"/>
  ${faceSvg}
  ${extraSvg}
</svg>`.trim();
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 1 1`;
}

function buildCursorSet(theme) {
  const p = theme === 'dark' ? PALETTES.dark : PALETTES.light;

  const idle = makeMonkeyCursor(
    p,
    `
    <!-- Upright cheeky eyes on top, playful monkey smile below -->
    <circle cx="26.5" cy="34" r="2" stroke="${p.main}" stroke-width="2.4"/>
    <circle cx="35.5" cy="34" r="2" stroke="${p.main}" stroke-width="2.4"/>
    <path d="M26 42 Q31 46.5 36.5 41.5" stroke="${p.blush}" stroke-width="2.6"/>
    `,
  );

  const smirk = makeMonkeyCursor(
    p,
    `
    <!-- Sparkling star eye + mischievous raised brow + sly grin -->
    <path d="M26.5 31 L27.5 33.2 L29.7 34 L27.5 34.8 L26.5 37 L25.5 34.8 L23.3 34 L25.5 33.2 Z" stroke="${p.pop}" stroke-width="1.9"/>
    <path d="M33.5 34 Q36 31.5 38.5 34" stroke="${p.main}" stroke-width="2.4"/>
    <path d="M25.5 42.5 Q31.5 47 38 41" stroke="${p.blush}" stroke-width="2.6"/>
    `,
    `<path d="M47 16 L48.2 18.8 L51 20 L48.2 21.2 L47 24 L45.8 21.2 L43 20 L45.8 18.8 Z" stroke="${p.pop}" stroke-width="1.9"/>`,
  );

  const laugh = makeMonkeyCursor(
    p,
    `
    <!-- Upright squinted ^ ^ laugh arcs + open coral giggle grin -->
    <path d="M23.5 35.5 Q26.5 30.5 29.5 35.5" stroke="${p.pop}" stroke-width="2.5"/>
    <path d="M32.5 35.5 Q35.5 30.5 38.5 35.5" stroke="${p.pop}" stroke-width="2.5"/>
    <path d="M25.5 41 Q31 49.5 36.5 41 Q31 43 25.5 41 Z" stroke="${p.blush}" stroke-width="2.5"/>
    `,
    `
    <path d="M49 28 L53 25 M51 36 L54 36 M48 48 L52 51" stroke="${p.pop}" stroke-width="2"/>
    <path d="M10 60 L6 63 M8 31 L4 29" stroke="${p.mint}" stroke-width="2"/>
    `,
  );

  const dizzy = makeMonkeyCursor(
    p,
    `
    <!-- Upright spiral doodle eyes + wavy squiggle mouth -->
    <path d="M26.5 34 m-3 0 a3 3 0 1 0 6 0 a1.8 1.8 0 1 0 -3.6 0" stroke="${p.alt}" stroke-width="2"/>
    <path d="M35.5 34 m-3 0 a3 3 0 1 0 6 0 a1.8 1.8 0 1 0 -3.6 0" stroke="${p.alt}" stroke-width="2"/>
    <path d="M25.5 43 Q28.2 40 31 43 Q33.8 46 36.5 43" stroke="${p.blush}" stroke-width="2.4"/>
    `,
    `<path d="M25 18 L23 15 M38 18 L40 15" stroke="${p.pop}" stroke-width="2"/>`,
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
      btn.setAttribute('aria-label', enabled ? 'Use default cursor' : 'Use custom monkey cursor');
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
