import type { GooseAnimationKey } from "./types";

export const GOOSE_RENDERING = {
  minimumViewportWidth: 220,
  minimumViewportHeight: 180,
  spriteScale: 0.6,
  floorOffset: 120,
  framesPerSecond: {
    idle: 4.2,
    walk: 7.8,
    turn: 7.2,
    inspect: 4.8,
    honk: 7.2,
    hydrate: 6,
    alert: 7.2,
  },
} as const;

export const animationFrames = {
  idle: [
    "goose_actions_0",
    "goose_actions_1",
    "goose_actions_2",
    "goose_actions_3",
  ],
  walk: [
    "goose_walk_0",
    "goose_walk_1",
    "goose_walk_2",
    "goose_walk_3",
    "goose_walk_4",
    "goose_walk_5",
    "goose_walk_6",
    "goose_walk_7",
  ],
  turn: [
    "goose_actions_4",
    "goose_actions_5",
    "goose_actions_6",
    "goose_actions_7",
  ],
  inspect: [
    "goose_actions_8",
    "goose_actions_9",
    "goose_actions_10",
    "goose_actions_11",
  ],
  honk: [
    "goose_reminders_0",
    "goose_reminders_1",
    "goose_reminders_2",
    "goose_reminders_3",
    "goose_reminders_4",
    "goose_reminders_5",
  ],
  hydrate: [
    "goose_reminders_6",
    "goose_reminders_7",
    "goose_reminders_8",
    "goose_reminders_9",
    "goose_reminders_10",
  ],
  alert: [
    "goose_reminders_10",
    "goose_reminders_11",
    "goose_reminders_12",
    "goose_reminders_13",
  ],
} satisfies Record<GooseAnimationKey, string[]>;

export function frameAt(clip: GooseAnimationKey, elapsedMs: number) {
  const fps = GOOSE_RENDERING.framesPerSecond[clip];
  return Math.floor((elapsedMs * fps) / 1000) % animationFrames[clip].length;
}
