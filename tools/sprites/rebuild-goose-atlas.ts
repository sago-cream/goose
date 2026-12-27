import { Resvg } from "@resvg/resvg-js";
import {
  flock,
  isClassic,
  sheetName,
  previewName,
  pixelArt,
} from "../../src/lib/goose/flock";
import { renderClassic } from "./classic-motion";
import { writeGrid } from "./write-grid";
import { drawClassic } from "./classic";
import { drawBird } from "./birds";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PNG } from "pngjs";

interface AtlasFrame {
  frame: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
}

interface Atlas {
  frames: Record<string, AtlasFrame>;
  meta: {
    image: string;
    size: {
      w: number;
      h: number;
    };
  };
}

const atlasPath = join(
  import.meta.dir,
  "../../static/assets/goose_spritesheet.json",
);
const atlas = JSON.parse(readFileSync(atlasPath, "utf8")) as Atlas;
const sheet = new PNG({
  width: atlas.meta.size.w,
  height: atlas.meta.size.h,
  colorType: 6,
});

const assets = join(import.meta.dir, "../../static/assets");
for (const { id } of flock) {
  if (id === "sculpt") continue;
  if (id === "goose") writeGrid(id, renderClassic);
  if (isClassic(id)) {
    sheet.data.fill(0);
    for (const [name, { frame }] of Object.entries(atlas.frames))
      drawClassic(id, name, sheet, frame.x, frame.y);
    writeFileSync(
      join(assets, id === "goose" ? atlas.meta.image : sheetName(id)),
      PNG.sync.write(sheet),
    );
    continue;
  }
  const cells = Object.entries(atlas.frames).map(([name, { frame }]) =>
    drawBird(id, name, frame.x, frame.y),
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${sheet.width}" height="${sheet.height}" viewBox="0 0 ${sheet.width} ${sheet.height}">
${cells.join("\n")}
</svg>`;
  if (!pixelArt(id)) writeFileSync(join(assets, previewName(id)), svg);
  const png = new Resvg(svg, { font: { loadSystemFonts: false } })
    .render()
    .asPng();
  writeFileSync(join(assets, sheetName(id)), png);
}
