// Zero-dependency procedural Web Audio API sound synthesizer for Career Quest SFX

let audioCtx: AudioContext | null = null;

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
};
