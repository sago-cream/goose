import { test, expect } from "@playwright/test";
import { timing } from "../src/lib/goose/pixelMotion";

test("studio plays and exports Classic", async ({ page }) => {
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(button("Play")).toBeVisible();
  await expect(page.getByRole("slider")).toHaveCount(0);
  await expect(page.locator(".actor span")).toHaveCSS(
    "background-image",
    /classic_spritesheet\.png/,
  );
  const pending = page.waitForEvent("download");
  await page.getByRole("link").click();
  expect((await pending).suggestedFilename()).toBe("classic_spritesheet.png");
  for (const [clip, frames] of Object.entries(timing)) {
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
    /classic_spritesheet\.png/,
  );
  await expect(page.getByRole("button")).toHaveCount(0);
});
