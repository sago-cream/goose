import {
  defaultYaw,
  pivot,
  strideLength,
  timing,
  viewScale,
} from "./pixelMotion";
import type { PixelClip } from "./types";

export type BreakKind = "water" | "posture";
export type Reply = "done" | "snooze" | "dismiss";
export const prompt = {
  water: "Take a sip of water",
  posture: "Sit tall and relax your shoulders",
};
const duration = (clip: PixelClip) => timing[clip].reduce((a, b) => a + b);
const tilt = timing.wait.slice(4, 12).reduce((a, b) => a + b);
const approach = duration("walk") * 2;
const distance = (4 * strideLength * Math.cos(defaultYaw) * viewScale) / 64;
export const turnDuration = duration("turn");
const turnStart = timing.turn.slice(0, pivot).reduce((a, b) => a + b);
// Retract a partly raised glass or folded wing before starting the response.
export type Response = { action: Reply; clip: PixelClip; elapsed: number };
export function cue(
  kind: BreakKind,
  time: number,
  response?: Response,
  demo = false,
) {
  const frame = (
    clip: PixelClip,
    message = "",
    travel = distance,
    reverse = false,
    finished = false,
  ) => ({ clip, elapsed: time, message, travel, reverse, finished });
  // During a long wait, repeat just the middle head tilt and blink.
  function waiting(total: number) {
    const entry = timing.wait.slice(0, 4).reduce((a, b) => a + b);
    const loop = tilt;
    const lengthExit = duration("wait") - entry - loop;
    const remaining = total - time;
    if (remaining <= lengthExit) time = duration("wait") - remaining;
    else if (time >= entry) time = entry + ((time - entry) % loop);
    return frame("wait", prompt[kind]);
  }
  // A negative lead-in lets an outward-facing goose pivot before approaching.
  if (time < 0) {
    time += turnDuration;
    return frame("turn", "", 0, time < turnStart);
  }
  if (!response) {
    if (time < approach) return frame("walk", "", (distance * time) / approach);
    time -= approach;
    if (time < duration("alert")) return frame("alert");
    time -= duration("alert");
    const show = kind === "water" ? "hydrate" : "posture";
    if (time < duration(show)) return frame(show, prompt[kind]);
    time -= duration(show);
    const wait = duration("wait") + (demo ? 0 : 3) * tilt;
    if (time < wait) return waiting(wait);
    time -= wait;
    if (time < duration("honk")) return frame("honk", prompt[kind]);
    time -= duration("honk");
    const last = duration("wait") + (demo ? 1 : 6) * tilt;
    if (time < last) return waiting(last);
    time -= last;
  } else {
    const { action: reply, clip, elapsed } = response;
    const length = duration(clip);
    const offset = elapsed % length;
    const target = offset < length / 2 ? 0 : length;
    const settle = Math.min(360, Math.abs(target - offset));
    if (time < settle) {
      time = offset + ((target - offset) * time) / settle;
      return frame(clip);
    }
    time -= settle;
    const reaction = reply === "done" ? "cheer" : "idle";
    const hold = reply === "done" ? duration("cheer") : 950;
    if (time < hold)
      return frame(
        reaction,
        reply === "done"
          ? "Nicely done!"
          : reply === "snooze"
            ? "Back in 5 minutes"
            : "",
      );
    time -= hold;
  }
  if (time < duration("turn"))
    return frame("turn", "", distance, time >= turnStart);
  time -= duration("turn");
  return frame(
    "walk",
    "",
    distance * Math.max(0, 1 - time / approach),
    true,
    time >= approach,
  );
}

const minute = 60000;
export const intervals = { water: 40 * minute, posture: 30 * minute };
export function schedule(now: number) {
  return {
    water: now + intervals.water,
    posture: now + intervals.posture,
    paused: false,
    quiet: true,
  };
}
export type Schedule = ReturnType<typeof schedule>;
export function resting(plan: Schedule, now: number) {
  const hour = new Date(now).getHours();
  return plan.paused || (plan.quiet && (hour >= 22 || hour < 8));
}
export function due(plan: Schedule, now: number) {
  if (resting(plan, now)) return;
  const kind = plan.water < plan.posture ? "water" : "posture";
  if (plan[kind] > now) return;
  // Consume stale deadlines together after sleep. Give nearby cues some space.
  for (const key of ["water", "posture"] as const) {
    if (plan[key] <= now) plan[key] = now + intervals[key];
    else plan[key] = Math.max(plan[key], now + 5 * minute);
  }
  return kind;
}
export function snooze(plan: Schedule, kind: BreakKind, now: number) {
  plan[kind] = now + 5 * minute;
  const other = kind === "water" ? "posture" : "water";
  plan[other] = Math.max(plan[other], now + 10 * minute);
}
