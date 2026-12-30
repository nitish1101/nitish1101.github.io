/* ==========================================================================
   Minimalistic Orbital Sound Deck & Corner Mini-Player — Official Spotify Embeds
   Default Track 01: Flower In A Hurricane (Justice, Tame Impala, SZA & King Gizzard)
   ========================================================================== */

export const TRACKS = [
  {
    id: 'flower-in-a-hurricane',
    title: 'Flower In A Hurricane',
    artist: 'Justice, Tame Impala, SZA & King Gizzard',
    group: 'chill',
    album: 'GTAVI: Original Score',
    spotifyId: '4HCOHRCSQelz2GPX8iTamO',
  },
  {
    id: 'i-aint-worried',
    title: "I Ain't Worried",
    artist: 'OneRepublic',
    group: 'onerepublic',
    album: 'Top Gun: Maverick',
    spotifyId: '4h9wh7iOZ0GGn8QVp4RAOB',
  },
  {
    id: 'counting-stars',
    title: 'Counting Stars',
    artist: 'OneRepublic',
    group: 'onerepublic',
    album: 'Native',
    spotifyId: '2tpWsVSb9UEmDRxAl1zhX1',
  },
  {
    id: 'sky-full-of-stars',
    title: 'A Sky Full of Stars',
    artist: 'Coldplay',
    group: 'coldplay',
    album: 'Ghost Stories',
    spotifyId: '0FDzzruyVECATHXKHFs9eJ',
  },
  {
    id: 'sparks',
    title: 'Sparks',
    artist: 'Coldplay',
    group: 'coldplay',
    album: 'Parachutes',
    spotifyId: '7D0RhFcb3CrfPuTJ0obrod',
  },
  {
    id: 'out-of-time',
    title: 'Out of Time',
    artist: 'The Weeknd',
    group: 'weeknd',
    album: 'Dawn FM',
    spotifyId: '2SLwbpExuoBDZBpjfefCtV',
  },
  {
    id: 'blinding-lights',
    title: 'Blinding Lights',
    artist: 'The Weeknd',
    group: 'weeknd',
    album: 'After Hours',
    spotifyId: '0VjIjW4GlUZAMYd2vXMi3b',
  },
  {
    id: 'sunflower',
    title: 'Sunflower',
    artist: 'Post Malone, Swae Lee',
    group: 'chill',
    album: 'Spider-Man: Into the Spider-Verse',
    spotifyId: '0RiRZpuVRbi7oqRdSMwhQY',
  },
  {
    id: 'fireflies',
    title: 'Fireflies',
    artist: 'Owl City',
    group: 'chill',
    album: 'Ocean Eyes',
    spotifyId: '3DamFFqW32WihKkTVlwTYQ',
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

export function initMusicPlayer() {
  const filterWrap = document.getElementById('sound-filters');
  const listWrap = document.getElementById('sound-tracklist');
  const iframe = document.getElementById('spotify-embed');
  const nowTitle = document.getElementById('sound-now-title');
  const nowMeta = document.getElementById('sound-now-meta');
  const openLink = document.getElementById('sound-open-link');
  const prevBtn = document.getElementById('sound-prev');
  const nextBtn = document.getElementById('sound-next');

  // Floating corner mini-player controls
  const miniToggle = document.getElementById('mini-sound-toggle');
  const miniPanel = document.getElementById('mini-sound-panel');
  const miniClose = document.getElementById('mini-sound-close');
  const miniPrev = document.getElementById('mini-sound-prev');
  const miniNext = document.getElementById('mini-sound-next');
  const miniCount = document.getElementById('mini-sound-count');
  const miniIframe = document.getElementById('mini-spotify-embed');
  const miniTitle = document.getElementById('mini-sound-title');
  const miniFabDesktop = document.querySelector('.mini-fab-desktop');

  if (!listWrap || !iframe) return;

  let activeFilter = 'all';
  let activeTrackId = TRACKS[0].id;

  const visibleTracks = () =>
    activeFilter === 'all' ? TRACKS : TRACKS.filter((t) => t.group === activeFilter);

  function syncMiniCount() {
    if (!miniCount) return;
    const items = visibleTracks();
    const idx = Math.max(0, items.findIndex((t) => t.id === activeTrackId));
    miniCount.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
  }

  function renderList() {
    const items = visibleTracks();
    syncMiniCount();
    listWrap.innerHTML = items
      .map((t, idx) => {
        const isCurrent = t.id === activeTrackId;
        return `
        <button type="button" class="track-item" data-track-id="${t.id}" aria-pressed="${isCurrent}">
          <span class="track-index">${String(idx + 1).padStart(2, '0')}</span>
          <span class="track-main">
            <span class="track-title">${escapeHtml(t.title)}</span>
            <span class="track-artist">${escapeHtml(t.artist)}</span>
          </span>
          <span class="track-indicator" aria-hidden="true">${isCurrent ? '♪' : '▸'}</span>
        </button>`;
      })
      .join('');
  }

  function selectTrack(trackId, updateIframe = true) {
    const track = TRACKS.find((t) => t.id === trackId) || TRACKS[0];
    activeTrackId = track.id;

    if (nowTitle) nowTitle.textContent = track.title;
    if (nowMeta) nowMeta.textContent = `${track.artist} · ${track.album}`;
    if (miniTitle) miniTitle.textContent = `● ${track.title}`;
    if (miniFabDesktop) miniFabDesktop.textContent = `♫ ${track.title}`;
    if (openLink) openLink.href = `https://open.spotify.com/track/${track.spotifyId}`;

    if (updateIframe) {
      iframe.src = `https://open.spotify.com/embed/track/${track.spotifyId}?utm_source=generator&theme=0`;
      iframe.title = `${track.title} by ${track.artist} on Spotify`;
    }
    if (miniIframe && miniPanel && !miniPanel.hidden) {
      miniIframe.src = `https://open.spotify.com/embed/track/${track.spotifyId}?utm_source=generator&theme=0`;
      miniIframe.title = `${track.title} by ${track.artist} on Spotify`;
    }
    renderList();
  }

  function stepTrack(delta) {
    const items = visibleTracks();
    if (!items.length) return;
    const idx = Math.max(0, items.findIndex((t) => t.id === activeTrackId));
    const next = items[(idx + delta + items.length) % items.length];
    selectTrack(next.id, true);
  }

  const soundSec = document.getElementById('sound');
  const arcadeSec = document.getElementById('arcade');
  const miniWrap = document.getElementById('mini-sound-widget');
  const miniVisibility = { sound: false, arcade: false };

  function syncMiniVisibility() {
    if (!miniWrap) return;
    const panelOpen = Boolean(miniPanel && !miniPanel.hidden);
    miniWrap.classList.toggle('is-dimmed', miniVisibility.sound && !panelOpen);
    miniWrap.classList.toggle('is-arcade-hidden', miniVisibility.arcade && !panelOpen);
  }

  function setMiniOpen(open) {
    if (!miniPanel || !miniToggle) return;
    miniPanel.hidden = !open;
    miniToggle.setAttribute('aria-expanded', String(open));
    if (open && miniIframe) {
      const track = TRACKS.find((t) => t.id === activeTrackId) || TRACKS[0];
      const url = `https://open.spotify.com/embed/track/${track.spotifyId}?utm_source=generator&theme=0`;
      if (miniIframe.getAttribute('src') !== url) {
        miniIframe.src = url;
        miniIframe.title = `${track.title} by ${track.artist} on Spotify`;
      }
    }
    syncMiniVisibility();
  }

  miniToggle?.addEventListener('click', () => {
    setMiniOpen(Boolean(miniPanel?.hidden));
  });
  miniClose?.addEventListener('click', () => {
    setMiniOpen(false);
    // Clear src on close so audio stops cleanly if user closes mini-player
    if (miniIframe) miniIframe.removeAttribute('src');
  });

  // Auto-dim the floating mini-toggle inside #sound and hide it while playing #arcade
  if (miniWrap && (soundSec || arcadeSec)) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === soundSec) miniVisibility.sound = entry.isIntersecting;
          if (entry.target === arcadeSec) miniVisibility.arcade = entry.isIntersecting;
        }
        syncMiniVisibility();
      },
      { threshold: 0.15 },
    );
    if (soundSec) io.observe(soundSec);
    if (arcadeSec) io.observe(arcadeSec);
  }

  filterWrap?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sound-filter]');
    if (!btn) return;
    activeFilter = btn.dataset.soundFilter;
    filterWrap.querySelectorAll('[data-sound-filter]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b === btn));
    });
    const items = visibleTracks();
    if (!items.some((t) => t.id === activeTrackId) && items[0]) {
      selectTrack(items[0].id, true);
    } else {
      renderList();
    }
  });

  listWrap.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-track-id]');
    if (btn) selectTrack(btn.dataset.trackId, true);
  });

  prevBtn?.addEventListener('click', () => stepTrack(-1));
  nextBtn?.addEventListener('click', () => stepTrack(1));
  miniPrev?.addEventListener('click', () => stepTrack(-1));
  miniNext?.addEventListener('click', () => stepTrack(1));

  const initial = TRACKS[0];
  const expectedSrc = `https://open.spotify.com/embed/track/${initial.spotifyId}?utm_source=generator&theme=0`;
  selectTrack(initial.id, iframe.getAttribute('src') !== expectedSrc);
}
