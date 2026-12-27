import { columns, rows, timing, pose } from "../../src/lib/goose/pixelMotion";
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
assert.equal(runtime.width, columns * resolution);
assert.equal(runtime.height, rows.length * resolution);
assert.equal(spriteSheet.width, columns * 128);
assert.equal(spriteSheet.height, rows.length * 128);
// Non-looping sequences share a physical pose at each handoff.
for (const [from, to] of [
  ["pickup", "kick"],
  ["kick", "struggle"],
  ["struggle", "dangle"],
  ["sit", "sleep"],
  ["sleep", "wake"],
  ["wake", "idle"],
  ["hop", "land"],
  ["glide", "land"],
  ["flutter", "land"],
  ["land", "perch"],
  ["perch", "idle"],
] as const) {
  const next = renderClassic(to, 0);
  assert.ok(
    renderClassic(from, columns - 1).every((pixel, j) => pixel === next[j]),
    from + " must connect to " + to,
  );
}
for (const [row, clip] of rows.entries()) {
  const starts = frameStarts(clip);
  assert.equal(timing[clip].length, columns);
  for (let i = 0; i < columns; i++) {
    assert.equal(frameAt(starts, starts[i]), i);
    const pixels = renderClassic(clip, i);
    // All anatomy must touch the body on the eight-neighbor pixel grid.
    // Only the tiny sound marks next to the bill may be detached.
    const mask = pixels.slice();
    const stack = [mask.findIndex(Boolean)];
    while (stack.length) {
      const k = stack.pop()!;
      if (!mask[k]) continue;
      mask[k] = 0;
      for (const offset of [-65, -64, -63, -1, 1, 63, 64, 65])
        if (mask[k + offset]) stack.push(k + offset);
    }
    const detached = mask.reduce((sum, c) => sum + Number(!!c), 0);
    assert.ok(
      detached === 0 || (pose(clip, i).call && detached <= 24),
      clip + " detached pixels in frame " + i,
    );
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
        "blank",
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
        "Stale Classic runtime atlas",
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
