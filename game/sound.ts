let ctx: AudioContext | null = null;
let lastUiSoundAt = 0;

type SoundKind = "tap" | "confirm" | "reward" | "navigate" | "warning";

function audioContext() {
  if (typeof window === "undefined" || typeof AudioContext === "undefined") return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Small synthesized tones keep the game independent of downloaded sound assets. */
function tone(
  context: AudioContext,
  frequency: number,
  endFrequency: number,
  start: number,
  duration: number,
  volume: number,
  wave: OscillatorType = "sine",
) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequency, start);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume), start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.015);
}

export function playGameSound(kind: SoundKind = "tap") {
  try {
    const context = audioContext();
    if (!context) return;
    const now = context.currentTime;
    // Prevent rapid navigation/tap bursts from becoming noisy.
    if (kind === "tap" && now - lastUiSoundAt < 0.065) return;
    lastUiSoundAt = now;
    if (kind === "tap") {
      tone(context, 185, 76, now, 0.105, 0.075);
    } else if (kind === "confirm") {
      tone(context, 520, 740, now, 0.095, 0.045);
      tone(context, 780, 920, now + 0.055, 0.11, 0.035);
    } else if (kind === "reward") {
      tone(context, 520, 680, now, 0.12, 0.05);
      tone(context, 680, 880, now + 0.095, 0.14, 0.045);
      tone(context, 880, 1120, now + 0.19, 0.19, 0.035);
    } else if (kind === "navigate") {
      tone(context, 330, 440, now, 0.075, 0.025);
    } else {
      tone(context, 240, 150, now, 0.13, 0.045, "triangle");
    }
  } catch {
    // Audio is an enhancement, never a gameplay requirement.
  }
}

/** Backwards-compatible ball touch sound. Call only after a successful touch. */
export function playTapSound() {
  playGameSound("tap");
}
