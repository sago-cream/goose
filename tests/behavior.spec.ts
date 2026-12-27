import {
  frameStarts,
  GOOSE_RENDERING,
} from "../src/lib/goose/animationManifest";
import { pose, stride } from "../src/lib/goose/pixelMotion";
import { test, expect } from "@playwright/test";
import { Behavior, heldPose, gaitSpeed } from "../src/lib/goose/behavior";
import { createInitialGooseMotion } from "../src/lib/goose/motion";

const bounds = { width: 900, height: 640, floorY: 520 };
function setup() {
  const brain = new Behavior();
  let actor = createInitialGooseMotion(bounds);
  const seen = new Set<string>();
  function run(ms: number, quiet = false) {
    for (let left = ms; left > 0; left -= 20) {
      actor = brain.tick(actor, Math.min(20, left), bounds, quiet);
      seen.add(brain.stage?.clip ?? actor.state);
    }
  }
  return {
    brain,
    run,
    seen,
    get actor() {
      return actor;
    },
  };
}

test("a nearby cursor can be caught, released, petted or circled", () => {
  const pet = setup();
  const { brain, run, actor, seen } = pet;
  brain.point({ x: actor.x + 94, y: actor.y - 53 }, actor);
  run(4200);
  expect([...seen]).toEqual(["watch", "tiptoe", "chase", "snap", "carry"]);
  brain.point(undefined, pet.actor);
  expect(brain.stage).toBeUndefined();
  const friendly = setup();
  friendly.brain.point({ x: actor.x + 9, y: actor.y - 57 }, actor);
  friendly.run(550);
  expect(friendly.brain.stage?.clip).toBe("pet");
  const spin = setup();
  for (let i = 0; i <= 40; i++) {
    spin.brain.point(
      {
        x: actor.x + 73 * Math.cos(i * 0.3),
        y: actor.y - 37 + 73 * Math.sin(i * 0.3),
      },
      actor,
    );
    spin.run(20);
  }
  expect(spin.brain.stage?.clip).toBe("dizzy");
});
test("handling, missed chases, rest and quiet calls have bounded sequences", () => {
  expect([100, 900, 2100, 5500, 8100].map((t) => heldPose(t).clip)).toEqual([
    "pickup",
    "kick",
    "struggle",
    "dangle",
    "struggle",
  ]);
  const pet = setup();
  const { brain, run, seen } = pet;
  brain.drop(pet.actor, 3200);
  run(4900);
  expect([...seen].slice(0, 2)).toEqual(["land", "blank"]);
  for (let i = 0; i < 3; i++) {
    brain.preview("skid", pet.actor, bounds);
    run(925);
  }
  expect(brain.stage?.clip).toBe("stare");
  const rest = setup();
  rest.brain.ignored = 2;
  rest.brain.nextChoice = 0;
  rest.run(30000);
  expect([...rest.seen]).toEqual(
    expect.arrayContaining(["sit", "sleep", "wake"]),
  );
  expect(rest.brain.takeCall()).toBeUndefined();
  for (const quiet of [false, true]) {
    const call = setup();
    call.brain.nextCall = 0;
    call.run(20, quiet);
    expect(!!call.brain.takeCall()).toBe(!quiet);
    expect(call.brain.nextCall).toBeGreaterThanOrEqual(480000);
  }
});
test("idle overlay sleeps between frames", async ({ page }) => {
  await page.clock.install();
  await page.goto("/?overlay");
  await page.locator(".pet-sprite").waitFor();
  await page.clock.pauseAt(
    new Date((await page.evaluate(() => Date.now())) + 100),
  );
  await page.evaluate(() => {
    const timeout = window.setTimeout,
      frame = window.requestAnimationFrame;
    const count = { timers: 0, frames: 0 };
    Object.assign(window, { count });
    window.setTimeout = ((
      fn: TimerHandler,
      delay?: number,
      ...args: unknown[]
    ) => {
      count.timers++;
      return timeout(fn, delay, ...args);
    }) as typeof window.setTimeout;
    window.requestAnimationFrame = (fn) => {
      count.frames++;
      return frame(fn);
    };
  });
  await page.clock.runFor(1000);
  const result = await page.evaluate(
    () =>
      (window as unknown as { count: { timers: number; frames: number } })
        .count,
  );
  console.log("idle scheduling over 1s", result);
  expect(result.frames).toBe(0);
  expect(result.timers).toBeGreaterThan(0);
  expect(result.timers).toBeLessThanOrEqual(10);
});

test("takeoff waits for push-off and lands before settling", () => {
  for (const clip of ["hop", "flutter", "glide"] as const) {
    const { brain, actor } = setup();
    const bird = { ...actor, y: 330 };
    brain.preview(clip, bird, bounds);
    const motion = brain.stage!;
    const load = frameStarts(clip)[3];
    const planted = brain.tick(bird, load, bounds);
    expect([planted.x, planted.y]).toEqual([bird.x, bird.y]);
    const airborne = brain.tick(planted, motion.duration / 2 - load, bounds);
    expect(airborne.x).toBeGreaterThan(bird.x);
    const landed = brain.tick(airborne, motion.duration / 2, bounds);
    expect([landed.x, landed.y]).toEqual([motion.toX, motion.toY]);
    expect(brain.stage?.clip).toBe("land");
    brain.tick(landed, brain.stage!.duration, bounds);
    expect(brain.stage?.clip).toBe("perch");
  }
});

test("the support foot stays within one sprite pixel across each step", () => {
  for (const clip of [
    "walk",
    "run",
    "follow",
    "tiptoe",
    "chase",
    "carry",
  ] as const) {
    const times = frameStarts(clip);
    for (const side of [1, -1]) {
      const positions = times
        .slice(0, 16)
        .map((ms, i) => {
          const p = pose(clip, i);
          if (side * p.lift > 0 || p.jump > 0.5) return;
          return (
            (gaitSpeed(clip) * ms) / (2 * GOOSE_RENDERING.spriteScale) +
            Math.round(28 + (p.step * side * stride(clip)) / 2)
          );
        })
        .filter((x) => x !== undefined);
      // The far foot at frame zero is starting its support phase. The
      // near foot at frame zero is just leaving the previous step.
      if (side === 1) positions.shift();
      expect(positions.length).toBeGreaterThan(2);
      expect(
        Math.max(...positions) - Math.min(...positions),
      ).toBeLessThanOrEqual(1.1);
    }
  }
});

test("the confused errand returns home and a loud call startles its owner", () => {
  const errand = setup();
  const home = errand.actor.x;
  errand.brain.preview("forgot", errand.actor, bounds);
  errand.run(7400);
  expect([...errand.seen].slice(0, 3)).toEqual(["walk", "forgot", "turn"]);
  expect(errand.actor.x).toBeCloseTo(home);
  const loud = setup();
  loud.brain.preview("startled", loud.actor, bounds);
  expect(loud.brain.takeCall()).toBe("huh");
  loud.run(950);
  expect(loud.brain.stage?.clip).toBe("startled");
  expect(loud.brain.takeCall()).toBeUndefined();
});
test("test catch flies to the pointer, holds briefly and releases on movement", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("button", { name: "Show desktop pet" }).click();
  await page.clock.pauseAt(
    new Date((await page.evaluate(() => Date.now())) + 200),
  );
  const goose = page.locator(".pet-sprite");
  await page.getByRole("button", { name: "Catch my cursor once" }).click();
  await page.mouse.move(510, 300);
  await page.clock.runFor(1800);
  await expect(goose).toHaveAttribute("data-motion", "flutter");
  await page.clock.runFor(1750);
  await expect(goose).toHaveAttribute("data-motion", "carry");
  await page.clock.runFor(1900);
  await expect(goose).toHaveAttribute("data-motion", "carry");
  await page.clock.runFor(750);
  await expect(goose).toHaveAttribute("data-motion", "caught");
  await page.mouse.move(560, 300);
  await page.clock.runFor(100);
  await expect(goose).not.toHaveAttribute("data-motion", "caught");
});
