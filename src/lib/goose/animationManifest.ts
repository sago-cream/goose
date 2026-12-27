import { timing } from "./pixelMotion";
import type { PixelClip } from "./types";

export const GOOSE_RENDERING = {
  minimumViewportWidth: 220,
  minimumViewportHeight: 180,
  spriteScale: 0.6,
  floorOffset: 120,
} as const;

const offsets = new Map<PixelClip, number[]>();
export function frameStarts(clip: PixelClip) {
  const cached = offsets.get(clip);
  if (cached) return cached;
  const starts = [0];
  const durations = timing[clip];
  for (const duration of durations)
    starts.push(starts[starts.length - 1] + duration);
  offsets.set(clip, starts);
  return starts;
}

export function frameAt(starts: number[], elapsedMs: number) {
  const time = elapsedMs % starts[starts.length - 1];
  return starts.findIndex((end) => end > time) - 1;
}
