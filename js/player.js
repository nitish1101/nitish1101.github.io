/* ==========================================================================
   Minimalistic Orbital Sound Deck — Official Spotify Embeds
   Artists: ✝✝✝ (Crosses) & Coldplay (100% verified Spotify track IDs)
   ========================================================================== */

export const TRACKS = [
  {
    id: 'sensation',
    title: 'Sensation',
    artist: '✝✝✝ (Crosses)',
    group: 'crosses',
    album: 'PERMANENT.RADIANT',
    spotifyId: '6G0VtsWmC9sVtonNOc5Moc',
  },
  {
    id: 'bitches-brew',
    title: 'Bitches Brew',
    artist: '✝✝✝ (Crosses)',
    group: 'crosses',
    album: '†††',
    spotifyId: '4E23uX1BDdUTk9x56nEbla',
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
    id: 'clocks',
    title: 'Clocks',
    artist: 'Coldplay',
    group: 'coldplay',
    album: 'A Rush of Blood to the Head',
    spotifyId: '0BCPKOYdS2jbQ8iyB56Zns',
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
    id: 'fix-you',
    title: 'Fix You',
    artist: 'Coldplay',
    group: 'coldplay',
    album: 'X&Y',
    spotifyId: '7LVHVU3tWfcxj5aiPFEW4Q',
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

  if (!listWrap || !iframe) return;

  let activeFilter = 'all';
  let activeTrackId = TRACKS[0].id;

  const visibleTracks = () =>
    activeFilter === 'all' ? TRACKS : TRACKS.filter((t) => t.group === activeFilter);

  function renderList() {
    const items = visibleTracks();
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
    if (openLink) openLink.href = `https://open.spotify.com/track/${track.spotifyId}`;

    if (updateIframe) {
      iframe.src = `https://open.spotify.com/embed/track/${track.spotifyId}?utm_source=generator&theme=0`;
      iframe.title = `${track.title} by ${track.artist} on Spotify`;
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

  const initial = TRACKS[0];
  const expectedSrc = `https://open.spotify.com/embed/track/${initial.spotifyId}?utm_source=generator&theme=0`;
  selectTrack(initial.id, iframe.getAttribute('src') !== expectedSrc);
}
