const PREFERRED_FEMALE_VOICE_PATTERNS: RegExp[] = [
  /aria\s+online.*natural/i,
  /jenny\s+online.*natural/i,
  /sonia\s+online.*natural/i,
  /libby\s+online.*natural/i,
  /michelle\s+online.*natural/i,
  /emma\s+online.*natural/i,
  /ava\s+online.*natural/i,
  /google\s+uk\s+english\s+female/i,
  /google\s+us\s+english/i,
  /samantha/i,
  /serena/i,
  /victoria/i,
  /karen/i,
  /moira/i,
  /tessa/i,
  /kate/i,
  /ava/i,
  /allison/i,
  /susan/i,
  /zira/i,
  /hazel/i,
  /female/i,
];

const MALE_VOICE_PATTERN =
  /\b(male|david|mark|george|daniel|guy|ryan|richard|james|andrew|brian|christopher|eric|roger|steffan|thomas|oliver|fred|alex|aaron|arthur|gordon)\b/i;

function isEnglishVoice(voice: SpeechSynthesisVoice): boolean {
  return /^en([-_]|$)/i.test(voice.lang);
}

function pickSoftFemaleVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  const englishVoices = voices.filter(isEnglishVoice);
  const pool = englishVoices.length > 0 ? englishVoices : voices;
  const nonMalePool = pool.filter((v) => !MALE_VOICE_PATTERN.test(v.name));
  const candidates = nonMalePool.length > 0 ? nonMalePool : pool;

  for (const pattern of PREFERRED_FEMALE_VOICE_PATTERNS) {
    const match = candidates.find((v) => pattern.test(v.name));
    if (match) return match;
  }

  return candidates[0] ?? null;
}

export interface NarratorCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
}

class StoryNarrator {
  private activeToken = 0;
  private cachedVoice: SpeechSynthesisVoice | null = null;
  private voicesListenerBound = false;

  private isSupported(): boolean {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    );
  }

  private ensureVoicesLoaded(): SpeechSynthesisVoice[] {
    if (!this.isSupported()) return [];
    const synth = window.speechSynthesis;

    if (!this.voicesListenerBound && typeof synth.addEventListener === 'function') {
      this.voicesListenerBound = true;
      synth.addEventListener('voiceschanged', () => {
        this.cachedVoice = pickSoftFemaleVoice(synth.getVoices());
      });
    }

    const voices = synth.getVoices();
    if (voices.length > 0 && !this.cachedVoice) {
      this.cachedVoice = pickSoftFemaleVoice(voices);
    }
    return voices;
  }

  public stop(): void {
    this.activeToken += 1;
    if (!this.isSupported()) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore speech cancellation errors on restricted browsers
    }
  }

  public speak(text: string, callbacks: NarratorCallbacks = {}): void {
    const cleanText = text.trim();
    if (!cleanText || !this.isSupported()) {
      callbacks.onEnd?.();
      return;
    }

    // Cancel any previous utterance cleanly and bump token so stale callbacks are ignored
    this.stop();
    const token = this.activeToken;
    const synth = window.speechSynthesis;

    const dispatch = () => {
      if (token !== this.activeToken) return;

      const utterance = new SpeechSynthesisUtterance(cleanText);
      const voices = this.ensureVoicesLoaded();
      const selectedVoice = this.cachedVoice ?? pickSoftFemaleVoice(voices);
      if (selectedVoice) {
        utterance.voice = selectedVoice;
        utterance.lang = selectedVoice.lang || 'en-US';
      } else {
        utterance.lang = 'en-US';
      }

      // Natural, calm female storytelling delivery (gentle rate without robotic pitch distortion)
      utterance.rate = 0.92;
      utterance.pitch = 1.0;
      utterance.volume = 0.68;

      utterance.onstart = () => {
        if (token === this.activeToken) {
          callbacks.onStart?.();
        }
      };
      utterance.onend = () => {
        if (token === this.activeToken) {
          callbacks.onEnd?.();
        }
      };
      utterance.onerror = () => {
        if (token === this.activeToken) {
          callbacks.onEnd?.();
        }
      };

      try {
        synth.speak(utterance);
      } catch {
        callbacks.onEnd?.();
      }
    };

    const existingVoices = this.ensureVoicesLoaded();
    if (existingVoices.length > 0) {
      dispatch();
      return;
    }

    // Some browsers populate voices asynchronously on first call
    let started = false;
    const handleVoicesReady = () => {
      if (started) return;
      started = true;
      synth.removeEventListener('voiceschanged', handleVoicesReady);
      dispatch();
    };
    synth.addEventListener('voiceschanged', handleVoicesReady);
    window.setTimeout(() => {
      if (started) return;
      started = true;
      synth.removeEventListener('voiceschanged', handleVoicesReady);
      dispatch();
    }, 350);
  }
}

export const storyNarrator = new StoryNarrator();
