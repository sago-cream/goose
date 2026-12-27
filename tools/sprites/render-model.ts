import { chromium } from "@playwright/test";
import { animationFrames } from "../../src/lib/goose/animationManifest";
import atlas from "../../static/assets/goose_spritesheet.json";
import { join } from "node:path";
import { writeFileSync } from "node:fs";
import { build } from "esbuild";
import type { createModel } from "../../src/lib/goose/model";

const bundle = await build({
  entryPoints: [join(import.meta.dir, "../../src/lib/goose/model.ts")],
  bundle: true,
  write: false,
  format: "iife",
  globalName: "geese",
});
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  const png = await page.evaluate(
    ({ atlas, clips }) => {
      const model = (
        window as unknown as { geese: { createModel: typeof createModel } }
      ).geese.createModel(document.createElement("canvas"), 384);
      const sheet = document.createElement("canvas");
      sheet.width = atlas.meta.size.w;
      sheet.height = atlas.meta.size.h;
      const ctx = sheet.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      for (const clip of Object.keys(clips) as (keyof typeof clips)[]) {
        clips[clip].forEach((name, i) => {
          const { x, y, w, h } =
            atlas.frames[name as keyof typeof atlas.frames].frame;
          model.draw(clip, i);
          ctx.clearRect(x, y, w, h);
          ctx.drawImage(model.canvas, x, y, w, h);
        });
      }
      model.dispose();
      return sheet.toDataURL().split(",")[1];
    },
    { atlas, clips: animationFrames },
  );
  writeFileSync(
    join(import.meta.dir, "../../static/assets/sculpt_spritesheet.png"),
    Buffer.from(png, "base64"),
  );
} finally {
  await browser.close();
}
