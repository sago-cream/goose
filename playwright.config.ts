import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:4192";
export default defineConfig({
  testDir: "tests",
  projects: (["chromium", "firefox", "webkit"] as const).map((browserName) => ({
    name: browserName,
    use: { browserName },
  })),
  use: { baseURL, contextOptions: { reducedMotion: "reduce" } },
  webServer: {
    command: "bun run preview --host 127.0.0.1 --port 4192 --strictPort",
    url: baseURL,
  },
});
