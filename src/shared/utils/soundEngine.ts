// Zero-dependency procedural Web Audio API sound synthesizer for Career Quest SFX

export type WeatherAmbienceType = 'wind' | 'storm';

let audioCtx: AudioContext | null = null;
let cachedPinkNoiseBuffer: AudioBuffer | null = null;

interface ActiveWeatherSession {
  type: WeatherAmbienceType;
  masterGain: GainNode;
  sources: AudioScheduledSourceNode[];
  timers: number[];
  disposed: boolean;
}

let activeWeather: ActiveWeatherSession | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (cachedPinkNoiseBuffer && cachedPinkNoiseBuffer.sampleRate === ctx.sampleRate) {
    return cachedPinkNoiseBuffer;
  }
  const durationSec = 4;
  const sampleCount = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);

  // Paul Kellet pink noise filter for warm, natural wind/rain spectrum
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < sampleCount; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
    b6 = white * 0.115926;
    data[i] = Math.max(-1, Math.min(1, pink));
  }

  // Crossfade loop seam so looping is completely smooth
  const fadeSamples = Math.min(Math.floor(ctx.sampleRate * 0.12), Math.floor(sampleCount / 8));
  for (let i = 0; i < fadeSamples; i++) {
    const t = i / fadeSamples;
    data[sampleCount - fadeSamples + i] =
      data[sampleCount - fadeSamples + i] * (1 - t) + data[i] * t;
  }

  cachedPinkNoiseBuffer = buffer;
  return buffer;
}

function teardownWeatherSession(session: ActiveWeatherSession, fadeSec = 0.32) {
  if (session.disposed) return;
  session.disposed = true;

  for (const timerId of session.timers) {
    window.clearTimeout(timerId);
  }
  session.timers = [];

  const ctx = audioCtx;
  if (!ctx) return;

  const now = ctx.currentTime;
  try {
    session.masterGain.gain.cancelScheduledValues(now);
    const currentVal = Math.max(0.0001, session.masterGain.gain.value);
    session.masterGain.gain.setValueAtTime(currentVal, now);
    session.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + fadeSec);
  } catch {
    // Ignore already-closed audio contexts
  }

  const cleanupDelayMs = Math.ceil((fadeSec + 0.08) * 1000);
  window.setTimeout(() => {
    for (const src of session.sources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignore already-stopped sources
      }
    }
    try {
      session.masterGain.disconnect();
    } catch {
      // Ignore already-disconnected gain
    }
  }, cleanupDelayMs);
}

function triggerThunderRumble(ctx: AudioContext, session: ActiveWeatherSession) {
  if (session.disposed) return;
  const now = ctx.currentTime;
  const duration = 2.6 + Math.random() * 1.1;

  // Filtered brown/pink thunder roll
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = getPinkNoiseBuffer(ctx);
  noiseSrc.loop = true;

  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.Q.setValueAtTime(1.1, now);
  lowpass.frequency.setValueAtTime(165, now);
  lowpass.frequency.exponentialRampToValueAtTime(92, now + 0.65);
  lowpass.frequency.exponentialRampToValueAtTime(44, now + duration);

  const rumbleGain = ctx.createGain();
  rumbleGain.gain.setValueAtTime(0.0001, now);
  rumbleGain.gain.linearRampToValueAtTime(0.52, now + 0.14);
  rumbleGain.gain.linearRampToValueAtTime(0.28, now + 0.55);
  rumbleGain.gain.linearRampToValueAtTime(0.42, now + 1.05);
  rumbleGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  noiseSrc.connect(lowpass);
  lowpass.connect(rumbleGain);
  rumbleGain.connect(session.masterGain);

  // Subtle low sub-rumble body for realistic distant thunderstorm weight
  const subOsc = ctx.createOscillator();
  subOsc.type = 'triangle';
  subOsc.frequency.setValueAtTime(56, now);
  subOsc.frequency.exponentialRampToValueAtTime(36, now + duration);

  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.0001, now);
  subGain.gain.linearRampToValueAtTime(0.12, now + 0.22);
  subGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.92);

  subOsc.connect(subGain);
  subGain.connect(session.masterGain);

  noiseSrc.start(now, Math.random() * 2);
  noiseSrc.stop(now + duration + 0.05);
  subOsc.start(now);
  subOsc.stop(now + duration + 0.05);
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const startTime = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

export const soundEngine = {
  click(enabled = true) {
    if (!enabled) return;
    playTone(620, 0.05, 'triangle', 0.04);
  },

  xpGain(enabled = true) {
    if (!enabled) return;
    playTone(523.25, 0.11, 'sine', 0.07, 0);
    playTone(659.25, 0.13, 'sine', 0.07, 0.07);
    playTone(783.99, 0.18, 'triangle', 0.06, 0.14);
  },

  questClaim(enabled = true) {
    if (!enabled) return;
    playTone(587.33, 0.12, 'triangle', 0.08, 0);
    playTone(739.99, 0.12, 'triangle', 0.08, 0.08);
    playTone(880, 0.16, 'triangle', 0.08, 0.16);
    playTone(1174.66, 0.28, 'sine', 0.09, 0.24);
  },

  levelUp(enabled = true) {
    if (!enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => {
      playTone(n, 0.25, i === notes.length - 1 ? 'triangle' : 'sine', 0.08, i * 0.08);
    });
  },

  wingFlap(enabled = true) {
    if (!enabled) return;
    playTone(210, 0.11, 'sine', 0.035, 0);
    playTone(275, 0.12, 'triangle', 0.03, 0.055);
  },

  islandLand(enabled = true) {
    if (!enabled) return;
    playTone(440, 0.12, 'sine', 0.05, 0);
    playTone(659.25, 0.18, 'triangle', 0.055, 0.06);
  },

  phaseClear(enabled = true) {
    if (!enabled) return;
    playTone(587.33, 0.1, 'sine', 0.055, 0);
    playTone(880, 0.16, 'triangle', 0.06, 0.07);
  },

  gentleHint(enabled = true) {
    if (!enabled) return;
    playTone(349.23, 0.12, 'sine', 0.04, 0);
    playTone(329.63, 0.14, 'sine', 0.035, 0.08);
  },

  heartRest(enabled = true) {
    if (!enabled) return;
    // Soft, calm descending chime — encouraging pause, never alarming
    playTone(392.0, 0.16, 'sine', 0.045, 0);
    playTone(329.63, 0.18, 'sine', 0.04, 0.11);
    playTone(261.63, 0.24, 'sine', 0.035, 0.22);
  },

  heartRestore(enabled = true) {
    if (!enabled) return;
    // Warm rising chord when a Focus Heart regenerates or is restored
    playTone(392.0, 0.15, 'sine', 0.045, 0);
    playTone(493.88, 0.17, 'sine', 0.045, 0.08);
    playTone(587.33, 0.22, 'triangle', 0.045, 0.16);
  },

  getActiveWeather(): WeatherAmbienceType | null {
    return activeWeather && !activeWeather.disposed ? activeWeather.type : null;
  },

  startWeatherAmbience(type: WeatherAmbienceType, enabled = true) {
    if (!enabled) {
      soundEngine.stopWeatherAmbience(0.2);
      return;
    }
    if (activeWeather && !activeWeather.disposed && activeWeather.type === type) {
      return;
    }
    if (activeWeather) {
      teardownWeatherSession(activeWeather, 0.25);
      activeWeather = null;
    }

    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const noiseBuffer = getPinkNoiseBuffer(ctx);
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.connect(ctx.destination);

    const session: ActiveWeatherSession = {
      type,
      masterGain,
      sources: [],
      timers: [],
      disposed: false,
    };

    if (type === 'wind') {
      // Swirling breeze: two gently LFO-swept resonant bandpass wind layers
      const lowWindSrc = ctx.createBufferSource();
      lowWindSrc.buffer = noiseBuffer;
      lowWindSrc.loop = true;

      const lowBand = ctx.createBiquadFilter();
      lowBand.type = 'bandpass';
      lowBand.frequency.setValueAtTime(420, now);
      lowBand.Q.setValueAtTime(2.2, now);

      const lowFreqLfo = ctx.createOscillator();
      lowFreqLfo.type = 'sine';
      lowFreqLfo.frequency.setValueAtTime(0.14, now);
      const lowFreqDepth = ctx.createGain();
      lowFreqDepth.gain.setValueAtTime(190, now);
      lowFreqLfo.connect(lowFreqDepth);
      lowFreqDepth.connect(lowBand.frequency);

      const lowGain = ctx.createGain();
      lowGain.gain.setValueAtTime(0.7, now);

      const gustLfo = ctx.createOscillator();
      gustLfo.type = 'sine';
      gustLfo.frequency.setValueAtTime(0.11, now);
      const gustDepth = ctx.createGain();
      gustDepth.gain.setValueAtTime(0.24, now);
      gustLfo.connect(gustDepth);
      gustDepth.connect(lowGain.gain);

      lowWindSrc.connect(lowBand);
      lowBand.connect(lowGain);
      lowGain.connect(masterGain);

      // Upper airy swirl layer
      const highWindSrc = ctx.createBufferSource();
      highWindSrc.buffer = noiseBuffer;
      highWindSrc.loop = true;

      const highBand = ctx.createBiquadFilter();
      highBand.type = 'bandpass';
      highBand.frequency.setValueAtTime(780, now);
      highBand.Q.setValueAtTime(3.0, now);

      const highFreqLfo = ctx.createOscillator();
      highFreqLfo.type = 'sine';
      highFreqLfo.frequency.setValueAtTime(0.21, now);
      const highFreqDepth = ctx.createGain();
      highFreqDepth.gain.setValueAtTime(240, now);
      highFreqLfo.connect(highFreqDepth);
      highFreqDepth.connect(highBand.frequency);

      const highGain = ctx.createGain();
      highGain.gain.setValueAtTime(0.32, now);

      highWindSrc.connect(highBand);
      highBand.connect(highGain);
      highGain.connect(masterGain);

      lowWindSrc.start(now, 0);
      highWindSrc.start(now, 1.7);
      lowFreqLfo.start(now);
      gustLfo.start(now);
      highFreqLfo.start(now);

      session.sources.push(lowWindSrc, highWindSrc, lowFreqLfo, gustLfo, highFreqLfo);
      masterGain.gain.exponentialRampToValueAtTime(0.26, now + 0.45);
    } else {
      // Storm Front: steady warm rain + gentle patter + rolling distant thunder
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuffer;
      rainSrc.loop = true;

      const rainHp = ctx.createBiquadFilter();
      rainHp.type = 'highpass';
      rainHp.frequency.setValueAtTime(650, now);

      const rainLp = ctx.createBiquadFilter();
      rainLp.type = 'lowpass';
      rainLp.frequency.setValueAtTime(4200, now);

      const rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(0.55, now);

      rainSrc.connect(rainHp);
      rainHp.connect(rainLp);
      rainLp.connect(rainGain);
      rainGain.connect(masterGain);

      // Soft raindrop patter layer
      const patterSrc = ctx.createBufferSource();
      patterSrc.buffer = noiseBuffer;
      patterSrc.loop = true;

      const patterBand = ctx.createBiquadFilter();
      patterBand.type = 'bandpass';
      patterBand.frequency.setValueAtTime(2200, now);
      patterBand.Q.setValueAtTime(0.9, now);

      const patterGain = ctx.createGain();
      patterGain.gain.setValueAtTime(0.22, now);

      const patterLfo = ctx.createOscillator();
      patterLfo.type = 'sine';
      patterLfo.frequency.setValueAtTime(0.32, now);
      const patterDepth = ctx.createGain();
      patterDepth.gain.setValueAtTime(0.06, now);
      patterLfo.connect(patterDepth);
      patterDepth.connect(patterGain.gain);

      patterSrc.connect(patterBand);
      patterBand.connect(patterGain);
      patterGain.connect(masterGain);

      rainSrc.start(now, 0);
      patterSrc.start(now, 2.1);
      patterLfo.start(now);

      session.sources.push(rainSrc, patterSrc, patterLfo);
      masterGain.gain.exponentialRampToValueAtTime(0.24, now + 0.45);

      // Initial soft thunder roll ~0.9s in, followed by natural spaced rumbles
      const scheduleNextThunder = (delayMs: number) => {
        const id = window.setTimeout(() => {
          if (session.disposed) return;
          triggerThunderRumble(ctx, session);
          scheduleNextThunder(5500 + Math.random() * 4000);
        }, delayMs);
        session.timers.push(id);
      };
      scheduleNextThunder(900);
    }

    activeWeather = session;
  },

  stopWeatherAmbience(fadeSec = 0.32) {
    if (!activeWeather) return;
    const prev = activeWeather;
    activeWeather = null;
    teardownWeatherSession(prev, fadeSec);
  },
};
