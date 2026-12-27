import { columns, rows, timing } from "../../src/lib/goose/pixelMotion";
import assert from "node:assert/strict";
import { renderClassic } from "./classic-motion";
const resolution = 64;
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PNG } from "pngjs";
import { frameStarts, frameAt } from "../../src/lib/goose/animationManifest";

const spriteSheetPath = join(
  import.meta.dir,
  `../../static/assets/classic_spritesheet.png`,
);
const spriteSheet = PNG.sync.read(readFileSync(spriteSheetPath));

const runtime = PNG.sync.read(
  readFileSync(
    join(import.meta.dir, "../../static/assets/classic-runtime.png"),
  ),
);
assert.equal(spriteSheet.width, columns * 128);
assert.equal(spriteSheet.height, rows.length * 128);
for (const [row, clip] of rows.entries()) {
  const starts = frameStarts(clip);
  assert.equal(timing[clip].length, columns);
  for (let i = 0; i < columns; i++) {
    assert.equal(frameAt(starts, starts[i]), i);
    const pixels = renderClassic(clip, i);
    if (
      [
        "idle",
        "inspect",
        "turn",
        "hydrate",
        "alert",
        "honk",
        "posture",
        "cheer",
        "wait",
        "preen",
        "pet",
        "glare",
        "shake",
      ].includes(clip) &&
      (i === 0 || i === columns - 1)
    )
      assert.deepEqual(
        pixels,
        renderClassic("idle", 0),
        clip + " must connect to rest",
      );
    for (let j = 0; j < pixels.length; j++) {
      const x = i * 128 + 2 * (j % resolution),
        y = row * 128 + 2 * Math.floor(j / resolution);
      const expected = pixels[j] ? pixels[j] * 256 + 255 : 0;
      assert.equal(
        runtime.data.readUInt32BE(4 * ((y / 2) * runtime.width + x / 2)),
        expected,
      );
      for (const offset of [0, 1, spriteSheet.width, spriteSheet.width + 1]) {
        assert.equal(
          spriteSheet.data.readUInt32BE(
            (y * spriteSheet.width + x + offset) * 4,
          ),
          expected,
          "Stale Classic sheet",
        );
      }
    }
  }
}
console.log("Classic OK: " + rows.length * columns + " frames");
