/* ==========================================================================
   Cosmic Console-Boot Startup Chime (Web Audio API — zero audio assets)
   Original loud, crystal-clear two-stage swell inspired by classic console
   startups: monumental deep bass open-fifth -> radiant glass-choir major
   resolution + crystalline bell shimmer + tight stereo hall reverb.
   ========================================================================== */

const SOUND_PREF_KEY = 'ng_intro_sound_v2';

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
  let ctx = null;
  let masterGain = null;
  let reverbBuffer = null;
  let activeNodes = [];
  let state = isIntroSoundEnabled() ? 'idle' : 'off';

  function ensureContext() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    return ctx;
  }

  function buildReverbBuffer(audioCtx, durationSec = 2.0, decay = 3.0) {
    if (reverbBuffer && reverbBuffer.sampleRate === audioCtx.sampleRate) {
      return reverbBuffer;
    }
    const len = Math.floor(audioCtx.sampleRate * durationSec);
    const buf = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        const white = Math.random() * 2 - 1;
        lp = lp * 0.62 + white * 0.38;
        data[i] = lp * env;
      }
    }
    reverbBuffer = buf;
    return buf;
  }

  function track(node) {
    activeNodes.push(node);
    return node;
  }

  function cleanupNodes() {
    for (const node of activeNodes) {
      try {
        if (typeof node.stop === 'function') node.stop();
      } catch {
        /* already stopped */
      }
      try {
        node.disconnect();
      } catch {
        /* ignore */
      }
    }
    activeNodes = [];
  }

  function stop({ fadeMs = 180 } = {}) {
    if (!ctx || !masterGain) {
      if (state === 'playing') state = isIntroSoundEnabled() ? 'idle' : 'off';
      return;
    }
    const now = ctx.currentTime;
    const g = masterGain.gain;
    try {
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.0001, g.value), now);
      g.exponentialRampToValueAtTime(0.0001, now + fadeMs / 1000);
    } catch {
      /* ignore */
    }
    const nodesToClear = activeNodes;
    activeNodes = [];
    setTimeout(() => {
      for (const n of nodesToClear) {
        try {
          if (typeof n.stop === 'function') n.stop();
        } catch {
          /* already stopped */
        }
        try {
          n.disconnect();
        } catch {
          /* ignore */
        }
      }
    }, fadeMs + 40);
    state = isIntroSoundEnabled() ? 'idle' : 'off';
  }

  async function play({ force = false } = {}) {
    if (!force && !isIntroSoundEnabled()) {
      state = 'off';
      return state;
    }

    const audioCtx = ensureContext();
    if (!audioCtx) {
      state = 'blocked';
      return state;
    }

    // Call resume() synchronously inside any user gesture (critical for iOS Safari).
    // Race against a short timeout because Chrome/Safari leave resume() pending forever
    // when autoplay is blocked on a cold load instead of rejecting it.
    if (audioCtx.state === 'suspended') {
      try {
        await Promise.race([
          audioCtx.resume(),
          new Promise((resolve) => setTimeout(resolve, 120)),
        ]);
      } catch {
        state = 'blocked';
        return state;
      }
    }

    if (audioCtx.state !== 'running') {
      state = 'blocked';
      return state;
    }

    cleanupNodes();

    const now = audioCtx.currentTime;
    const totalDur = 4.4;

    // Loud, crystal-clear mastering chain: presence EQ -> limiter -> master gain
    const airShelf = audioCtx.createBiquadFilter();
    airShelf.type = 'highshelf';
    airShelf.frequency.setValueAtTime(2600, now);
    airShelf.gain.setValueAtTime(4.5, now);

    const compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-10, now);
    compressor.knee.setValueAtTime(12, now);
    compressor.ratio.setValueAtTime(8, now);
    compressor.attack.setValueAtTime(0.008, now);
    compressor.release.setValueAtTime(0.18, now);

    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(0.62, now + 0.18);
    masterGain.gain.setValueAtTime(0.62, now + 2.15);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + totalDur);

    const dryGain = audioCtx.createGain();
    dryGain.gain.value = 0.86;

    const wetGain = audioCtx.createGain();
    wetGain.gain.value = 0.28;

    const convolver = audioCtx.createConvolver();
    convolver.buffer = buildReverbBuffer(audioCtx, 2.0, 3.0);

    const mixBus = audioCtx.createGain();
    mixBus.gain.value = 1;

    mixBus.connect(dryGain);
    dryGain.connect(airShelf);
    mixBus.connect(convolver);
    convolver.connect(wetGain);
    wetGain.connect(airShelf);
    airShelf.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(audioCtx.destination);

    // 1. Monumental Bass Swell (classic C2 + C3 + G3 open-fifth foundation)
    const bassFilter = audioCtx.createBiquadFilter();
    bassFilter.type = 'lowpass';
    bassFilter.frequency.setValueAtTime(180, now);
    bassFilter.frequency.exponentialRampToValueAtTime(980, now + 1.0);
    bassFilter.frequency.exponentialRampToValueAtTime(360, now + 3.4);

    const bassGain = audioCtx.createGain();
    bassGain.gain.setValueAtTime(0.0001, now);
    bassGain.gain.exponentialRampToValueAtTime(0.46, now + 0.35);
    bassGain.gain.setValueAtTime(0.38, now + 1.5);
    bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.5);
    bassFilter.connect(bassGain);
    bassGain.connect(mixBus);

    [
      { freq: 65.41, type: 'sine', vol: 0.72 },      // C2 deep sub
      { freq: 130.81, type: 'sawtooth', vol: 0.22 }, // C3 rich harmonic body
      { freq: 196.0, type: 'triangle', vol: 0.34 },  // G3 open fifth power
    ].forEach(({ freq, type, vol }) => {
      const osc = track(audioCtx.createOscillator());
      osc.type = type;
      osc.frequency.setValueAtTime(freq * 0.992, now);
      osc.frequency.exponentialRampToValueAtTime(freq, now + 0.55);
      const g = audioCtx.createGain();
      g.gain.value = vol;
      osc.connect(g);
      g.connect(bassFilter);
      osc.start(now);
      osc.stop(now + 3.6);
    });

    // 2. Radiant Glass-Choir Chord Resolution (opens brightly at 0.9s -> 4.3s)
    const choirFilter = audioCtx.createBiquadFilter();
    choirFilter.type = 'lowpass';
    choirFilter.Q.setValueAtTime(1.4, now);
    choirFilter.frequency.setValueAtTime(340, now + 0.5);
    choirFilter.frequency.exponentialRampToValueAtTime(4200, now + 1.55);
    choirFilter.frequency.exponentialRampToValueAtTime(920, now + totalDur);

    const choirGain = audioCtx.createGain();
    choirGain.gain.setValueAtTime(0.0001, now);
    choirGain.gain.setValueAtTime(0.0001, now + 0.55);
    choirGain.gain.exponentialRampToValueAtTime(0.32, now + 1.15);
    choirGain.gain.setValueAtTime(0.28, now + 2.2);
    choirGain.gain.exponentialRampToValueAtTime(0.0001, now + totalDur - 0.1);
    choirFilter.connect(choirGain);
    choirGain.connect(mixBus);

    // D5 suspended major sheen: D4 A4 D5 E5 F#5 A5
    const resolutionNotes = [293.66, 440.0, 587.33, 659.25, 739.99, 880.0];
    resolutionNotes.forEach((freq) => {
      [-5.5, 5.5].forEach((detune, idx) => {
        const osc = track(audioCtx.createOscillator());
        osc.type = idx === 0 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + 0.55);
        osc.detune.setValueAtTime(detune, now + 0.55);
        const g = audioCtx.createGain();
        g.gain.value = idx === 0 ? 0.24 : 0.11;
        osc.connect(g);
        g.connect(choirFilter);
        osc.start(now + 0.55);
        osc.stop(now + totalDur);
      });
    });

    // 3. Crisp Crystalline Shimmer Bells (unmistakable console-boot sparkle)
    const bells = [
      { freq: 587.33, t: 0.72, amp: 0.2 },   // D5
      { freq: 880.0, t: 0.98, amp: 0.19 },   // A5
      { freq: 1174.66, t: 1.24, amp: 0.17 }, // D6
      { freq: 1479.98, t: 1.5, amp: 0.15 },  // F#6
    ];
    bells.forEach(({ freq, t, amp }) => {
      const osc = track(audioCtx.createOscillator());
      const overtone = track(audioCtx.createOscillator());
      const bg = audioCtx.createGain();
      const og = audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + t);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now + t);

      og.gain.value = 0.26;
      bg.gain.setValueAtTime(0.0001, now + t);
      bg.gain.exponentialRampToValueAtTime(amp, now + t + 0.025);
      bg.gain.exponentialRampToValueAtTime(0.0001, now + t + 2.35);

      osc.connect(bg);
      overtone.connect(og);
      og.connect(bg);
      bg.connect(mixBus);

      osc.start(now + t);
      overtone.start(now + t);
      osc.stop(now + t + 2.4);
      overtone.stop(now + t + 2.4);
    });

    // 4. Clean Hyperspace Air Sweep
    const noiseLen = Math.floor(audioCtx.sampleRate * 1.45);
    const noiseBuf = audioCtx.createBuffer(1, noiseLen, audioCtx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) nd[i] = Math.random() * 2 - 1;

    const noiseSrc = track(audioCtx.createBufferSource());
    noiseSrc.buffer = noiseBuf;

    const whooshFilter = audioCtx.createBiquadFilter();
    whooshFilter.type = 'bandpass';
    whooshFilter.Q.setValueAtTime(2.0, now);
    whooshFilter.frequency.setValueAtTime(280, now);
    whooshFilter.frequency.exponentialRampToValueAtTime(2200, now + 0.65);
    whooshFilter.frequency.exponentialRampToValueAtTime(420, now + 1.4);

    const whooshGain = audioCtx.createGain();
    whooshGain.gain.setValueAtTime(0.0001, now);
    whooshGain.gain.exponentialRampToValueAtTime(0.14, now + 0.35);
    whooshGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.42);

    noiseSrc.connect(whooshFilter);
    whooshFilter.connect(whooshGain);
    whooshGain.connect(mixBus);
    noiseSrc.start(now);
    noiseSrc.stop(now + 1.45);

    state = 'playing';
    setTimeout(() => {
      if (state === 'playing') state = isIntroSoundEnabled() ? 'idle' : 'off';
    }, totalDur * 1000);

    return state;
  }

  return {
    play,
    stop,
    isRunning: () => Boolean(ctx && ctx.state === 'running'),
    getState: () => state,
    isEnabled: isIntroSoundEnabled,
    setEnabled: setIntroSoundEnabled,
  };
}
