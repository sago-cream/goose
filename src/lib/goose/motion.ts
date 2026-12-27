import { pivot, strideLength, viewScale, defaultYaw } from "./pixelMotion";
import { frameStarts, GOOSE_RENDERING } from "./animationManifest";
import type {
  GooseDirection,
  GooseMotionBounds,
  GooseMotionSnapshot,
} from "./types";

const cycle = (clip: GooseMotionSnapshot["state"]) =>
  frameStarts("sculpt", clip).at(-1)!;
const turnFrames = frameStarts("sculpt", "turn");
// Two strides per loop, with two atlas pixels per model pixel.
const walkSpeed =
  (2 *
    strideLength *
    Math.cos(defaultYaw) *
    viewScale *
    2 *
    GOOSE_RENDERING.spriteScale *
    1000) /
  cycle("walk");
const SIDE_PADDING = 56;
const ARRIVAL_DISTANCE = 2;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function usableWidth(bounds: GooseMotionBounds): number {
  return Math.max(bounds.width - SIDE_PADDING * 2, 1);
}

function maxX(bounds: GooseMotionBounds): number {
  return Math.max(bounds.width - SIDE_PADDING, SIDE_PADDING);
}

function pickTargetX(bounds: GooseMotionBounds): number {
  return SIDE_PADDING + Math.random() * usableWidth(bounds);
}

function settleAtFloor(
  snapshot: GooseMotionSnapshot,
  bounds: GooseMotionBounds,
): GooseMotionSnapshot {
  return {
    ...snapshot,
    x: clamp(snapshot.x, SIDE_PADDING, maxX(bounds)),
    y: bounds.floorY,
    targetX: clamp(snapshot.targetX, SIDE_PADDING, maxX(bounds)),
  };
}

function nextIdleState(
  snapshot: GooseMotionSnapshot,
  bounds: GooseMotionBounds,
): GooseMotionSnapshot {
  return {
    ...settleAtFloor(snapshot, bounds),
    targetX: snapshot.x,
    speed: 0,
    state: "idle",
    stateTimerMs: 0,
    stateDurationMs: randomBetween(1400, 3600),
  };
}

function nextInspectState(
  snapshot: GooseMotionSnapshot,
  bounds: GooseMotionBounds,
): GooseMotionSnapshot {
  return {
    ...settleAtFloor(snapshot, bounds),
    targetX: snapshot.x,
    speed: 0,
    state: "inspect",
    stateTimerMs: 0,
    stateDurationMs: cycle("inspect"),
  };
}

function nextHonkState(
  snapshot: GooseMotionSnapshot,
  bounds: GooseMotionBounds,
): GooseMotionSnapshot {
  return {
    ...settleAtFloor(snapshot, bounds),
    targetX: snapshot.x,
    speed: 0,
    state: "honk",
    stateTimerMs: 0,
    stateDurationMs: cycle("honk"),
  };
}

function nextHydrateState(
  snapshot: GooseMotionSnapshot,
  bounds: GooseMotionBounds,
): GooseMotionSnapshot {
  return {
    ...settleAtFloor(snapshot, bounds),
    targetX: snapshot.x,
    speed: 0,
    state: "hydrate",
    stateTimerMs: 0,
    stateDurationMs: cycle("hydrate"),
  };
}

function createWalkSnapshot(
  snapshot: GooseMotionSnapshot,
  bounds: GooseMotionBounds,
  targetX: number,
  direction: GooseDirection,
): GooseMotionSnapshot {
  return {
    ...settleAtFloor(snapshot, bounds),
    targetX,
    direction,
    speed: walkSpeed,
    state: "walk",
    stateTimerMs: 0,
    stateDurationMs: randomBetween(3200, 5400),
  };
}

function nextWalkState(
  snapshot: GooseMotionSnapshot,
  bounds: GooseMotionBounds,
): GooseMotionSnapshot {
  const targetX = pickTargetX(bounds);
  const direction: GooseDirection = targetX >= snapshot.x ? 1 : -1;

  if (direction !== snapshot.direction) {
    return {
      ...settleAtFloor(snapshot, bounds),
      targetX,
      speed: walkSpeed,
      state: "turn",
      stateTimerMs: 0,
      stateDurationMs: turnFrames[turnFrames.length - 1],
    };
  }

  return createWalkSnapshot(snapshot, bounds, targetX, direction);
}

function resumeWalkAfterTurn(
  snapshot: GooseMotionSnapshot,
  bounds: GooseMotionBounds,
): GooseMotionSnapshot {
  return {
    ...settleAtFloor(snapshot, bounds),
    direction: snapshot.targetX >= snapshot.x ? 1 : -1,
    speed: snapshot.speed || walkSpeed,
    state: "walk",
    stateTimerMs: 0,
    stateDurationMs: randomBetween(3200, 5400),
  };
}

function nextAmbientState(
  snapshot: GooseMotionSnapshot,
  bounds: GooseMotionBounds,
): GooseMotionSnapshot {
  const roll = Math.random();

  if (roll > 0.88) {
    return nextHydrateState(snapshot, bounds);
  }

  if (roll > 0.72) {
    return nextHonkState(snapshot, bounds);
  }

  if (roll > 0.38) {
    return nextInspectState(snapshot, bounds);
  }

  return nextIdleState(snapshot, bounds);
}

export function createInitialGooseMotion(
  bounds: GooseMotionBounds,
): GooseMotionSnapshot {
  const initialX = SIDE_PADDING + usableWidth(bounds) * 0.3;

  return {
    x: initialX,
    y: bounds.floorY,
    targetX: initialX,
    speed: 0,
    direction: 1,
    state: "idle",
    stateTimerMs: 0,
    stateDurationMs: 1600,
  };
}

export function reconcileGooseMotionBounds(
  snapshot: GooseMotionSnapshot,
  bounds: GooseMotionBounds,
): GooseMotionSnapshot {
  return settleAtFloor(snapshot, bounds);
}

export function tickGooseMotion(
  snapshot: GooseMotionSnapshot,
  deltaMs: number,
  bounds: GooseMotionBounds,
): GooseMotionSnapshot {
  const deltaSeconds = deltaMs / 1000;
  let nextSnapshot: GooseMotionSnapshot = {
    ...snapshot,
    y: bounds.floorY,
    stateTimerMs: snapshot.stateTimerMs + deltaMs,
  };

  if (nextSnapshot.state === "turn") {
    if (nextSnapshot.stateTimerMs >= nextSnapshot.stateDurationMs) {
      return resumeWalkAfterTurn(nextSnapshot, bounds);
    }

    // Switch sides during the symmetrical rear pose.
    if (nextSnapshot.stateTimerMs >= turnFrames[pivot]) {
      nextSnapshot.direction = nextSnapshot.targetX >= nextSnapshot.x ? 1 : -1;
    }
    return settleAtFloor(nextSnapshot, bounds);
  }

  if (nextSnapshot.state === "walk") {
    const distance = nextSnapshot.targetX - nextSnapshot.x;
    const direction: GooseDirection = distance >= 0 ? 1 : -1;
    const travel = Math.min(
      Math.abs(distance),
      nextSnapshot.speed * deltaSeconds,
    );

    nextSnapshot = {
      ...nextSnapshot,
      direction,
      x: nextSnapshot.x + direction * travel,
    };

    if (
      Math.abs(nextSnapshot.targetX - nextSnapshot.x) <= ARRIVAL_DISTANCE ||
      nextSnapshot.stateTimerMs >= nextSnapshot.stateDurationMs
    ) {
      return nextAmbientState(nextSnapshot, bounds);
    }

    return settleAtFloor(nextSnapshot, bounds);
  }

  if (nextSnapshot.stateTimerMs < nextSnapshot.stateDurationMs) {
    return settleAtFloor(nextSnapshot, bounds);
  }

  if (
    nextSnapshot.state === "inspect" ||
    nextSnapshot.state === "honk" ||
    nextSnapshot.state === "hydrate"
  ) {
    return Math.random() > 0.35
      ? nextWalkState(nextSnapshot, bounds)
      : nextIdleState(nextSnapshot, bounds);
  }

  return Math.random() > 0.25
    ? nextWalkState(nextSnapshot, bounds)
    : nextAmbientState(nextSnapshot, bounds);
}
