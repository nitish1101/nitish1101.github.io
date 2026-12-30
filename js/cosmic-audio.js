/* ==========================================================================
   Cosmic Startup Chime Synthesizer (Web Audio API — zero audio assets)
   Original PlayStation-inspired Fmaj9 ethereal swell + crystalline overtones
   + soft hyperspace air sweep + synthetic stereo reverb tail.
   ========================================================================== */

const SOUND_PREF_KEY = 'ng_intro_sound';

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

  function buildReverbBuffer(audioCtx, durationSec = 2.4, decay = 2.8) {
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
        // Gentle lowpass smoothing so the reverb sounds velvety & cosmic
        lp = lp * 0.72 + white * 0.28;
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

    if (audioCtx.state === 'suspended') {
      try {
        await audioCtx.resume();
      } catch {
        state = 'blocked';
        return state;
      }
    }

    // Still suspended means browser blocked autoplay pending user gesture
    if (audioCtx.state !== 'running') {
      state = 'blocked';
      return state;
    }

    cleanupNodes();

    const now = audioCtx.currentTime;
    const totalDur = 3.9;

    // Master bus: safe limiter -> master gain -> destination
    const compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, now);
    compressor.knee.setValueAtTime(18, now);
    compressor.ratio.setValueAtTime(6, now);
    compressor.attack.setValueAtTime(0.01, now);
    compressor.release.setValueAtTime(0.25, now);

    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(0.28, now + 0.22);
    masterGain.gain.setValueAtTime(0.28, now + 1.55);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + totalDur);

    const dryGain = audioCtx.createGain();
    dryGain.gain.value = 0.66;

    const wetGain = audioCtx.createGain();
    wetGain.gain.value = 0.44;

    const convolver = audioCtx.createConvolver();
    convolver.buffer = buildReverbBuffer(audioCtx, 2.4, 2.6);

    const mixBus = audioCtx.createGain();
    mixBus.gain.value = 1;

    mixBus.connect(dryGain);
    dryGain.connect(compressor);
    mixBus.connect(convolver);
    convolver.connect(wetGain);
    wetGain.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(audioCtx.destination);

    // 1. Deep Sub-Bass Orbital Swell (F1 + F2 subtle upward lock)
    const subGain = audioCtx.createGain();
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.exponentialRampToValueAtTime(0.32, now + 0.55);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
    subGain.connect(mixBus);

    [43.65, 87.31].forEach((freq, idx) => {
      const osc = track(audioCtx.createOscillator());
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.985, now);
      osc.frequency.exponentialRampToValueAtTime(freq, now + 0.9);
      const voiceG = audioCtx.createGain();
      voiceG.gain.value = idx === 0 ? 0.55 : 0.75;
      osc.connect(voiceG);
      voiceG.connect(subGain);
      osc.start(now);
      osc.stop(now + 3.3);
    });

    // 2. Ethereal Detuned Fmaj9 Pad Chord (filter sweep blooms on ring lock)
    const padFilter = audioCtx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.Q.setValueAtTime(1.8, now);
    padFilter.frequency.setValueAtTime(220, now);
    padFilter.frequency.exponentialRampToValueAtTime(2150, now + 1.15);
    padFilter.frequency.exponentialRampToValueAtTime(520, now + totalDur);

    const padGain = audioCtx.createGain();
    padGain.gain.setValueAtTime(0.0001, now);
    padGain.gain.exponentialRampToValueAtTime(0.18, now + 0.65);
    padGain.gain.setValueAtTime(0.16, now + 1.45);
    padGain.gain.exponentialRampToValueAtTime(0.0001, now + totalDur - 0.15);

    padFilter.connect(padGain);
    padGain.connect(mixBus);

    const chord = [174.61, 261.63, 329.63, 392.0, 440.0]; // F3 C4 E4 G4 A4
    chord.forEach((freq) => {
      [-6.5, 6.5].forEach((detune, idx) => {
        const osc = track(audioCtx.createOscillator());
        osc.type = idx === 0 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(detune, now);
        const g = audioCtx.createGain();
        g.gain.value = idx === 0 ? 0.24 : 0.085;
        osc.connect(g);
        g.connect(padFilter);
        osc.start(now + 0.06);
        osc.stop(now + totalDur);
      });
    });

    // 3. Crystalline Starlight Bell Harmonics (staggered shimmer)
    const bells = [
      { freq: 523.25, t: 0.42 }, // C5
      { freq: 783.99, t: 0.72 }, // G5
      { freq: 880.0, t: 1.02 },  // A5
      { freq: 1318.51, t: 1.32 }, // E6
    ];
    bells.forEach(({ freq, t }) => {
      const osc = track(audioCtx.createOscillator());
      const overtone = track(audioCtx.createOscillator());
      const bg = audioCtx.createGain();
      const og = audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + t);
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, now + t);

      og.gain.value = 0.22;
      bg.gain.setValueAtTime(0.0001, now + t);
      bg.gain.exponentialRampToValueAtTime(0.11, now + t + 0.035);
      bg.gain.exponentialRampToValueAtTime(0.0001, now + t + 2.0);

      osc.connect(bg);
      overtone.connect(og);
      og.connect(bg);
      bg.connect(mixBus);

      osc.start(now + t);
      overtone.start(now + t);
      osc.stop(now + t + 2.05);
      overtone.stop(now + t + 2.05);
    });

    // 4. Soft Hyperspace Air Whoosh synced to deceleration
    const noiseLen = Math.floor(audioCtx.sampleRate * 1.45);
    const noiseBuf = audioCtx.createBuffer(1, noiseLen, audioCtx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) nd[i] = Math.random() * 2 - 1;

    const noiseSrc = track(audioCtx.createBufferSource());
    noiseSrc.buffer = noiseBuf;

    const whooshFilter = audioCtx.createBiquadFilter();
    whooshFilter.type = 'bandpass';
    whooshFilter.Q.setValueAtTime(2.1, now);
    whooshFilter.frequency.setValueAtTime(240, now);
    whooshFilter.frequency.exponentialRampToValueAtTime(1450, now + 0.65);
    whooshFilter.frequency.exponentialRampToValueAtTime(320, now + 1.4);

    const whooshGain = audioCtx.createGain();
    whooshGain.gain.setValueAtTime(0.0001, now);
    whooshGain.gain.exponentialRampToValueAtTime(0.085, now + 0.45);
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
    getState: () => state,
    isEnabled: isIntroSoundEnabled,
    setEnabled: setIntroSoundEnabled,
  };
}
