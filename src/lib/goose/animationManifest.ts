import { timing } from "./pixelMotion";
import { isCompanion, isClassic, type Classic, type Skin } from "./flock";
import type { GooseAnimationKey, PixelClip } from "./types";

export const GOOSE_RENDERING = {
  minimumViewportWidth: 220,
  minimumViewportHeight: 180,
  spriteScale: 0.6,
  floorOffset: 120,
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

// Exposure times in milliseconds. Longer holds emphasize a planted foot,
// anticipation before a jump, or the hover at the top of an arc.
const exposures: Record<
  Exclude<Skin, Classic | "sculpt">,
  Record<GooseAnimationKey, number[]>
> = {
  pip: {
    idle: [580, 180, 85, 190],
    walk: [110, 115, 55, 95, 90, 50, 85, 60],
    turn: [130, 70, 270, 100],
    inspect: [110, 80, 230, 100],
    honk: [95, 85, 100, 65, 60, 140],
    hydrate: [140, 90, 180, 80, 100],
    alert: [150, 110, 60, 140],
  },
  ink: {
    idle: [850, 520, 90, 320],
    walk: [180, 155, 225, 105, 195, 140, 210, 110],
    turn: [160, 130, 480, 150],
    inspect: [220, 170, 420, 180],
    honk: [140, 150, 270, 150, 110, 180],
    hydrate: [210, 160, 350, 210, 160],
    alert: [180, 330, 150, 240],
  },
  fold: {
    idle: [470, 140, 100, 340],
    walk: [160, 65, 85, 125, 70, 110, 75, 80],
    turn: [200, 55, 210, 80],
    inspect: [160, 65, 270, 80],
    honk: [120, 65, 130, 65, 100, 90],
    hydrate: [170, 85, 210, 100, 140],
    alert: [175, 140, 75, 200],
  },
  brick: {
    idle: [850, 180, 130, 430],
    walk: [160, 200, 120, 75, 160, 200, 120, 75],
    turn: [240, 105, 310, 160],
    inspect: [240, 140, 370, 170],
    honk: [140, 200, 140, 90, 90, 210],
    hydrate: [180, 150, 250, 110, 200],
    alert: [190, 270, 120, 190],
  },
  wisp: {
    idle: [420, 550, 160, 430],
    walk: [145, 180, 230, 190, 145, 180, 230, 190],
    turn: [190, 210, 350, 210],
    inspect: [240, 250, 320, 240],
    honk: [170, 180, 230, 240, 190, 150],
    hydrate: [210, 270, 340, 270, 210],
    alert: [220, 310, 280, 210],
  },
};

const classicTiming: Record<GooseAnimationKey, number[]> = {
  idle: [760, 340, 95, 280],
  walk: [110, 90, 120, 90, 110, 90, 120, 90],
  turn: [90, 100, 140, 90],
  inspect: [220, 160, 360, 150],
  honk: [130, 95, 135, 90, 90, 170],
  hydrate: [210, 150, 250, 140, 220],
  alert: [210, 180, 140, 190],
};
const cadence: Record<Classic, number> = {
  goose: 1,
  tuft: 0.92,
  biscuit: 1.08,
  pebble: 1.04,
};

export function frameStarts(skin: Skin, clip: PixelClip) {
  const legacy = clip in animationFrames ? (clip as GooseAnimationKey) : "idle";
  const starts = [0];
  const durations = isCompanion(skin)
    ? timing[clip]
    : isClassic(skin)
      ? classicTiming[legacy].map((ms) => Math.round(ms * cadence[skin]))
      : exposures[skin][legacy];
  for (const duration of durations)
    starts.push(starts[starts.length - 1] + duration);
  return starts;
}

export function frameAt(starts: number[], elapsedMs: number) {
  const time = elapsedMs % starts[starts.length - 1];
  return starts.findIndex((end) => end > time) - 1;
}
