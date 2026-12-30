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
  // Compact 32x38 pure-outline upside-down monkey hanging from tail tip at (2,2) => hotspot (1,1)
  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="38" viewBox="0 0 56 68" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <!-- Curly tail acting as precise arrow pointer tip at (2,2) -->
  <path d="M2 2 Q16 3 17 14 Q18 22 26 23" stroke="${pal.main}" stroke-width="3.6"/>
  <path d="M7 9 Q10 6 12 11" stroke="${pal.pop}" stroke-width="2.3"/>
  <!-- Upside-down hanging body + tiny feet tucked up near tail -->
  <ellipse cx="28" cy="30.5" rx="9" ry="7.2" stroke="${pal.main}" stroke-width="3"/>
  <path d="M35 26 Q42 22 44 17" stroke="${pal.alt}" stroke-width="2.6"/>
  <path d="M22 25 Q24 19 29 19" stroke="${pal.alt}" stroke-width="2.4"/>
  <!-- Dangling playful monkey arms drooping down -->
  <path d="M20 33 Q10 38 11 45" stroke="${pal.mint}" stroke-width="2.6"/>
  <path d="M36 33 Q46 38 45 45" stroke="${pal.mint}" stroke-width="2.6"/>
  <!-- Cute round monkey ears on sides of upside-down head -->
  <circle cx="13" cy="48" r="5" stroke="${pal.alt}" stroke-width="2.6"/>
  <circle cx="43" cy="48" r="5" stroke="${pal.alt}" stroke-width="2.6"/>
  <!-- Upside-down round monkey head -->
  <circle cx="28" cy="48" r="12.5" stroke="${pal.main}" stroke-width="3.2"/>
  <!-- Tiny upside-down hair tuft pointing toward the floor -->
  <path d="M26 60.5 Q28 66 31 62" stroke="${pal.pop}" stroke-width="2.4"/>
  <!-- Rosy scribble blush hatches (upside-down cheeks sit slightly higher near muzzle) -->
  <path d="M18 45 L20 48 M21 45 L23 48" stroke="${pal.blush}" stroke-width="2"/>
  <path d="M33 45 L35 48 M36 45 L38 48" stroke="${pal.blush}" stroke-width="2"/>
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
    <!-- Upside-down eyes sit lower; cheeky grin sits higher toward neck -->
    <circle cx="23" cy="52" r="2" stroke="${p.main}" stroke-width="2.4"/>
    <circle cx="33" cy="52" r="2" stroke="${p.main}" stroke-width="2.4"/>
    <path d="M23 44 Q28 39 33 44" stroke="${p.blush}" stroke-width="2.6"/>
    `,
  );

  const smirk = makeMonkeyCursor(
    p,
    `
    <!-- Sparkling star eye + mischievous upside-down side smirk -->
    <path d="M23 49 L24 51.3 L26.3 52 L24 52.7 L23 55 L22 52.7 L19.7 52 L22 51.3 Z" stroke="${p.pop}" stroke-width="1.9"/>
    <path d="M30.5 52 Q33 54.5 35.5 52" stroke="${p.main}" stroke-width="2.4"/>
    <path d="M22.5 43.5 Q28 38.5 34.5 44.5" stroke="${p.blush}" stroke-width="2.7"/>
    `,
    `<path d="M47 12 L48.2 14.8 L51 16 L48.2 17.2 L47 20 L45.8 17.2 L43 16 L45.8 14.8 Z" stroke="${p.pop}" stroke-width="1.9"/>`,
  );

  const laugh = makeMonkeyCursor(
    p,
    `
    <!-- Happy upside-down squinted arcs + wide open coral giggle mouth -->
    <path d="M20 51 Q23 56 26 51" stroke="${p.pop}" stroke-width="2.5"/>
    <path d="M30 51 Q33 56 36 51" stroke="${p.pop}" stroke-width="2.5"/>
    <path d="M22.5 45 Q28 35.5 33.5 45 Q28 43 22.5 45 Z" stroke="${p.blush}" stroke-width="2.6"/>
    `,
    `
    <path d="M48 33 L52 31 M49 41 L53 41 M45 60 L49 63" stroke="${p.pop}" stroke-width="2"/>
    <path d="M8 58 L4 61 M6 34 L3 32" stroke="${p.mint}" stroke-width="2"/>
    `,
  );

  const dizzy = makeMonkeyCursor(
    p,
    `
    <!-- Silly spiral eyes + wavy upside-down squiggle mouth -->
    <path d="M23 52 m-3 0 a3 3 0 1 0 6 0 a1.8 1.8 0 1 0 -3.6 0" stroke="${p.alt}" stroke-width="2"/>
    <path d="M33 52 m-3 0 a3 3 0 1 0 6 0 a1.8 1.8 0 1 0 -3.6 0" stroke="${p.alt}" stroke-width="2"/>
    <path d="M22 43 Q25 40 28 43 Q31 46 34 43" stroke="${p.blush}" stroke-width="2.4"/>
    `,
    `<path d="M22 64 L20 67 M34 64 L36 67" stroke="${p.pop}" stroke-width="2"/>`,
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
