/* ==========================================================================
   Intro Audio Engine (assets/audio/intro.mp3)
   - Always attempts unmuted playback fresh on every reload (mute only lasts
     for the current intro run — never traps returning reloads muted)
   - If Chrome blocks cold unmuted autoplay, keeps the track running muted in
     the background so the first click unmutes mid-beat with zero restart
   - Plays at 1.2× speed (pitch preserved) with smooth head/tail fades on the 10.75s run
   ========================================================================== */

const INTRO_AUDIO_SRC = 'assets/audio/intro.mp3';
const PLAYBACK_RATE = 1.2;
const BASE_VOLUME = 0.95;
const HEAD_FADE_SEC = 0.06;
const TAIL_FADE_SEC = 0.62;

export function isIntroSoundEnabled() {
  return true;
}

export function setIntroSoundEnabled() {
  /* Intentionally session-local so reloads always try unmuted by default */
}

export function createCosmicAudio({ onStateChange } = {}) {
  const audio = new Audio(INTRO_AUDIO_SRC);
  audio.preload = 'auto';
  audio.muted = false;
  audio.volume = BASE_VOLUME;
  audio.defaultPlaybackRate = PLAYBACK_RATE;
  audio.playbackRate = PLAYBACK_RATE;
  audio.preservesPitch = true;

  let state = 'idle';
  let fadeRaf = null;
  let mutedByPolicy = false;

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

  function seekTo(sec) {
    if (sec === null || sec < 0) return;
    const apply = () => {
      try {
        const cap = Number.isFinite(audio.duration) ? Math.max(0, audio.duration - 0.1) : 12.7;
        const target = Math.min(sec * PLAYBACK_RATE, cap);
        if (Math.abs(audio.currentTime - target) > 0.35) {
          audio.currentTime = target;
        }
      } catch { /* ignore */ }
    };
    if (audio.readyState >= 1) apply();
    else audio.addEventListener('loadedmetadata', apply, { once: true });
    audio.addEventListener('playing', apply, { once: true });
  }

  function setMuted(muted, syncSec = null) {
    const nextMuted = Boolean(muted);
    mutedByPolicy = false;
    audio.muted = nextMuted;
    if (nextMuted) {
      audio.setAttribute('muted', '');
      emit('off');
      return state;
    }
    audio.removeAttribute('muted');
    audio.playbackRate = PLAYBACK_RATE;
    if (syncSec !== null && (audio.paused || Math.abs(audio.currentTime - syncSec * PLAYBACK_RATE) > 0.45)) {
      seekTo(syncSec);
    }
    if (audio.paused && !audio.ended) {
      // If cold playback had stopped or was blocked, kick it off synced to current intro time
      audio.play()
        .then(() => {
          if (!audio.paused && !audio.muted) emit('playing');
        })
        .catch(() => {
          mutedByPolicy = true;
          emit('blocked');
        });
    } else if (!audio.paused) {
      emit('playing');
    }
    return state;
  }

  async function play({ force = false, restart = true, seekSec = null } = {}) {
    mutedByPolicy = false;
    cancelFade();
    audio.volume = BASE_VOLUME;
    audio.muted = false;
    audio.playbackRate = PLAYBACK_RATE;

    if (seekSec !== null && seekSec >= 0) {
      seekTo(seekSec);
    } else if (restart && audio.readyState >= 1 && audio.currentTime > 0.08) {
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
      // Fall back to muted background playback so unmuting later never restarts from 0
      mutedByPolicy = true;
      audio.muted = true;
      audio.setAttribute('muted', '');
      try { audio.play(); } catch { /* ignore */ }
      emit('blocked');
      return state;
    }

    if (playPromise && typeof playPromise.then === 'function') {
      let settled = false;
      playPromise
        .then(() => {
          settled = true;
          mutedByPolicy = false;
          if (!audio.paused) emit(audio.muted ? 'off' : 'playing');
        })
        .catch(() => {
          settled = true;
          // Keep track running muted if Chrome blocks unmuted cold autoplay
          mutedByPolicy = true;
          audio.muted = true;
          audio.setAttribute('muted', '');
          audio.play().catch(() => { /* ignore */ });
          emit('blocked');
        });

      const result = await Promise.race([
        playPromise.then(() => 'ok').catch(() => 'err'),
        new Promise((resolve) => setTimeout(() => resolve('timeout'), 1100)),
      ]);

      if (result === 'ok' && !audio.paused) {
        emit(audio.muted ? 'off' : 'playing');
        return state;
      }
      if (!settled && audio.paused) {
        emit('blocked');
      } else if (result === 'err') {
        emit('blocked');
      }
      return state;
    }

    emit(audio.paused ? 'blocked' : (audio.muted ? (mutedByPolicy ? 'blocked' : 'off') : 'playing'));
    return state;
  }

  audio.addEventListener('playing', () => {
    emit(audio.muted ? (mutedByPolicy ? 'blocked' : 'off') : 'playing');
  });

  audio.addEventListener('ended', () => {
    audio.volume = BASE_VOLUME;
    mutedByPolicy = false;
    emit('idle');
  });

  audio.addEventListener('error', () => {
    emit('blocked');
  });

  return {
    play,
    stop,
    setMuted,
    setTailFade,
    isMuted: () => audio.muted,
    isRunning: () => !audio.paused && !audio.ended,
    getTimeSec: () => (audio.paused ? null : audio.currentTime / PLAYBACK_RATE),
    getState: () => state,
    isEnabled: isIntroSoundEnabled,
    setEnabled: setIntroSoundEnabled,
  };
}
