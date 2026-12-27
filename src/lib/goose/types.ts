export type GooseDirection = -1 | 1;
export type GooseMotionState = "idle" | "walk" | "turn" | "inspect";
export type GooseAnimationKey = GooseMotionState | "alert" | "hydrate" | "honk";
export type PixelClip =
  | GooseAnimationKey
  | "posture"
  | "wait"
  | "cheer"
  | "run"
  | "preen"
  | "sit"
  | "sleep"
  | "wake"
  | "hop"
  | "flutter"
  | "glide"
  | "perch"
  | "peek"
  | "watch"
  | "follow"
  | "stalk"
  | "chase"
  | "snap"
  | "carry"
  | "skid"
  | "dizzy"
  | "pet"
  | "tantrum"
  | "pickup"
  | "kick"
  | "struggle"
  | "dangle"
  | "land"
  | "shake"
  | "glare"
  | "chirp"
  | "double"
  | "long"
  | "angry"
  | "muffled"
  | "sleepy";

export interface BootstrapState {
  appName: string;
  platform: string;
  hydrationIntervalMinutes: number;
  postureIntervalMinutes: number;
  cursorInteractionsEnabled: boolean;
  overlayMode: string;
  nextMilestone: string;
}

export interface GooseMotionBounds {
  width: number;
  height: number;
  floorY: number;
}

export interface GooseMotionSnapshot {
  x: number;
  y: number;
  targetX: number;
  speed: number;
  direction: GooseDirection;
  state: GooseMotionState;
  stateTimerMs: number;
  stateDurationMs: number;
}
