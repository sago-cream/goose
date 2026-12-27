import type { Call } from "./behavior";
import { frameStarts } from "./animationManifest";

// Start the reed on the opening jaw, after the anticipation frames.
const onset: Record<Call, number> = {
  chirp: 5,
  honk: 5,
  double: 3,
  long: 3,
  huh: 4,
  muffled: 4,
  sleepy: 4,
};

// Short breath-driven calls. A vibrating reed feeds two resonant formants.
// Generate on demand and release the audio device between encounters.
const voices: Record<Call, [number, number, number, number]> = {
  chirp: [430, 690, 0.135, 0.08],
  honk: [260, 395, 0.25, 0.12],
  double: [300, 470, 0.17, 0.1],
  long: [210, 365, 0.82, 0.12],
  huh: [226, 472, 0.28, 0.16],
  muffled: [190, 265, 0.24, 0.08],
  sleepy: [220, 182, 0.47, 0.07],
};
export class Voice {
  private audio?: AudioContext;
  private timer?: ReturnType<typeof setTimeout>;
  close() {
    clearTimeout(this.timer);
    void this.audio?.close();
    this.audio = undefined;
  }
  play(call: Call, speed = 1, volume = 1) {
    if (typeof AudioContext === "undefined") return;
    try {
      this.audio ??= new AudioContext();
    } catch {
      return;
    }
    const audio = this.audio;
    const delay = speed > 0 ? frameStarts(call)[onset[call]] / 1000 / speed : 0;
    if (audio.state === "suspended") void audio.resume().catch(() => {});
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.close(), 1800 + delay * 1000);
    const [base, peak, length, gainLevel] = voices[call];
    const level = gainLevel * volume;
    for (const offset of call === "double" ? [0, 0.36 / (speed || 1)] : [0]) {
      const t = audio.currentTime + delay + offset;
      const reed = audio.createOscillator(),
        gain = audio.createGain();
      reed.type = "sawtooth";
      const pitch = base * (0.97 + Math.random() * 0.06);
      reed.frequency.setValueAtTime(pitch, t);
      reed.frequency.exponentialRampToValueAtTime(peak, t + 0.32 * length);
      reed.frequency.exponentialRampToValueAtTime(
        call === "huh" ? peak * 0.88 : pitch * 0.84,
        t + length,
      );
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(level, t + 0.025);
      gain.gain.linearRampToValueAtTime(level * 0.8, t + length * 0.72);
      gain.gain.linearRampToValueAtTime(0, t + length);
      for (const freq of [peak * 1.7, peak * 3.8]) {
        const filter = audio.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = freq;
        filter.Q.value = 3;
        reed.connect(filter).connect(gain);
      }
      gain.connect(audio.destination);
      reed.start(t);
      reed.stop(t + length + 0.01);
    }
  }
}
