import { chromium, expect } from "@playwright/test";
import { spawn, execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import assert from "node:assert/strict";
import { setTimeout as sleep } from "node:timers/promises";

// Test only on a fresh hosted Windows VM. WebView2 150+ ignores environment
// overrides in elevated hosts (MicrosoftEdge/WebView2Feedback#5645).
assert(
  process.env.GITHUB_ACTIONS === "true" &&
    process.env.GOOSE_RUNNER === "github-hosted" &&
    process.platform === "win32",
);
const installer = resolve("out/Goose-x64-setup.exe");
execFileSync(installer, ["/S"], { stdio: "inherit", timeout: 120000 });
const policy = String.raw`HKLM\SOFTWARE\Policies\Microsoft\Edge\WebView2\AdditionalBrowserArguments`;
// Scope the loopback port to Goose, never to other WebView2 applications.
const args = [policy, "/v", "tauri-app.exe"];
execFileSync("reg", [
  "add",
  ...args,
  "/t",
  "REG_SZ",
  "/d",
  "--remote-debugging-port=19229",
  "/f",
]);
try {
  await checkWindows(
    join(process.env.LOCALAPPDATA, "Goose Overlay", "tauri-app.exe"),
  );
} finally {
  execFileSync("reg", ["delete", ...args, "/f"]);
}

async function checkWindows(exe) {
  const endpoint = "http://127.0.0.1:19229";
  const child = spawn(exe, [], { stdio: "inherit" });
  let browser;
  try {
    for (let attempt = 0; attempt < 30; attempt++) {
      if (child.exitCode !== null)
        throw Error("Goose exited " + child.exitCode);
      try {
        const response = await fetch(endpoint + "/json/version");
        if (response.ok) {
          const version = await response.json();
          console.log("Connecting to WebView2", version.Browser);
          browser = await chromium.connectOverCDP(endpoint, { timeout: 10000 });
          break;
        }
      } catch (err) {
        if (attempt % 5 === 0)
          console.log("Waiting for WebView2", err.message, err.cause?.code);
      }
      await sleep(1000);
    }
    if (!browser) {
      execFileSync(
        "pwsh",
        [
          "-NoProfile",
          "-Command",
          "Get-Process tauri-app,msedgewebview2 -ErrorAction SilentlyContinue | Format-Table Id,ProcessName,Responding; Get-NetTCPConnection -LocalPort 19229 -ErrorAction SilentlyContinue; exit 0",
        ],
        { stdio: "inherit" },
      );
      throw Error("WebView2 did not accept a local connection");
    }
    const context = browser.contexts()[0];
    const page =
      context.pages()[0] ??
      (await context.waitForEvent("page", { timeout: 15000 }));
    console.log("Testing", page.url());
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
