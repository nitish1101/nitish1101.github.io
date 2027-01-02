/* ==========================================================================
   Interactive Portfolio Engine — Nitish Gupta
   Zero dependencies · Space-movie warp intro · Glitch-free compositor motion
   ========================================================================== */

import {
  PROFILE,
  PIPELINE_NODES,
  CASE_STUDIES,
  EXPERIENCE,
  SKILL_CATEGORIES,
  SKILLS,
  CERTIFICATIONS,
} from './data.js';
import { createSpaceEngine } from './space.js';
import { createScrollyEngine } from './scrolly.js';
import { initMusicPlayer } from './player.js';
import { initPacman } from './pacman.js';
import { initApogee } from './apogee.js';
import { initPrism } from './prism.js';
import { initHockey } from './hockey.js';
import { initPhotographyCarousel } from './photography.js';
import { initGithubHeatmap } from './github-heatmap.js';
import { initTriageFlow } from './triage-flow.js';
import { initCursorBuddy } from './cursor-buddy.js';

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Toast / Polite Live Announcer ---------- */
const toastEl = document.getElementById('toast');
const announcerEl = document.getElementById('aria-announcer');
let toastTimer;

function showToast(message) {
  if (announcerEl) {
    announcerEl.textContent = '';
    requestAnimationFrame(() => {
      announcerEl.textContent = message;
    });
  }
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2400);
}

/* ---------- Deep-Space Starfield & Cinematic Intro ---------- */
const space = createSpaceEngine({
  canvas: document.getElementById('space-canvas'),
  overlay: document.getElementById('intro-overlay'),
  skipBtn: document.getElementById('intro-skip-btn'),
  soundBtn: document.getElementById('intro-sound-btn'),
});

/* ---------- Theme Engine (Daylight Observatory Light Default + System Support) ---------- */
const THEME_STORAGE_KEY = 'ng_theme_v2';
const metaColorScheme = document.querySelector('meta[name="color-scheme"]');
const themeToggleBtn = document.getElementById('theme-toggle');
const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');

function getStoredTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    return null;
  }
}

function getEffectiveScheme() {
  const cur = document.documentElement.getAttribute('data-theme');
  if (cur === 'dark' || cur === 'light') return cur;
  const stored = getStoredTheme();
  if (stored === 'dark' || stored === 'light') return stored;
  return 'light';
}

function applyTheme(mode, announce = false, persist = announce) {
  const effective =
    mode === 'system' ? (systemDarkQuery.matches ? 'dark' : 'light') : mode;

  if (metaColorScheme) {
    metaColorScheme.setAttribute('content', mode === 'system' ? 'light dark' : mode);
  }
  document.documentElement.setAttribute('data-theme', effective);

  if (persist) {
    try {
      if (mode === 'system') localStorage.setItem(THEME_STORAGE_KEY, 'system');
      else localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      /* ignore storage block */
    }
  }

  if (themeToggleBtn) {
    const nextLabel =
      effective === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    themeToggleBtn.setAttribute('aria-label', nextLabel);
    themeToggleBtn.setAttribute('title', nextLabel);
  }
  space.redraw();
  if (announce) {
    showToast(mode === 'system' ? `Theme set to System (${effective})` : `Theme switched to ${mode}`);
  }
}

function toggleTheme() {
  const next = getEffectiveScheme() === 'dark' ? 'light' : 'dark';
  applyTheme(next, true, true);
}

applyTheme(getStoredTheme() || 'light', false, false);
themeToggleBtn?.addEventListener('click', toggleTheme);
systemDarkQuery.addEventListener('change', () => {
  if (getStoredTheme() === 'system') applyTheme('system', false, false);
});
window.addEventListener('storage', (event) => {
  if (event.key === THEME_STORAGE_KEY) applyTheme(event.newValue || 'light', false, false);
});

/* ---------- Ambient Motion Pause / Play Control (WCAG 2.2.2) ---------- */
let motionPaused = false;

function setMotionPaused(paused, announce = true) {
  motionPaused = paused;
  if (paused) document.documentElement.setAttribute('data-motion', 'paused');
  else document.documentElement.removeAttribute('data-motion');

  space.setPaused(paused);
  cursorBuddy?.setPaused(paused);

  document.querySelectorAll('[data-motion-toggle]').forEach((btn) => {
    const label = btn.querySelector('[data-motion-label]');
    if (label) label.textContent = paused ? 'Resume motion' : 'Pause motion';
    btn.setAttribute(
      'aria-label',
      paused ? 'Resume ambient animations' : 'Pause ambient animations',
    );
    const pauseIcon = btn.querySelector('.icon-pause');
    const playIcon = btn.querySelector('.icon-play');
    pauseIcon?.toggleAttribute('hidden', paused);
    playIcon?.toggleAttribute('hidden', !paused);
  });

  if (announce) {
    showToast(paused ? 'Ambient motion paused' : 'Ambient motion resumed');
  }
}

document.addEventListener('click', (event) => {
  if (event.target.closest('[data-motion-toggle]')) {
    setMotionPaused(!motionPaused, true);
  }
  if (event.target.closest('[data-replay-intro]')) {
    if (motionPaused) setMotionPaused(false, false);
    space.playIntro({ force: true, fromGesture: true });
  }
});

/* ---------- Copy Email Helper ---------- */
async function copyText(text, okMessage) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(okMessage);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast(okMessage);
  }
}

document.addEventListener('click', (event) => {
  if (!event.target.closest('[data-copy-email]')) return;
  copyText(PROFILE.email, `Copied ${PROFILE.email}`);
});

/* ---------- Top-Layer Exit Animation Fallback (Firefox / Safari) ---------- */
let supportsDisplayTransition;
function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
}

async function closeTopLayer(dialogEl) {
  if (!dialogEl.open) return;
  if (!supportsTopLayerExit()) {
    dialogEl.setAttribute('data-closing', '');
    const anims = dialogEl.getAnimations({ subtree: true });
    if (anims.length > 0) {
      await Promise.race([
        Promise.allSettled(anims.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 800)),
      ]);
    }
    if (!dialogEl.hasAttribute('data-closing')) return;
    dialogEl.removeAttribute('data-closing');
  }
  dialogEl.close();
}

/* ---------- Pointer Spotlight & Card Glow ---------- */
if (window.matchMedia('(hover: hover)').matches && !prefersReducedMotion()) {
  let rafId = null;
  let lastX = 0;
  let lastY = 0;
  document.addEventListener('pointermove', (e) => {
    if (e.target.id === 'apogee-canvas' || e.target.id === 'pacman-canvas' || e.target.id === 'prism-canvas' || e.target.id === 'hockey-canvas') return;
    lastX = e.clientX;
    lastY = e.clientY;
    if (!document.body.classList.contains('has-pointer')) {
      document.body.classList.add('has-pointer');
    }
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      document.documentElement.style.setProperty('--mx', `${lastX}px`);
      document.documentElement.style.setProperty('--my', `${lastY}px`);
      rafId = null;
    });
  }, { passive: true });

  document.addEventListener('pointermove', (e) => {
    if (e.target.id === 'apogee-canvas' || e.target.id === 'pacman-canvas' || e.target.id === 'prism-canvas' || e.target.id === 'hockey-canvas') return;
    const card = e.target.closest('.glass-card');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--cx', `${e.clientX - rect.left}px`);
    card.style.setProperty('--cy', `${e.clientY - rect.top}px`);
  }, { passive: true });
}

/* ---------- Render Dynamic Sections ---------- */
function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Pipeline Nodes & Inspector
const pipelineNodesWrap = document.getElementById('pipeline-nodes');
const inspectorEl = document.getElementById('pipeline-inspector');

function selectPipelineNode(nodeId) {
  const node = PIPELINE_NODES.find((n) => n.id === nodeId) || PIPELINE_NODES[0];
  pipelineNodesWrap?.querySelectorAll('.pipeline-node').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.nodeId === node.id));
  });
  if (!inspectorEl) return;
  const render = () => {
    inspectorEl.innerHTML = `
      <p class="inspector-kicker">${escapeHtml(node.kicker)}</p>
      <h3 class="inspector-title">${escapeHtml(node.title)}</h3>
      <p class="inspector-desc">${escapeHtml(node.desc)}</p>
      <ul class="inspector-list">
        ${node.points.map((pt) => `<li>${escapeHtml(pt)}</li>`).join('')}
      </ul>
      <div class="inspector-tags">
        ${node.tags.map((t) => `<span class="chip chip-accent">${escapeHtml(t)}</span>`).join('')}
      </div>
    `;
  };
  if (document.startViewTransition && !prefersReducedMotion()) {
    document.startViewTransition(render);
  } else {
    render();
  }
}

if (pipelineNodesWrap) {
  pipelineNodesWrap.innerHTML = PIPELINE_NODES.map(
    (n, i) => `
    <button type="button" class="pipeline-node" data-node-id="${n.id}" aria-pressed="${i === 0}">
      <span class="pipeline-node-id">${escapeHtml(n.code)}</span>
      <span class="pipeline-node-name">${escapeHtml(n.name)}</span>
      <span class="pipeline-node-sub">${escapeHtml(n.sub)}</span>
    </button>`,
  ).join('');
  pipelineNodesWrap.addEventListener('click', (e) => {
    const btn = e.target.closest('.pipeline-node');
    if (btn) selectPipelineNode(btn.dataset.nodeId);
  });
  selectPipelineNode(PIPELINE_NODES[0].id);
}

// Case Studies Bento Grid (featured project promoted to flagship spotlight card)
const systemsSec = document.getElementById('systems');
const caseGrid = document.getElementById('case-grid');
if (caseGrid) {
  const remaining = CASE_STUDIES.filter((cs) => !cs.featured);
  caseGrid.innerHTML = remaining
    .map(
      (cs) => `
    <button type="button" class="glass-card case-card ${
      remaining.length === 3 ? 'case-card--third' : cs.span === 'wide' ? 'case-card--wide' : 'case-card--narrow'
    } scroll-reveal" data-case-id="${cs.id}">
      <div class="case-top">
        <span class="chip chip-accent">${escapeHtml(cs.org)}</span>
        <span class="case-metric">${escapeHtml(cs.metric)}</span>
      </div>
      <h3 class="case-title">${escapeHtml(cs.title)}</h3>
      <p class="case-summary">${escapeHtml(cs.summary)}</p>
      <div class="case-footer">
        <div class="case-tags">
          ${cs.tags.slice(0, 3).map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join('')}
        </div>
        <span class="case-cta">
          Inspect
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
            <path d="M7 17L17 7M7 7h10v10"/>
          </svg>
        </span>
      </div>
    </button>`,
    )
    .join('');
}
systemsSec?.addEventListener('click', (e) => {
  const card = e.target.closest('[data-case-id]');
  if (card) openCaseDrawer(card.dataset.caseId);
});

// Case Study Native <dialog> Drawer
const caseDialog = document.getElementById('case-drawer');
const caseDrawerBody = document.getElementById('case-drawer-body');

function openCaseDrawer(caseId) {
  const cs = CASE_STUDIES.find((c) => c.id === caseId);
  if (!cs || !caseDialog || !caseDrawerBody) return;
  caseDrawerBody.innerHTML = `
    <div class="drawer-header">
      <div>
        <span class="chip chip-accent">${escapeHtml(cs.org)} · ${escapeHtml(cs.category)}</span>
        <h2 id="case-drawer-title" class="drawer-title">${escapeHtml(cs.title)}</h2>
      </div>
      <button type="button" class="icon-btn" data-close-drawer aria-label="Close case study">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M18 6L6 18M6 6l12 12"/>
        </svg>
      </button>
    </div>
    <p class="drawer-metric-banner">${escapeHtml(cs.metric)}</p>
    <div class="drawer-block">
      <h3>Problem</h3>
      <p>${escapeHtml(cs.problem)}</p>
    </div>
    <div class="drawer-block">
      <h3>Architecture &amp; Decisions</h3>
      <ul>${cs.architecture.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
    </div>
    <div class="drawer-block">
      <h3>Engineering Execution</h3>
      <p>${escapeHtml(cs.engineering)}</p>
    </div>
    <div class="drawer-block">
      <h3>Measured Impact</h3>
      <ul>${cs.impact.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
    </div>
    <div class="drawer-block">
      <h3>Stack</h3>
      <div class="case-tags">${cs.tags.map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join('')}</div>
    </div>
  `;
  caseDrawerBody.querySelector('[data-close-drawer]')?.addEventListener('click', () => {
    closeTopLayer(caseDialog);
  });
  caseDialog.showModal();
}

caseDialog?.addEventListener('cancel', (e) => {
  e.preventDefault();
  closeTopLayer(caseDialog);
});
caseDialog?.addEventListener('click', (e) => {
  if (e.target === caseDialog) closeTopLayer(caseDialog);
});

// Experience Timeline (top 2 major roles open; older entries collapsible to cut clutter)
const timelineList = document.getElementById('timeline-list');
if (timelineList) {
  timelineList.innerHTML = EXPERIENCE.map((exp, idx) => {
    const openByDefault = idx === 0 || exp.id === 'ms-fte';
    return `
      <article class="glass-card timeline-item scroll-reveal">
        <span class="timeline-node ${exp.current ? 'timeline-node--current' : ''}" aria-hidden="true"></span>
        <div class="timeline-head">
          <h3 class="timeline-role">${escapeHtml(exp.role)}</h3>
          <span class="timeline-period">${escapeHtml(exp.period)}</span>
        </div>
        <div class="timeline-org">
          <span>${escapeHtml(exp.org)}</span>
          <span class="chip">${escapeHtml(exp.location)}</span>
        </div>
        ${
          exp.award
            ? `<p class="award-callout">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <circle cx="12" cy="8" r="6"/><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/>
                </svg>
                ${escapeHtml(exp.award)}
              </p>`
            : ''
        }
        <p class="timeline-summary">${escapeHtml(exp.summary)}</p>
        <div id="exp-panel-${exp.id}" class="exp-details-panel ${openByDefault ? 'is-open' : ''}">
          <ul class="timeline-highlights">
            ${exp.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
          </ul>
        </div>
        <div class="timeline-foot">
          <div class="timeline-tags">
            ${exp.tags.slice(0, 4).map((t) => `<span class="chip">${escapeHtml(t)}</span>`).join('')}
          </div>
          <button type="button" class="expand-btn" data-exp-toggle="exp-panel-${exp.id}" aria-expanded="${openByDefault}" aria-controls="exp-panel-${exp.id}">
            ${openByDefault ? 'Hide details' : 'Show details'}
          </button>
        </div>
      </article>`;
  }).join('');

  timelineList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-exp-toggle]');
    if (!btn) return;
    const panel = document.getElementById(btn.dataset.expToggle);
    if (!panel) return;
    const open = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!open));
    btn.textContent = open ? 'Show details' : 'Hide details';
    panel.classList.toggle('is-open', !open);
  });
}

// Skill Matrix with Smooth View Transitions
const skillFilterBar = document.getElementById('skill-filters');
const skillsGrid = document.getElementById('skills-grid');

function filterSkills(categoryId) {
  skillFilterBar?.querySelectorAll('.filter-pill').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.catId === categoryId));
  });
  const apply = () => {
    skillsGrid?.querySelectorAll('.skill-card').forEach((card) => {
      const match = categoryId === 'all' || card.dataset.category === categoryId;
      card.hidden = !match;
    });
  };
  if (document.startViewTransition && !prefersReducedMotion()) {
    document.startViewTransition(apply);
  } else {
    apply();
  }
}

if (skillFilterBar && skillsGrid) {
  skillFilterBar.innerHTML = SKILL_CATEGORIES.map(
    (c, i) => `
    <button type="button" class="filter-pill" data-cat-id="${c.id}" aria-pressed="${i === 0}">
      ${escapeHtml(c.label)}
    </button>`,
  ).join('');

  skillsGrid.innerHTML = SKILLS.map(
    (s) => `
    <article class="glass-card skill-card" data-category="${s.category}" style="view-transition-name: skill-${s.id};">
      <div class="skill-card-head">
        <h3 class="skill-card-label">${escapeHtml(s.label)}</h3>
        <span class="skill-card-count">${s.items.length}</span>
      </div>
      <div class="skill-items">
        ${s.items.map((item) => `<span class="chip">${escapeHtml(item)}</span>`).join('')}
      </div>
    </article>`,
  ).join('');

  skillFilterBar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat-id]');
    if (btn) filterSkills(btn.dataset.catId);
  });
}

// Anthropic Claude Academy Certifications
const certsGrid = document.getElementById('certs-grid');
if (certsGrid) {
  certsGrid.innerHTML = CERTIFICATIONS.map((c) => {
    const shortId = `${c.credentialId.slice(0, 8)}…${c.credentialId.slice(-6)}`;
    const moreChip = c.moreCount ? `<span class="chip">+${c.moreCount} more</span>` : '';
    return `
    <article class="glass-card cert-card">
      <div class="cert-top">
        <span class="cert-badge" aria-hidden="true">A\\</span>
        <span class="cert-meta mono">${escapeHtml(c.issuer)} · ${escapeHtml(c.issued)}</span>
      </div>
      <h4 class="cert-title">${escapeHtml(c.title)}</h4>
      <div class="cert-skills">
        ${c.skills.map((sk) => `<span class="chip chip-accent">${escapeHtml(sk)}</span>`).join('')}
        ${moreChip}
      </div>
      <p class="cert-id mono" title="${escapeHtml(c.credentialId)}">ID · ${escapeHtml(shortId)}</p>
    </article>`;
  }).join('');
}

/* ---------- Hero Portrait / Live Orbital Topology Switcher ---------- */
const stageTabs = document.querySelectorAll('.stage-tab');
const portraitPanel = document.getElementById('stage-portrait');
const topologyPanel = document.getElementById('stage-topology');

stageTabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.stage;
    stageTabs.forEach((t) => t.setAttribute('aria-pressed', String(t === tab)));
    const swap = () => {
      if (portraitPanel) portraitPanel.hidden = target !== 'portrait';
      if (topologyPanel) topologyPanel.hidden = target !== 'topology';
    };
    if (document.startViewTransition && !prefersReducedMotion()) {
      document.startViewTransition(swap);
    } else {
      swap();
    }
  });
});

/* ---------- Glitch-Free Scroll Reveals (Smooth IntersectionObserver) ---------- */
if (!prefersReducedMotion()) {
  document.documentElement.classList.add('js-motion');
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -20px 0px' },
  );
  document.querySelectorAll('.scroll-reveal').forEach((el) => revealObserver.observe(el));
}

/* ---------- Scroll Progress Rail Fallback ---------- */
if (!window.CSS?.supports?.('animation-timeline', 'scroll()') && !prefersReducedMotion()) {
  const rail = document.querySelector('.scroll-progress-rail');
  if (rail) {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      rail.style.transform = `scaleX(${pct})`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
}

/* ---------- Deterministic Scroll Spy & Sliding Nav Pill ---------- */
const navList = document.querySelector('.nav-list');
const navPill = document.querySelector('.nav-active-pill');
const desktopNavLinks = Array.from(document.querySelectorAll('.nav-link'));
const mobileNavLinks = Array.from(document.querySelectorAll('.mobile-dock a'));
const sections = ['systems', 'lab', 'experience', 'skills', 'contact', 'arcade', 'sound', 'photography']
  .map((id) => document.getElementById(id))
  .filter(Boolean);

function mapSectionToNav(id) {
  if (id === 'sound' || id === 'photography') return 'arcade';
  return id;
}

function movePillTo(activeLink) {
  if (!navPill || !navList) return;
  if (!activeLink) {
    navPill.style.opacity = '0';
    return;
  }
  const listRect = navList.getBoundingClientRect();
  const linkRect = activeLink.getBoundingClientRect();
  navPill.style.width = `${linkRect.width}px`;
  navPill.style.transform = `translate3d(${linkRect.left - listRect.left}px, 0, 0)`;
  navPill.style.opacity = '1';
}

function setActiveSection(id) {
  const navId = mapSectionToNav(id);
  let matchedDesktop = null;
  desktopNavLinks.forEach((a) => {
    const active = navId && a.getAttribute('href') === `#${navId}`;
    if (active) {
      a.setAttribute('aria-current', 'true');
      matchedDesktop = a;
    } else {
      a.removeAttribute('aria-current');
    }
  });
  mobileNavLinks.forEach((a) => {
    if (navId && a.getAttribute('href') === `#${navId}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  });
  movePillTo(matchedDesktop && !matchedDesktop.classList.contains('nav-link--after-hours') ? matchedDesktop : null);
}

function updateScrollSpy() {
  if (!sections.length) return;
  const pivot = window.innerHeight * 0.36;
  const firstTop = sections[0].getBoundingClientRect().top;
  if (firstTop > pivot + 80) {
    setActiveSection('');
    return;
  }
  let current = '';
  for (const sec of sections) {
    if (sec.getBoundingClientRect().top <= pivot) {
      current = sec.id;
    }
  }
  const atBottom =
    Math.ceil(window.scrollY + window.innerHeight) >=
    document.documentElement.scrollHeight - 24;
  if (atBottom) current = sections[sections.length - 1].id;
  setActiveSection(current);
}

let spyRaf = null;
window.addEventListener(
  'scroll',
  () => {
    if (spyRaf) return;
    spyRaf = requestAnimationFrame(() => {
      updateScrollSpy();
      spyRaf = null;
    });
  },
  { passive: true },
);
window.addEventListener('resize', updateScrollSpy, { passive: true });
updateScrollSpy();

/* ---------- ⌘K / Ctrl+K Command Palette ---------- */
const cmdDialog = document.getElementById('cmd-dialog');
const cmdInput = document.getElementById('cmd-input');
const cmdList = document.getElementById('cmd-list');
const cmdOpenBtn = document.getElementById('cmd-open-btn');
const cmdCloseBtn = document.getElementById('cmd-close-btn');

const COMMANDS = [
  { label: 'Go to Architecture & Systems', group: 'Navigate', run: () => jumpTo('#systems') },
  { label: 'Go to Coding (GitHub Contributions)', group: 'Navigate', run: () => jumpTo('#lab') },
  { label: 'Go to Experience Timeline', group: 'Navigate', run: () => jumpTo('#experience') },
  { label: 'Go to Skills Matrix', group: 'Navigate', run: () => jumpTo('#skills') },
  { label: 'Go to Contact', group: 'Navigate', run: () => jumpTo('#contact') },
  { label: 'Go to After Hours (Positive Vibes Sound Deck)', group: 'After Hours', run: () => jumpTo('#sound') },
  { label: 'Play Orbital Pac-Man', group: 'Arcade', run: () => { switchArcadeTab('pac'); jumpTo('#arcade'); } },
  { label: 'Play Apogee (Galaxy Space Shooter)', group: 'Arcade', run: () => { switchArcadeTab('apogee'); jumpTo('#arcade'); } },
  { label: 'Play Prism (Orbital Brick Breaker)', group: 'Arcade', run: () => { switchArcadeTab('prism'); jumpTo('#arcade'); } },
  { label: 'Play Air Hockey (vs AI / 2P Split)', group: 'Arcade', run: () => { switchArcadeTab('hockey'); jumpTo('#arcade'); } },
  ...CASE_STUDIES.map((cs) => ({
    label: `Open Case Study: ${cs.title}`,
    group: 'Systems',
    run: () => openCaseDrawer(cs.id),
  })),
  { label: 'Replay Space Warp Intro', group: 'Experience', run: () => { if (motionPaused) setMotionPaused(false, false); space.playIntro({ force: true, fromGesture: true }); } },
  { label: 'Copy Email Address', group: 'Action', run: () => copyText(PROFILE.email, `Copied ${PROFILE.email}`) },
  { label: 'Open Resume', group: 'Links', run: () => window.open(PROFILE.resume, '_blank', 'noopener') },
  { label: 'Open GitHub Profile', group: 'Links', run: () => window.open(PROFILE.github, '_blank', 'noopener') },
  { label: 'Open LinkedIn Profile', group: 'Links', run: () => window.open(PROFILE.linkedin, '_blank', 'noopener') },
  { label: 'Theme: Deep Space Dark', group: 'Appearance', run: () => applyTheme('dark', true) },
  { label: 'Theme: Daylight Light', group: 'Appearance', run: () => applyTheme('light', true) },
  { label: 'Theme: Follow System', group: 'Appearance', run: () => applyTheme('system', true) },
  { label: 'Toggle Ambient Motion', group: 'Accessibility', run: () => setMotionPaused(!motionPaused, true) },
];

function jumpTo(selector) {
  document.querySelector(selector)?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

let activeCmdIndex = 0;
let filteredCommands = COMMANDS;

function renderCommands(query = '') {
  if (!cmdList) return;
  const q = query.trim().toLowerCase();
  filteredCommands = q
    ? COMMANDS.filter(
        (c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q),
      )
    : COMMANDS;
  activeCmdIndex = 0;

  if (filteredCommands.length === 0) {
    cmdList.innerHTML = `<li class="cmd-empty">No matching actions for “${escapeHtml(query)}”</li>`;
    return;
  }

  cmdList.innerHTML = filteredCommands
    .map(
      (c, i) => `
      <li>
        <button type="button" class="cmd-item-btn ${i === 0 ? 'is-active' : ''}" data-cmd-idx="${i}">
          <span>${escapeHtml(c.label)}</span>
          <span class="cmd-item-group">${escapeHtml(c.group)}</span>
        </button>
      </li>`,
    )
    .join('');
}

function updateActiveCmd(index) {
  const btns = cmdList?.querySelectorAll('.cmd-item-btn');
  if (!btns || !btns.length) return;
  activeCmdIndex = (index + btns.length) % btns.length;
  btns.forEach((b, i) => b.classList.toggle('is-active', i === activeCmdIndex));
  btns[activeCmdIndex].scrollIntoView({ block: 'nearest' });
}

function openPalette() {
  if (!cmdDialog) return;
  if (cmdInput) cmdInput.value = '';
  renderCommands('');
  cmdDialog.showModal();
  cmdInput?.focus();
}

function runCommandAt(idx) {
  const cmd = filteredCommands[idx];
  if (!cmd) return;
  closeTopLayer(cmdDialog).then(() => cmd.run());
}

cmdOpenBtn?.addEventListener('click', openPalette);
cmdCloseBtn?.addEventListener('click', () => closeTopLayer(cmdDialog));
cmdDialog?.addEventListener('cancel', (e) => {
  e.preventDefault();
  closeTopLayer(cmdDialog);
});
cmdDialog?.addEventListener('click', (e) => {
  if (e.target === cmdDialog) closeTopLayer(cmdDialog);
});
cmdInput?.addEventListener('input', () => renderCommands(cmdInput.value));
cmdInput?.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    updateActiveCmd(activeCmdIndex + 1);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    updateActiveCmd(activeCmdIndex - 1);
  } else if (e.key === 'Enter') {
    e.preventDefault();
    runCommandAt(activeCmdIndex);
  }
});
cmdList?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-cmd-idx]');
  if (btn) runCommandAt(Number(btn.dataset.cmdIdx));
});

document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (cmdDialog?.open) closeTopLayer(cmdDialog);
    else openPalette();
  }
});

// Back to top button
document.getElementById('back-to-top')?.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
});

// Safely initialize secondary widgets so a browser quirk in one widget never blocks the intro
function safeInit(name, fn) {
  try {
    return fn();
  } catch (err) {
    console.warn(`[portfolio] ${name} init skipped:`, err);
    return null;
  }
}

const scrolly = safeInit('scrolly', () => createScrollyEngine());
safeInit('triageFlow', () => initTriageFlow());
safeInit('githubHeatmap', () => initGithubHeatmap());
safeInit('musicPlayer', () => initMusicPlayer());
safeInit('photography', () => initPhotographyCarousel());
safeInit('pacman', () => initPacman());
const cursorBuddy = safeInit('cursorBuddy', () => initCursorBuddy());
const apogee = safeInit('apogee', () => initApogee());
const prism = safeInit('prism', () => initPrism());
const hockey = safeInit('hockey', () => initHockey());

// Accessible Arcade Tab Switcher (Orbital Pac-Man | Apogee | Prism | Air Hockey)
const arcadeTabBtns = Array.from(document.querySelectorAll('[data-arcade-tab]'));
const arcadePanelPac = document.getElementById('arcade-panel-pac');
const arcadePanelApogee = document.getElementById('arcade-panel-apogee');
const arcadePanelPrism = document.getElementById('arcade-panel-prism');
const arcadePanelHockey = document.getElementById('arcade-panel-hockey');

function switchArcadeTab(tabId) {
  arcadeTabBtns.forEach((btn) => {
    btn.setAttribute('aria-selected', String(btn.dataset.arcadeTab === tabId));
  });
  if (arcadePanelPac) arcadePanelPac.hidden = tabId !== 'pac';
  if (arcadePanelApogee) arcadePanelApogee.hidden = tabId !== 'apogee';
  if (arcadePanelPrism) arcadePanelPrism.hidden = tabId !== 'prism';
  if (arcadePanelHockey) arcadePanelHockey.hidden = tabId !== 'hockey';
  apogee?.setActive(tabId === 'apogee');
  prism?.setActive(tabId === 'prism');
  hockey?.setActive(tabId === 'hockey');
}

arcadeTabBtns.forEach((btn) => {
  btn.addEventListener('click', () => switchArcadeTab(btn.dataset.arcadeTab));
});

// Launch cinematic warp intro (runs on every load, calm variant under reduced motion, replayable anytime!)
space.playIntro({ force: false });
