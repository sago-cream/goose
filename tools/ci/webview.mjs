import { mkdirSync } from "node:fs";
import { chromium, expect } from "@playwright/test";
import { spawn, execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { once } from "node:events";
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
  const child = spawn(exe, ["--settings"], { stdio: "inherit" });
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
    const pages = () =>
      browser.contexts().flatMap((context) => context.pages());
    const find = (kind) =>
      pages().find(
        (page) =>
          page.url().startsWith("http") &&
          page.url().includes("?settings") === kind,
      );
    await expect
      .poll(() => pages().map((p) => p.url()), { timeout: 20000 })
      .toContainEqual(expect.stringContaining("?settings"));
    await expect.poll(() => !!find(false), { timeout: 15000 }).toBe(true);
    const page = find(false),
      settings = find(true);
    mkdirSync("test-results", { recursive: true });
    console.log("Testing", page.url());
    const pet = page.locator(".pet-sprite");
    await expect(pet).toBeVisible({ timeout: 15000 });
    await expect(page.locator("nav")).toHaveCount(0);
    const interval = settings.getByLabel("Water interval");
    await expect(interval).toBeVisible({ timeout: 15000 });
    await interval.selectOption({ label: "Every 15 min" });
    await settings
      .getByLabel("Snooze", { exact: true })
      .selectOption({ label: "10 min" });
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            JSON.parse(localStorage.getItem("goose.reminders.v1"))
              .snoozeMinutes,
        ),
      )
      .toBe(10);
    await settings.reload();
    await expect(interval).toHaveValue("15");
    await settings.screenshot({ path: "test-results/settings.png" });
    await settings.getByRole("button", { name: "Try water now" }).click();
    const preview = page.locator("aside");
    await expect(preview).toContainText("Snooze 10 min", { timeout: 15000 });
    await preview.getByRole("button", { name: "Dismiss" }).click();
    await expect(preview).toHaveCount(0);
    await settings.getByRole("button", { name: "Personality" }).click();
    const cursor = settings.locator("#cursor");
    await expect(cursor).toHaveValue("0");
    await cursor.selectOption("1");
    await expect
      .poll(() =>
        page.evaluate(() => window.__TAURI_INTERNALS__.invoke("cursor_mode")),
      )
      .toBe(1);
    await cursor.selectOption("0");
    await expect
      .poll(() =>
        page.evaluate(() => window.__TAURI_INTERNALS__.invoke("cursor_mode")),
      )
      .toBe(0);
    await settings.getByRole("button", { name: "General" }).click();
    await settings.getByText("Reset to defaults…").click();
    await settings.getByRole("button", { name: "Reset", exact: true }).click();
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            JSON.parse(localStorage.getItem("goose.reminders.v1"))
              .snoozeMinutes,
        ),
      )
      .toBe(5);
    console.log(
      "Settings synchronization, persistence, preview, dismissal and reset passed",
    );
    for (const [kind, message] of [
      ["water", "Take a sip of water"],
      ["posture", "Sit tall and relax your shoulders"],
    ]) {
      await page.evaluate((kind) => {
        localStorage.setItem("goose.muted", "true");
        localStorage.setItem(
          "goose.preferences.v1",
          JSON.stringify({ quiet: false, presenting: false }),
        );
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
      const bubble = page.locator("aside");
      await expect(bubble.getByRole("button")).toHaveCount(3);
      await page.screenshot({ path: "test-results/" + kind + ".png" });
      const done = kind === "water";
      await bubble
        .getByRole("button", { name: done ? "Done" : "Snooze 5 min" })
        .click();
      await expect(bubble.getByRole("button")).toHaveCount(0);
      await expect(bubble).toContainText(
        done ? "Nicely done!" : "Back in 5 minutes",
      );
      console.log("WebView2 reminder and reply passed", kind);
    }

    // Load the Windows input helper before sampling the moving target.
    const helper = spawn(
      "pwsh",
      ["-NoProfile", "-File", "tools/ci/drag.ps1", String(child.pid)],
      { windowsHide: true, stdio: ["pipe", "pipe", "inherit"], timeout: 30000 },
    );
    const done = once(helper, "exit");
    const ready = await Promise.race([
      once(helper.stdout, "data").then(([data]) => data.toString().trim()),
      done.then(() => "exited"),
    ]);
    assert.equal(ready, "READY");
    helper.stdout.pipe(process.stdout);
    await page.evaluate(() => localStorage.removeItem("goose.reminders.v1"));
    await page.reload();
    const body = pet.locator(".body");
    await expect(body).toBeVisible();
    await sleep(300);
    const start = await body.boundingBox();
    const {
      screenX,
      screenY,
      devicePixelRatio: scale,
      innerHeight,
      innerWidth,
    } = await page.evaluate(() => {
      window.dragEvents = [];
      for (const name of [
        "pointerdown",
        "pointerup",
        "pointercancel",
        "gotpointercapture",
        "lostpointercapture",
      ]) {
        window.addEventListener(
          name,
          (e) => window.dragEvents.push([name, e.clientX, e.clientY]),
          true,
        );
      }
      return { screenX, screenY, devicePixelRatio, innerHeight, innerWidth };
    });
    console.log("Drag target", start, {
      screenX,
      screenY,
      scale,
      innerHeight,
      innerWidth,
    });
    const x = Math.round((screenX + start.x + start.width / 2) * scale);
    const y = Math.round((screenY + start.y + start.height / 2) * scale);
    helper.stdin.end([x, y, Math.round(120 * scale)].join(" ") + "\n");
    const [exitCode] = await done;
    console.log(
      "Pointer events",
      await page.evaluate(() => window.dragEvents),
      "end",
      await body.boundingBox(),
    );
    assert.equal(exitCode, 0, "Native input helper failed");
    await sleep(1000);
    await expect(pet.locator(".handle")).not.toHaveClass(/held/);
    const landed = await body.boundingBox();
    console.log("Landed", landed);
    expect(Math.abs(landed.y - start.y + 120)).toBeLessThan(6);
    console.log("Windows native drag and landing passed");
  } finally {
    await browser?.close();
    child.kill();
  }
}
