import { PNG } from "pngjs";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderClassic } from "./classic-motion";
import { rows, columns } from "../../src/lib/goose/pixelMotion";
const resolution = 64;
const runtime = new PNG({ width: 64 * columns, height: 64 * rows.length });
const sheet = new PNG({ width: 128 * columns, height: 128 * rows.length });
for (const [row, clip] of rows.entries()) {
  for (let frame = 0; frame < columns; frame++) {
    const pixels = renderClassic(clip, frame);
    for (let j = 0; j < pixels.length; j++) {
      if (!pixels[j]) continue;
      const x = frame * 128 + (j % resolution) * 2,
        y = row * 128 + Math.floor(j / resolution) * 2;
      runtime.data.writeUInt32BE(
        pixels[j] * 256 + 255,
        4 * ((y / 2) * runtime.width + x / 2),
      );
      for (const dy of [0, 1])
        for (const dx of [0, 1])
          sheet.data.writeUInt32BE(
            pixels[j] * 256 + 255,
            4 * ((y + dy) * sheet.width + x + dx),
          );
    }
  }
}
writeFileSync(
  join(import.meta.dir, "../../static/assets", "classic_spritesheet.png"),
  PNG.sync.write(sheet),
);

writeFileSync(
  join(import.meta.dir, "../../static/assets/classic-runtime.png"),
  PNG.sync.write(runtime),
);
