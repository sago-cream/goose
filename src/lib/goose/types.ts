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
  | "tiptoe"
  | "chase"
  | "snap"
  | "carry"
  | "skid"
  | "dizzy"
  | "pet"
  | "lost"
  | "pickup"
  | "kick"
  | "struggle"
  | "dangle"
  | "land"
  | "shake"
  | "blank"
  | "chirp"
  | "double"
  | "long"
  | "huh"
  | "muffled"
  | "sleepy"
  | "stare"
  | "forgot"
  | "hesitate"
  | "late"
  | "oops"
  | "startled"
  | "nod"
  | "caught";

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
