/* ==========================================================================
   Intro Audio Engine (assets/audio/intro.mp3)
   - Plays the trimmed 8.35s orchestral intro track (first 4s & last 3s cut)
   - Exposes currentTime() so visual cuts stay locked to the soundtrack
   - Smooth 0.22s head fade-in & 0.6s tail fade-out so both cuts sound seamless
   - Races autoplay play() against a 180ms timeout so blocked cold loads report
     'blocked' accurately instead of hanging or falsely showing 'Sound: On'
   - Smooth volume fade-out on Skip / Esc / Pause
   ========================================================================== */

const SOUND_PREF_KEY = 'ng_intro_sound_v2';
const INTRO_AUDIO_SRC = 'assets/audio/intro.mp3';
const BASE_VOLUME = 0.95;
const HEAD_FADE_SEC = 0.22;
const TAIL_FADE_SEC = 0.6;

export function isIntroSoundEnabled() {
  try {
    return localStorage.getItem(SOUND_PREF_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setIntroSoundEnabled(enabled) {
  try {
    localStorage.setItem(SOUND_PREF_KEY, enabled ? 'on' : 'off');
  } catch {
    /* ignore storage block */
  }
}

export function createCosmicAudio() {
  const audio = new Audio(INTRO_AUDIO_SRC);
  audio.preload = 'auto';
  audio.volume = BASE_VOLUME;

  let state = isIntroSoundEnabled() ? 'idle' : 'off';
  let fadeRaf = null;

  function cancelFade() {
    if (fadeRaf) {
      cancelAnimationFrame(fadeRaf);
      fadeRaf = null;
    }
  }

  function setTailFade(elapsedSec, totalSec) {
    if (fadeRaf || audio.paused || audio.ended) return;
    const remaining = totalSec - elapsedSec;
    if (elapsedSec < HEAD_FADE_SEC) {
      // Soft head fade-in so trimming the first 4s starts cleanly without a click
      const k = Math.max(0.12, elapsedSec / HEAD_FADE_SEC);
      audio.volume = BASE_VOLUME * Math.min(1, k);
    } else if (remaining <= TAIL_FADE_SEC) {
      // Smooth ease-out fade-out so trimming the last 3s resolves like a studio master
      const k = Math.max(0, remaining / TAIL_FADE_SEC);
      audio.volume = BASE_VOLUME * (k * k);
    } else if (audio.volume !== BASE_VOLUME) {
      audio.volume = BASE_VOLUME;
    }
  }

  function stop({ fadeMs = 200 } = {}) {
    cancelFade();
    if (audio.paused) {
      audio.currentTime = 0;
      audio.volume = BASE_VOLUME;
      state = isIntroSoundEnabled() ? 'idle' : 'off';
      return;
    }
    const startVol = audio.volume;
    const startTime = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - startTime) / Math.max(1, fadeMs));
      audio.volume = Math.max(0, startVol * (1 - p));
      if (p < 1) {
        fadeRaf = requestAnimationFrame(step);
      } else {
        fadeRaf = null;
        audio.pause();
        audio.currentTime = 0;
        audio.volume = BASE_VOLUME;
      }
    };
    fadeRaf = requestAnimationFrame(step);
    state = isIntroSoundEnabled() ? 'idle' : 'off';
  }

  async function play({ force = false, restart = true } = {}) {
    if (!force && !isIntroSoundEnabled()) {
      state = 'off';
      return state;
    }

    cancelFade();
    audio.volume = BASE_VOLUME;
    if (restart) {
      try {
        audio.currentTime = 0;
      } catch {
        /* ignore before metadata ready */
      }
    }

    let playPromise;
    try {
      playPromise = audio.play();
    } catch {
      state = 'blocked';
      return state;
    }

    if (playPromise && typeof playPromise.then === 'function') {
      try {
        const result = await Promise.race([
          playPromise.then(() => 'ok').catch(() => 'err'),
          new Promise((resolve) => setTimeout(() => resolve('timeout'), 180)),
        ]);
        if (result !== 'ok' || audio.paused) {
          state = 'blocked';
          return state;
        }
      } catch {
        state = 'blocked';
        return state;
      }
    }

    state = audio.paused ? 'blocked' : 'playing';
    return state;
  }

  audio.addEventListener('ended', () => {
    audio.volume = BASE_VOLUME;
    state = isIntroSoundEnabled() ? 'idle' : 'off';
  });

  audio.addEventListener('playing', () => {
    state = 'playing';
  });

  return {
    play,
    stop,
    setTailFade,
    isRunning: () => !audio.paused && !audio.ended,
    getTimeSec: () => (audio.paused ? null : audio.currentTime),
    getState: () => state,
    isEnabled: isIntroSoundEnabled,
    setEnabled: setIntroSoundEnabled,
  };
}
