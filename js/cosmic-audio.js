/* ==========================================================================
   Intro Audio Engine (assets/audio/intro.mp3)
   - Plays the trimmed 8.35s orchestral intro track (first 4s & last 3s cut)
   - Smooth 0.22s head fade-in & 0.6s tail fade-out so both cuts sound seamless
   - Honest state updates via onStateChange() so slow Chrome decodes flip to
     'playing' as soon as playback starts (never prematurely showing muted)
   - Never sets currentTime=0 before metadata is ready (avoids aborting Chrome's
     initial range fetch), and always tries unmuted playback first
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

export function createCosmicAudio({ onStateChange } = {}) {
  const audio = new Audio(INTRO_AUDIO_SRC);
  audio.preload = 'auto';
  audio.muted = false;
  audio.volume = BASE_VOLUME;

  let state = isIntroSoundEnabled() ? 'idle' : 'off';
  let fadeRaf = null;

  function emit(nextState) {
    if (state === nextState) return;
    state = nextState;
    onStateChange?.(nextState);
  }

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
      const k = Math.max(0.18, elapsedSec / HEAD_FADE_SEC);
      audio.volume = BASE_VOLUME * Math.min(1, k);
    } else if (remaining <= TAIL_FADE_SEC) {
      const k = Math.max(0, remaining / TAIL_FADE_SEC);
      audio.volume = BASE_VOLUME * (k * k);
    } else if (audio.volume !== BASE_VOLUME) {
      audio.volume = BASE_VOLUME;
    }
  }

  function stop({ fadeMs = 200, resetTime = true } = {}) {
    cancelFade();
    if (audio.paused) {
      if (resetTime && audio.readyState >= 1 && audio.currentTime > 0.05) {
        try { audio.currentTime = 0; } catch { /* ignore */ }
      }
      audio.volume = BASE_VOLUME;
      emit(isIntroSoundEnabled() ? 'idle' : 'off');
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
        if (resetTime && audio.readyState >= 1) {
          try { audio.currentTime = 0; } catch { /* ignore */ }
        }
        audio.volume = BASE_VOLUME;
      }
    };
    fadeRaf = requestAnimationFrame(step);
    emit(isIntroSoundEnabled() ? 'idle' : 'off');
  }

  async function play({ force = false, restart = true, seekSec = null } = {}) {
    if (!force && !isIntroSoundEnabled()) {
      emit('off');
      return state;
    }

    cancelFade();
    audio.muted = false;
    audio.volume = BASE_VOLUME;
    if (seekSec !== null && seekSec >= 0) {
      const applySeek = () => {
        try {
          const cap = Number.isFinite(audio.duration) ? Math.max(0, audio.duration - 0.1) : 8.2;
          const target = Math.min(seekSec, cap);
          if (Math.abs(audio.currentTime - target) > 0.2) {
            audio.currentTime = target;
          }
        } catch { /* ignore */ }
      };
      if (audio.readyState >= 1) applySeek();
      else audio.addEventListener('loadedmetadata', applySeek, { once: true });
      audio.addEventListener('playing', applySeek, { once: true });
    } else if (restart && audio.readyState >= 1 && audio.currentTime > 0.08) {
      // Avoid resetting currentTime before metadata is ready so Chrome doesn't abort its initial fetch
      try {
        audio.currentTime = 0;
      } catch {
        /* ignore */
      }
    }

    let playPromise;
    try {
      playPromise = audio.play();
    } catch {
      emit('blocked');
      return state;
    }

    if (playPromise && typeof playPromise.then === 'function') {
      let settled = false;
      playPromise
        .then(() => {
          settled = true;
          if (!audio.paused) emit('playing');
        })
        .catch(() => {
          settled = true;
          emit(isIntroSoundEnabled() ? 'blocked' : 'off');
        });

      const result = await Promise.race([
        playPromise.then(() => 'ok').catch(() => 'err'),
        new Promise((resolve) => setTimeout(() => resolve('timeout'), 1100)),
      ]);

      if (result === 'ok' && !audio.paused) {
        emit('playing');
        return state;
      }
      if (!settled && audio.paused) {
        emit(isIntroSoundEnabled() ? 'blocked' : 'off');
      } else if (result === 'err') {
        emit(isIntroSoundEnabled() ? 'blocked' : 'off');
      }
      return state;
    }

    emit(audio.paused ? 'blocked' : 'playing');
    return state;
  }

  audio.addEventListener('playing', () => {
    emit('playing');
  });

  audio.addEventListener('ended', () => {
    audio.volume = BASE_VOLUME;
    emit(isIntroSoundEnabled() ? 'idle' : 'off');
  });

  audio.addEventListener('error', () => {
    emit('blocked');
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
