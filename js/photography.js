/* ==========================================================================
   After Hours · Aesthetic Photography Carousel (#photography)
   - Smooth orbital peek-carousel transitions (transform + opacity only)
   - Touch swipe, arrow buttons, dot/pill scrubber, keyboard navigation
   - Native <dialog> lightbox ready for real images
   - Ends with a dedicated Instagram outro slide for @_nitishhgupta
   ========================================================================== */

export const INSTAGRAM_HANDLE = '_nitishhgupta';
export const INSTAGRAM_URL = 'https://www.instagram.com/_nitishhgupta/';

// Drop your photos into assets/img/photography/ and set `src` below.
// Leaving `src: ''` renders a tasteful darkroom placeholder frame (never fake stock images).
export const PHOTO_SLOTS = [
  {
    src: 'assets/img/photography/shot-01.webp',
    tone: 'twilight',
    frame: '01',
    title: 'Stillness at Blue Hour',
    caption: 'Lotus pond & silhouette under dusk clouds',
    meta: 'FRAME 01',
  },
  {
    src: 'assets/img/photography/shot-02.webp',
    tone: 'horizon',
    frame: '02',
    title: 'Bangkok After Dark',
    caption: 'Sukhumvit traffic & neon glow near Terminal 21',
    meta: 'FRAME 02',
  },
  {
    src: 'assets/img/photography/shot-03.webp',
    tone: 'solstice',
    frame: '03',
    title: 'By the Pine Lake',
    caption: 'Quiet lakeside pause framed through the trunks',
    meta: 'FRAME 03',
  },
  {
    src: 'assets/img/photography/shot-04.webp',
    tone: 'cobalt',
    frame: '04',
    title: 'Mist Over the Tea Hills',
    caption: 'Tall slender trees rising out of emerald rows',
    meta: 'FRAME 04',
  },
];

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function initPhotographyCarousel() {
  const root = document.getElementById('photo-carousel');
  if (!root) return;

  const track = root.querySelector('.photo-track');
  const dotsWrap = root.querySelector('.photo-dots');
  const counterEl = document.getElementById('photo-counter');
  const prevBtn = document.getElementById('photo-prev');
  const nextBtn = document.getElementById('photo-next');
  const viewport = root.querySelector('.photo-viewport');
  const lightbox = document.getElementById('photo-lightbox');
  const lbImg = document.getElementById('photo-lb-img');
  const lbCaption = document.getElementById('photo-lb-caption');
  const lbClose = document.getElementById('photo-lb-close');

  if (!track || !viewport) return;

  const slidesHtml = PHOTO_SLOTS.map((p, i) => {
    const hasImg = Boolean(p.src);
    return `
      <div class="photo-slide" data-slide-idx="${i}" role="group" aria-roledescription="slide" aria-label="Frame ${p.frame}: ${escapeHtml(p.title)}">
        <div class="photo-frame photo-frame--${p.tone}${hasImg ? ' has-image' : ''}" ${hasImg ? `data-lightbox-idx="${i}" tabindex="0" role="button" aria-label="Open ${escapeHtml(p.title)} full size"` : ''}>
          ${
            hasImg
              ? `<img src="${escapeHtml(p.src)}" alt="${escapeHtml(p.title)}" loading="lazy" decoding="async" />`
              : `<div class="photo-aperture" aria-hidden="true">
                  <span class="photo-corner photo-corner--tl"></span>
                  <span class="photo-corner photo-corner--tr"></span>
                  <span class="photo-corner photo-corner--bl"></span>
                  <span class="photo-corner photo-corner--br"></span>
                  <span class="photo-reticle"></span>
                  <span class="photo-frame-code mono">${escapeHtml(p.meta)}</span>
                </div>`
          }
          <div class="photo-vignette" aria-hidden="true"></div>
          <div class="photo-caption">
            <span class="photo-index mono">FRAME ${escapeHtml(p.frame)}</span>
            <h3 class="photo-title">${escapeHtml(p.title)}</h3>
            <p class="photo-sub">${escapeHtml(p.caption)}</p>
          </div>
        </div>
      </div>`;
  }).join('');

  const igSlideIdx = PHOTO_SLOTS.length;
  const igSlideHtml = `
    <div class="photo-slide photo-slide--ig" data-slide-idx="${igSlideIdx}" role="group" aria-roledescription="slide" aria-label="Follow @${INSTAGRAM_HANDLE} on Instagram">
      <div class="photo-frame photo-frame--ig">
        <div class="photo-ig-inner">
          <div class="photo-ig-ring" aria-hidden="true">
            <div class="photo-ig-icon">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="5"/>
                <circle cx="12" cy="12" r="4"/>
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>
              </svg>
            </div>
          </div>
          <p class="photo-ig-eyebrow mono">End of Roll · More Frames</p>
          <h3 class="photo-ig-handle">@${INSTAGRAM_HANDLE}</h3>
          <p class="photo-ig-desc">
            See the full visual feed, stories, and latest photography shots on Instagram.
          </p>
          <a class="btn btn-primary photo-ig-btn" href="${INSTAGRAM_URL}" target="_blank" rel="noopener">
            Follow @${INSTAGRAM_HANDLE} ↗
          </a>
        </div>
      </div>
    </div>`;

  track.innerHTML = slidesHtml + igSlideHtml;

  const slides = Array.from(track.querySelectorAll('.photo-slide'));
  const total = slides.length;
  let activeIdx = 0;

  if (dotsWrap) {
    dotsWrap.innerHTML = slides
      .map((_, i) => {
        const isIg = i === igSlideIdx;
        const label = isIg ? `Go to Instagram slide (@${INSTAGRAM_HANDLE})` : `Go to frame ${i + 1}`;
        return `<button type="button" class="photo-dot${isIg ? ' photo-dot--ig' : ''}" data-dot-idx="${i}" aria-label="${label}" aria-pressed="${i === 0}"></button>`;
      })
      .join('');
  }

  function updateCarousel(nextIdx, animate = true) {
    activeIdx = Math.max(0, Math.min(total - 1, nextIdx));
    track.classList.toggle('is-dragging', !animate);

    // Center the active slide precisely within the viewport (smooth peek on desktop & mobile)
    const activeSlide = slides[activeIdx];
    const vpWidth = viewport.clientWidth;
    const slideOffset = activeSlide.offsetLeft;
    const slideWidth = activeSlide.offsetWidth;
    const tx = vpWidth / 2 - (slideOffset + slideWidth / 2);
    track.style.transform = `translate3d(${tx.toFixed(1)}px, 0, 0)`;

    slides.forEach((s, i) => {
      s.classList.toggle('is-active', i === activeIdx);
      s.setAttribute('aria-hidden', String(i !== activeIdx));
    });

    dotsWrap?.querySelectorAll('.photo-dot').forEach((d, i) => {
      d.setAttribute('aria-pressed', String(i === activeIdx));
    });

    if (counterEl) {
      counterEl.textContent =
        activeIdx === igSlideIdx
          ? `IG · @${INSTAGRAM_HANDLE}`
          : `${String(activeIdx + 1).padStart(2, '0')} / ${String(PHOTO_SLOTS.length).padStart(2, '0')}`;
    }

    if (prevBtn) prevBtn.disabled = activeIdx === 0;
    if (nextBtn) nextBtn.disabled = activeIdx === total - 1;
  }

  prevBtn?.addEventListener('click', () => updateCarousel(activeIdx - 1));
  nextBtn?.addEventListener('click', () => updateCarousel(activeIdx + 1));

  dotsWrap?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-dot-idx]');
    if (btn) updateCarousel(Number(btn.dataset.dotIdx));
  });

  // Keyboard arrow navigation when focus is inside carousel
  root.addEventListener('keydown', (e) => {
    if (lightbox?.open) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      updateCarousel(activeIdx + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      updateCarousel(activeIdx - 1);
    }
  });

  // Smooth touch swipe / drag gesture support
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let startTx = 0;
  let deltaX = 0;
  let lockedAxis = '';

  const currentTx = () => {
    const activeSlide = slides[activeIdx];
    return viewport.clientWidth / 2 - (activeSlide.offsetLeft + activeSlide.offsetWidth / 2);
  };

  viewport.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      dragging = true;
      lockedAxis = '';
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      startTx = currentTx();
      deltaX = 0;
    },
    { passive: true },
  );

  viewport.addEventListener(
    'touchmove',
    (e) => {
      if (!dragging || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;
      if (!lockedAxis) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        lockedAxis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      }
      if (lockedAxis !== 'x') return;
      e.preventDefault();
      deltaX = dx;
      track.classList.add('is-dragging');
      // Soft rubber-band resistance past ends
      const resist = (activeIdx === 0 && dx > 0) || (activeIdx === total - 1 && dx < 0) ? 0.3 : 1;
      track.style.transform = `translate3d(${(startTx + dx * resist).toFixed(1)}px, 0, 0)`;
    },
    { passive: false },
  );

  const finishDrag = () => {
    if (!dragging) return;
    dragging = false;
    if (lockedAxis === 'x' && Math.abs(deltaX) > 48) {
      updateCarousel(activeIdx + (deltaX < 0 ? 1 : -1), true);
    } else {
      updateCarousel(activeIdx, true);
    }
    deltaX = 0;
    lockedAxis = '';
  };

  viewport.addEventListener('touchend', finishDrag, { passive: true });
  viewport.addEventListener('touchcancel', finishDrag, { passive: true });

  // Clicking a side peek slide smoothly glides straight to it; clicking active photo opens lightbox
  track.addEventListener('click', (e) => {
    const slide = e.target.closest('.photo-slide');
    if (!slide) return;
    const idx = Number(slide.dataset.slideIdx);
    if (idx !== activeIdx) {
      if (!e.target.closest('a')) {
        e.preventDefault();
        updateCarousel(idx);
      }
      return;
    }
    const lbTarget = e.target.closest('[data-lightbox-idx]');
    if (lbTarget && lightbox && lbImg && lbCaption) {
      const shot = PHOTO_SLOTS[Number(lbTarget.dataset.lightboxIdx)];
      if (!shot?.src) return;
      lbImg.src = shot.src;
      lbImg.alt = shot.title;
      lbCaption.textContent = `${shot.title}${shot.caption ? ` — ${shot.caption}` : ''}`;
      lightbox.showModal();
    }
  });

  lbClose?.addEventListener('click', () => lightbox?.close());
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) lightbox.close();
  });

  window.addEventListener('resize', () => updateCarousel(activeIdx, false), { passive: true });

  // Initial layout frame
  requestAnimationFrame(() => updateCarousel(0, false));
}
