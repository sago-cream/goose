import { defaults } from "../src/lib/goose/preferences";
import { Behavior } from "../src/lib/goose/behavior";
import { createInitialGooseMotion } from "../src/lib/goose/motion";
import { test, expect } from "@playwright/test";
import {
  due,
  configure,
  snooze,
  schedule,
  togglePause,
  expirePause,
  quietHours,
  reminderStatus,
  skipOverdue,
} from "../src/lib/goose/reminders";

test("pause expires without silencing daytime calls or replaying old breaks", () => {
  const now = new Date(2026, 11, 28, 11).getTime();
  const plan = schedule(now);
  plan.enabled.posture = false;
  expect(reminderStatus(plan, now)).toBe("Water break in 40 min");
  expect(due(plan, now + 31 * 60000)).toBeUndefined();
  togglePause(plan, now);
  expect(quietHours(plan, now)).toBe(false);
  const end = now + 3600000;
  expect(expirePause(plan, end - 1)).toBe(false);
  expect(due(plan, end - 1)).toBeUndefined();
  expect(expirePause(plan, end)).toBe(true);
  expect(due(plan, end)).toBeUndefined();
  expect(due(plan, end + 40 * 60000)).toBe("water");
  plan.enabled.water = false;
  expect(reminderStatus(plan, end)).toBe("Reminders off");
  expect(due(plan, end + 2 * 3600000)).toBeUndefined();
  plan.enabled.posture = true;
  skipOverdue(plan, end + 2 * 3600000);
  expect(due(plan, end + 2 * 3600000)).toBeUndefined();
});

test("native overlay registers only the visible reply buttons and synchronizes the menu", async ({
  page,
}) => {
  await page.clock.install();
  await page.addInitScript(() => {
    localStorage.setItem(
      "goose.reminders.v1",
      JSON.stringify({
        water: Date.now() - 1,
        posture: Date.now() + 900000,
        quiet: false,
        paused: false,
      }),
    );
    Object.assign(window, {
      isTauri: true,
      __TAURI_INTERNALS__: {
        transformCallback: (fn: unknown) => fn,
        async invoke(
          id: string,
          args: {
            event: string;
            handler: (e: { payload: string }) => void;
            state: unknown;
            buttons: unknown;
          },
        ) {
          if (id === "plugin:event|listen" && args.event === "goose-action") {
            window.addEventListener("tray-action", (event) =>
              args.handler({ payload: (event as CustomEvent).detail }),
            );
          }
          if (id === "presenting") return false;
          if (id === "tray_state")
            document.documentElement.dataset.tray = JSON.stringify(args.state);
          if (id === "pet_target")
            document.documentElement.dataset.buttons = JSON.stringify(
              args.buttons,
            );
          return 1;
        },
      },
    });
  });
  await page.goto("/");
  const menu = async () =>
    page.evaluate(() => JSON.parse(document.documentElement.dataset.tray!));
  const action = async (id: string) =>
    page.evaluate((id) => {
      window.dispatchEvent(new CustomEvent("tray-action", { detail: id }));
    }, id);
  await page.locator(".pet-sprite").waitFor();
  await page.clock.runFor(4800);
  expect(await menu()).toMatchObject({ pending: "water", busy: true });
  const buttons = page.locator("aside button");
  await expect(buttons).toHaveCount(3);
  const geometry = await buttons.evaluateAll((nodes) =>
    nodes.map((n) => {
      const { left, top, right, bottom } = n.getBoundingClientRect();
      return [left, top, right, bottom].map((v) => v * devicePixelRatio);
    }),
  );
  expect(
    await page.evaluate(() =>
      JSON.parse(document.documentElement.dataset.buttons!),
    ),
  ).toEqual(geometry);
  await page.getByRole("button", { name: "Done" }).click();
  await page.clock.runFor(550);
  await expect(page.locator("aside")).toHaveText("Nicely done!");
  expect(await menu()).toMatchObject({ pending: null, busy: true });
  expect(
    await page.evaluate(() => document.documentElement.dataset.buttons),
  ).toBe("null");
  await page.clock.runFor(6000);
  expect((await menu()).busy).toBe(false);
  const settings = await page.context().newPage();
  await settings.addInitScript(() => {
    Object.assign(window, {
      isTauri: true,
      __TAURI_INTERNALS__: {
        transformCallback: () => 1,
        async invoke() {
          return 0;
        },
      },
    });
  });
  await settings.goto("/?settings");
  await settings
    .getByLabel("Water interval")
    .selectOption({ label: "Every 15 min" });
  await settings.getByLabel("Snooze").selectOption({ label: "10 min" });
  await expect.poll(async () => (await menu()).snooze).toBe(10);
  await settings.getByRole("checkbox", { name: "Water" }).uncheck();
  await expect.poll(async () => (await menu()).water).toBe(false);
  await settings.getByRole("button", { name: "Personality" }).click();
  await settings.getByLabel("Goose size").selectOption("Large");
  await expect
    .poll(async () =>
      Math.round((await page.locator(".pet-sprite").boundingBox())!.width),
    )
    .toBe(115);
  await settings.reload();
  await expect(settings.getByLabel("Water interval")).toHaveValue("15");
  await expect(
    settings.getByRole("checkbox", { name: "Water" }),
  ).not.toBeChecked();
  await settings.close();
  await action("pause");
  expect(await menu()).toMatchObject({
    water: false,
    posture: true,
    paused: true,
  });
  await action("hide");
  expect((await menu()).status).toBe("Goose is hidden");
  await page.clock.fastForward(3700000);
  await action("show");
  expect(await menu()).toMatchObject({
    pending: null,
    paused: false,
    water: false,
  });
  expect((await menu()).status).toMatch(/Posture break in/);
});

test("custom intervals, snooze and daytime quiet hours", () => {
  const now = new Date(2026, 2, 1, 11).getTime();
  const plan = schedule(now);
  configure(
    plan,
    { ...defaults, water: 10, snooze: 15, from: "12:00", until: "13:30" },
    now,
  );
  expect(due(plan, now + 600000)).toBe("water");
  expect(plan.water).toBe(now + 1200000);
  snooze(plan, "water", now + 600000);
  expect(plan.water).toBe(now + 25 * 60000);
  expect(quietHours(plan, now + 3600000)).toBe(true);
  expect(quietHours(plan, now + 150 * 60000)).toBe(false);
});

test("stay put and silent random calls survive a long idle session", () => {
  const bounds = { width: 960, height: 680, floorY: 500 };
  let pet = createInitialGooseMotion(bounds);
  const brain = new Behavior();
  brain.configure({ ...defaults, wandering: "Stay put", honks: "Off" });
  const { x, y } = pet;
  let moved = false;
  for (let i = 0; i < 16000; i++) {
    pet = brain.tick(pet, 100, bounds);
    if (pet.x !== x || pet.y !== y || brain.takeCall()) moved = true;
  }
  expect(moved).toBe(false);
});
