import { chromium, expect } from "@playwright/test";
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

// Test the installed Windows app on an isolated hosted desktop. Only this
// child gets a loopback WebView2 debugging port, never the shipped config.
export async function checkWindows(exe) {
  const endpoint = "http://127.0.0.1:19229";
  const child = spawn(exe, [], {
    env: {
      ...process.env,
      WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: "--remote-debugging-port=19229",
    },
  });
  let browser;
  try {
    await expect
      .poll(
        async () => {
          try {
            return (
              await fetch(endpoint + "/json/list").then((r) => r.json())
            ).some((target) => target.type === "page");
          } catch {
            return false;
          }
        },
        { timeout: 30000 },
      )
      .toBe(true);
    browser = await chromium.connectOverCDP(endpoint);
    const page = browser.contexts()[0].pages()[0];
    const pet = page.locator(".pet-sprite");
    await expect(pet).toBeVisible({ timeout: 15000 });
    await expect(page.locator("nav")).toHaveCount(0);
    const body = pet.locator(".body");
    const start = await body.boundingBox();
    const x = start.x + start.width / 2,
      y = start.y + start.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 20, y - 120, { steps: 6 });
    await expect(pet.locator(".handle")).toHaveClass(/held/);
    await page.mouse.up();
    await sleep(1200);
    expect((await body.boundingBox()).y).toBeLessThan(start.y - 90);
    console.log("WebView2 drag and landing passed");
    for (const [kind, message] of [
      ["water", "Take a sip of water"],
      ["posture", "Sit tall and relax your shoulders"],
    ]) {
      await page.evaluate((kind) => {
        localStorage.setItem("goose.muted", "true");
        localStorage.setItem(
          "goose.reminders.v1",
          JSON.stringify({
            water: Date.now() + 3600000,
            posture: Date.now() + 3600000,
            paused: false,
            quiet: false,
            [kind]: Date.now() - 1000,
          }),
        );
      }, kind);
      await page.reload();
      await expect(page.locator("aside")).toContainText(message, {
        timeout: 20000,
      });
      console.log("WebView2 reminder passed", kind);
    }
  } finally {
    await browser?.close();
    child.kill();
  }
}
