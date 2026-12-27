import { PNG } from "pngjs";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { sheetName, type Companion } from "../../src/lib/goose/flock";
import type { PixelClip } from "../../src/lib/goose/types";
import { rows, columns } from "../../src/lib/goose/pixelMotion";
export function writeGrid(
  id: Companion,
  renderPixels: (clip: PixelClip, i: number) => Uint32Array,
) {
  const resolution = 64;
  const sheet = new PNG({ width: 128 * columns, height: 128 * rows.length });
  for (const [row, clip] of rows.entries()) {
    for (let frame = 0; frame < columns; frame++) {
      const pixels = renderPixels(clip, frame);
      for (let j = 0; j < pixels.length; j++) {
        if (!pixels[j]) continue;
        const x = frame * 128 + (j % resolution) * 2,
          y = row * 128 + Math.floor(j / resolution) * 2;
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
    join(import.meta.dir, "../../static/assets", sheetName(id)),
    PNG.sync.write(sheet),
  );
}
