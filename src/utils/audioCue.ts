const AUDIO_CUE_STORAGE_KEY = "sayam_hero_audio_cue";
const MIN_CUE_INTERVAL_MS = 75;

let sharedAudioContext: AudioContext | null = null;
let lastCueTimestamp = 0;

function getAudioContextConstructor(): (new () => AudioContext) | null {
  if (typeof window === "undefined") return null;
  const win = window as Window & {
    webkitAudioContext?: new () => AudioContext;
  };
  return window.AudioContext || win.webkitAudioContext || null;
}

function getOrCreateAudioContext(): AudioContext | null {
  const Ctor = getAudioContextConstructor();
  if (!Ctor) return null;
  try {
    if (!sharedAudioContext || sharedAudioContext.state === "closed") {
      sharedAudioContext = new Ctor();
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

export function readAudioCuePreference(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const saved = window.localStorage.getItem(AUDIO_CUE_STORAGE_KEY);
    if (saved === "true") return true;
    if (saved === "false") return false;
    return window.sessionStorage.getItem(AUDIO_CUE_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function writeAudioCuePreference(enabled: boolean): void {
  if (typeof window === "undefined") return;
  const val = enabled ? "true" : "false";
  try {
    window.localStorage.setItem(AUDIO_CUE_STORAGE_KEY, val);
  } catch {
    try {
      window.sessionStorage.setItem(AUDIO_CUE_STORAGE_KEY, val);
    } catch {
      // Storage unavailable
    }
  }
}

export function unlockHeroAudioCue(): boolean {
  const ctx = getOrCreateAudioContext();
  if (!ctx) return false;
  try {
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Plays a quiet, tactile harmonic chime when hovering HeroSection title badges.
 * Strictly gated by user opt-in, throttled against pointer sweeps, and SSR-safe.
 */
export function playHeroHoverCue(options: { force?: boolean } = {}): void {
  if (typeof window === "undefined") return;

  const nowMs = Date.now();
  if (!options.force && nowMs - lastCueTimestamp < MIN_CUE_INTERVAL_MS) {
    return;
  }
  lastCueTimestamp = nowMs;

  const ctx = getOrCreateAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === "suspended") {
      void ctx.resume();
    }

    const start = ctx.currentTime + 0.002;
    const duration = 0.062;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, start);
    masterGain.gain.exponentialRampToValueAtTime(0.022, start + 0.008);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    masterGain.connect(ctx.destination);

    // Subtle primary tone (E5-ish crystalline harmonic)
    const primaryOsc = ctx.createOscillator();
    primaryOsc.type = "sine";
    primaryOsc.frequency.setValueAtTime(640, start);
    primaryOsc.frequency.exponentialRampToValueAtTime(760, start + duration);
    primaryOsc.connect(masterGain);

    // Soft overtone layer for crisp editorial tactile resonance
    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.28, start);
    harmonicGain.connect(masterGain);

    const harmonicOsc = ctx.createOscillator();
    harmonicOsc.type = "triangle";
    harmonicOsc.frequency.setValueAtTime(1280, start);
    harmonicOsc.frequency.exponentialRampToValueAtTime(1520, start + duration);
    harmonicOsc.connect(harmonicGain);

    primaryOsc.start(start);
    harmonicOsc.start(start);
    primaryOsc.stop(start + duration + 0.005);
    harmonicOsc.stop(start + duration + 0.005);
  } catch {
    // Audio playback blocked or unsupported in environment
  }
}
