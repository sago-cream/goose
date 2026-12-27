import { test, expect } from "@playwright/test";
import { cue, due, schedule, snooze } from "../src/lib/goose/reminders";

test("a missed night yields one prompt and snooze protects the next five minutes", () => {
  const now = new Date(2026, 5, 1, 21, 45).getTime();
  const plan = schedule(now);
  const minute = 60000;
  expect(due(plan, now + 45 * minute)).toBeUndefined();
  const wake = now + 12 * 60 * minute;
  expect(due(plan, wake)).toBe("posture");
  expect(due(plan, wake)).toBeUndefined();
  snooze(plan, "posture", wake);
  expect(due(plan, wake + 5 * minute - 1)).toBeUndefined();
  expect(due(plan, wake + 5 * minute)).toBe("posture");
  plan.paused = true;
  expect(due(plan, wake + 60 * minute)).toBeUndefined();
});

test("unanswered reminders make one call and turn back", () => {
  for (const kind of ["water", "posture"] as const) {
    const clips: string[] = [];
    for (let ms = 0; ms < 60000; ms += 25) {
      const stage = cue(kind, ms);
      if (clips.at(-1) !== stage.clip) clips.push(stage.clip);
      if (stage.finished) {
        expect(stage.travel).toBe(0);
        break;
      }
    }
    expect(clips).toEqual([
      "walk",
      "alert",
      kind === "water" ? "hydrate" : "posture",
      "wait",
      "honk",
      "wait",
      "turn",
      "walk",
    ]);
    expect(cue(kind, 60000).finished).toBe(true);
  }
});

test("Studio previews responses without scheduling real reminders", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/");
  await page.getByText("Water break", { exact: true }).click();
  await page.clock.runFor(4400);
  await expect(page.getByText("Take a sip of water")).toBeVisible();
  await page.getByText("Done", { exact: true }).click();
  await page.clock.runFor(550);
  await expect(page.getByText("Nicely done!")).toBeVisible();
  await page.clock.runFor(4300);
  await expect(page.getByLabel("Playback speed")).toBeVisible();
  await page.getByText("Posture break", { exact: true }).click();
  await page.clock.runFor(4600);
  await page.getByText("Snooze 5 min", { exact: true }).click();
  await page.clock.runFor(480);
  await expect(page.getByText("Back in 5 minutes")).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.getItem("goose.reminders.v1")),
  ).toBeNull();
});

test("overlay persists snooze across reload", async ({ page }) => {
  await page.clock.install();
  await page.goto("/?overlay");
  await page.locator("span[aria-hidden]").waitFor();
  await page.evaluate(() =>
    localStorage.setItem(
      "goose.reminders.v1",
      JSON.stringify({
        water: Date.now() - 1,
        posture: Date.now() + 1800000,
        quiet: false,
        paused: false,
      }),
    ),
  );
  await page.reload();
  await page.locator("span[aria-hidden]").waitFor();
  await page.clock.runFor(4500);
  await page.getByText("Snooze 5 min", { exact: true }).click();
  await page.reload();
  await page.locator("span[aria-hidden]").waitFor();
  await page.clock.fastForward(295000);
  await expect(page.getByRole("button")).toHaveCount(0);
  await page.clock.runFor(10500);
  await expect(page.getByText("Take a sip of water")).toBeVisible();
  await page.getByText("Dismiss", { exact: true }).click();
  await expect(page.getByRole("button")).toHaveCount(0);
});

test("Classic uses its own grid for all poses and reminder playback", async ({
  page,
}) => {
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  for (const name of ["hydrate", "posture", "wait", "cheer"]) {
    await button(name).click();
    await button("Frame 16").click();
    await expect(page.locator("output")).toHaveText("16 / 16");
  }
  await button("Water break").click();
  await expect(page.locator(".moving span")).toHaveCSS(
    "background-image",
    /classic-runtime\.png/,
  );
  await button("End preview").click();
  await expect(button("cheer")).toHaveAttribute("aria-pressed", "true");
  await page.goto("/?overlay");
  await expect(page.locator("span[aria-hidden]")).toHaveCSS(
    "background-image",
    /classic-runtime\.png/,
  );
});

test("the desktop pet walks over Studio and takes replies through its tray", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("button", { name: "Show desktop pet" }).click();
  const pet = page.locator(".pet-sprite");
  await expect(pet).toHaveCSS("pointer-events", "none");
  const tray = page.getByRole("navigation", { name: "Pet tray" });
  const initial = await pet.boundingBox();
  await tray.getByText("Water break").click();
  await page.clock.runFor(4500);
  await expect(page.getByText("Take a sip of water")).toBeVisible();
  expect((await pet.boundingBox())!.x).toBeGreaterThan(initial!.x);
  await page.setViewportSize({ width: 320, height: 700 });
  await expect
    .poll(async () => {
      const box = (await pet.boundingBox())!;
      return box.x + box.width;
    })
    .toBeLessThanOrEqual(320);
  await tray.getByText("Done").click();
  await page.clock.runFor(550);
  await expect(pet).toHaveAttribute("data-motion", "cheer");
  await page.keyboard.press("Escape");
  await expect(pet).toHaveCount(0);
  await expect(tray).toHaveCount(0);
  expect(
    await page.evaluate(() => localStorage.getItem("goose.reminders.v1")),
  ).toBeNull();
});

test("dragging sets a new walking height and keeps a pending break", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/");
  await page.getByRole("button", { name: "Show desktop pet" }).click();
  const pet = page.locator(".pet-sprite");
  const dragTo = async (x: number, y: number) => {
    const box = (await pet.boundingBox())!;
    const startX = Math.round(box.x + box.width / 2);
    const startY = Math.round(box.y + box.height / 2);
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(x, y, { steps: 4 });
    await page.mouse.up();
    const dropped = (await pet.boundingBox())!;
    expect(dropped.x - box.x).toBeCloseTo(x - startX, 0);
    expect(dropped.y - box.y).toBeCloseTo(y - startY, 0);
    return dropped.y;
  };
  const floor = await dragTo(400, 260);
  await page.clock.runFor(3000);
  await expect(pet).toHaveCSS("position", "fixed");
  expect((await pet.boundingBox())!.y).toBeCloseTo(floor, 0);
  const tray = page.getByRole("navigation", { name: "Pet tray" });
  await tray.getByText("Water break").click();
  await page.clock.runFor(5300);
  const secondFloor = await dragTo(1210, 68);
  await expect(page.getByText("Take a sip of water")).toBeVisible();
  const bubble = page.locator("aside");
  const box = await bubble.boundingBox();
  expect(box!.x + box!.width).toBeLessThanOrEqual(1280);
  expect(box!.y).toBeGreaterThan(secondFloor + 70);
  await bubble.getByRole("button", { name: "Done" }).click();
  await expect(bubble.getByRole("button")).toHaveCount(0);
  await page.clock.runFor(550);
  await expect(pet).toHaveAttribute("data-motion", "cheer");
  await page.clock.runFor(4450);
  expect((await pet.boundingBox())!.y).toBeCloseTo(secondFloor, 0);
});
