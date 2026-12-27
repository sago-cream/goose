import type { Preferences } from "./preferences";
import { pivot, strideLength, timing } from "./pixelMotion";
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
const distance = (4 * strideLength) / 64;
export const turnDuration = duration("turn");
const turnStart = timing.turn.slice(0, pivot).reduce((a, b) => a + b);
// Retract a partly raised glass or folded wing before starting the response.
export type Response = {
  action: Reply;
  clip: PixelClip;
  elapsed: number;
  minutes?: number;
};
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
            ? `Back in ${response.minutes ?? 5} ${response.minutes === 1 ? "minute" : "minutes"}`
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
    periods: { ...intervals },
    snoozeMinutes: 5,
    from: "22:00",
    until: "08:00",
    enabled: { water: true, posture: true },
    paused: false,
    pauseUntil: 0,
    quiet: true,
  };
}
export type Schedule = ReturnType<typeof schedule>;
export function configure(
  plan: Schedule,
  p: Preferences,
  now: number,
  initial = false,
) {
  for (const k of ["water", "posture"] as const) {
    const period = p[k] * minute;
    const enabled = k === "water" ? p.waterOn : p.postureOn;
    if (
      !initial &&
      (period !== plan.periods[k] || (enabled && !plan.enabled[k]))
    )
      plan[k] = now + period;
    plan.enabled[k] = enabled;
    plan.periods[k] = period;
  }
  plan.snoozeMinutes = p.snooze;
  plan.quiet = p.quiet;
  plan.from = p.from;
  plan.until = p.until;
}
export function quietHours(plan: Schedule, now: number) {
  const time = new Date(now).toTimeString().slice(0, 5);
  return (
    plan.quiet &&
    (plan.from < plan.until
      ? time >= plan.from && time < plan.until
      : time >= plan.from || time < plan.until)
  );
}
export function resting(plan: Schedule, now: number) {
  return plan.paused || quietHours(plan, now);
}
export function skipOverdue(plan: Schedule, now: number) {
  for (const kind of ["water", "posture"] as const)
    if (plan[kind] <= now) plan[kind] = now + plan.periods[kind];
}
export function togglePause(plan: Schedule, now: number) {
  plan.paused = !plan.paused;
  plan.pauseUntil = plan.paused ? now + 60 * minute : 0;
  if (!plan.paused) skipOverdue(plan, now);
}
export function expirePause(plan: Schedule, now: number) {
  // A zero deadline on an older saved pause means "until resumed".
  if (!plan.paused || !plan.pauseUntil || plan.pauseUntil > now) return false;
  togglePause(plan, now);
  return true;
}
function nextBreak(plan: Schedule): BreakKind | undefined {
  if (!plan.enabled.water) return plan.enabled.posture ? "posture" : undefined;
  return !plan.enabled.posture || plan.water < plan.posture
    ? "water"
    : "posture";
}
export function reminderStatus(plan: Schedule, now: number) {
  const kind = nextBreak(plan);
  if (!kind) return "Reminders off";
  if (plan.paused)
    return plan.pauseUntil
      ? `Paused for ${Math.ceil((plan.pauseUntil - now) / minute)} more min`
      : "Reminders paused";
  if (quietHours(plan, now)) return "Quiet until " + plan.until;
  const label = kind === "water" ? "Water" : "Posture";
  const remaining = Math.ceil((plan[kind] - now) / minute);
  if (remaining <= 0) return label + " break due";
  return `${label} break in ${remaining} min`;
}
export function due(plan: Schedule, now: number) {
  if (resting(plan, now)) return;
  const kind = nextBreak(plan);
  if (!kind || plan[kind] > now) return;
  // Consume stale deadlines together after sleep. Give nearby cues some space.
  for (const key of ["water", "posture"] as const) {
    if (plan[key] <= now) plan[key] = now + plan.periods[key];
    else plan[key] = Math.max(plan[key], now + 5 * minute);
  }
  return kind;
}
export function snooze(plan: Schedule, kind: BreakKind, now: number) {
  plan[kind] = now + plan.snoozeMinutes * minute;
  const other = kind === "water" ? "posture" : "water";
  plan[other] = Math.max(plan[other], plan[kind] + 5 * minute);
}
