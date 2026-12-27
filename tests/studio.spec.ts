import { test, expect } from "@playwright/test";
import { flock, sheetName, previewName } from "../src/lib/goose/flock";
import { animationFrames } from "../src/lib/goose/animationManifest";

test("studio plays and exports each sprite set", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(button("Play")).toBeVisible();
  for (const { name, id } of flock) {
    await button(name).click();
    await expect(page.locator(".actor span")).toHaveCSS(
      "background-image",
      new RegExp(previewName(id)),
    );
    const pending = page.waitForEvent("download");
    await page.getByRole("link").click();
    expect((await pending).suggestedFilename()).toBe(sheetName(id));
  }
  for (const [clip, frames] of Object.entries(animationFrames)) {
    await button(clip).click();
    await button("Previous frame").click();
    await expect(page.locator("output")).toHaveText(
      frames.length + " / " + frames.length,
    );
    await button("Next frame").click();
    await expect(button("Frame 1")).toHaveAttribute("aria-pressed", "true");
  }
  await button("Flip horizontally").click();
  await expect(page.locator(".actor span")).not.toHaveCSS("transform", "none");
  await page.getByLabel("Playback speed").selectOption({ label: "2×" });
  await button("Play").click();
  await expect(button("Frame 1")).toHaveAttribute("aria-pressed", "false");
  await button("Pause").click();
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const actor = await page.locator(".actor").boundingBox();
    expect(Math.abs(actor!.x + actor!.width / 2 - width / 2)).toBeLessThan(2);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  }
});
test("overlay runs without studio controls", async ({ page }) => {
  await page.goto("/?overlay");
  await expect(page.locator("span[aria-hidden]")).toBeVisible();
  await expect(page.locator("span[aria-hidden]")).toHaveCSS(
    "background-image",
    /sculpt_spritesheet\.png/,
  );
  await expect(page.getByRole("button")).toHaveCount(0);
});

test("rotate the detailed goose while paused and restore its view", async ({
  page,
}) => {
  await page.goto("/");
  const rotation = page.getByRole("slider", { name: "Rotate goose" });
  await expect(rotation).toHaveAttribute("data-ready", "true");
  await rotation.press("ArrowRight");
  await expect(rotation).toHaveAttribute("aria-valuenow", "15");
  await page.getByRole("button", { name: "Reset view" }).click();
  await expect(rotation).toHaveAttribute("aria-valuenow", "0");
  const box = (await rotation.boundingBox())!;
  await page.mouse.move(box.x + 80, box.y + 100);
  await page.mouse.down();
  await page.mouse.move(box.x + 150, box.y + 100);
  await page.mouse.up();
  await expect(rotation).not.toHaveAttribute("aria-valuenow", "0");
  await expect(
    page.getByRole("button", { name: "Play", exact: true }),
  ).toBeVisible();
});

test("Pixel 3D animates and rotates without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = new Proxy(original, {
      apply(target, self, args) {
        return args[0] === "webgl2" ? null : Reflect.apply(target, self, args);
      },
    });
  });
  await page.goto("/");
  const canvas = page.getByRole("slider", { name: "Rotate goose" });
  await expect(canvas).toHaveAttribute("data-ready", "true");
  const image = () =>
    canvas.evaluate((node) => (node as HTMLCanvasElement).toDataURL());
  for (const action of ["hydrate", "honk"]) {
    await page.getByRole("button", { name: action, exact: true }).click();
    const rest = await image();
    await page.getByRole("button", { name: "Frame 7", exact: true }).click();
    const peak = await image();
    expect(peak).not.toBe(rest);
    await canvas.press("ArrowRight");
    expect(await image()).not.toBe(peak);
    await canvas.press("Home");
    await page.getByRole("button", { name: "Frame 16", exact: true }).click();
    expect(await image()).toEqual(rest);
  }
});
