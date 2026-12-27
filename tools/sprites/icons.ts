import { PNG } from "pngjs";
import {
  mkdtempSync,
  copyFileSync,
  rmSync,
  writeFileSync,
  readdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

// Three drawings. At menu scale the only detail left is the eye and the
// gap under the bill. macOS tints the alpha mask for the current theme.
const ink = 0x17233e,
  white = 0xfffef6,
  cool = 0xb9daf5,
  orange = 0xffa22a,
  rust = 0xf56718;
const root = join(import.meta.dir, "../../src-tauri/icons");
function source(kind: "app" | "windows" | "template") {
  const app = kind === "app",
    mono = kind === "template";
  const grid = app ? 32 : 16,
    scale = app ? 32 : 2;
  const p = new PNG({ width: grid * scale, height: grid * scale });
  function set(x: number, y: number, c: number) {
    p.data.writeUInt32BE(c * 256 + 255, 4 * (y * p.width + x));
  }
  function rect(x: number, y: number, w: number, h: number, c: number) {
    for (let j = y * scale; j < (y + h) * scale; j++)
      for (let i = x * scale; i < (x + w) * scale; i++) set(i, j, c);
  }
  if (app) {
    for (let y = 0; y < p.height; y++)
      for (let x = 0; x < p.width; x++) {
        const dx = Math.max(0, Math.abs(x - 511.5) - 238),
          dy = Math.max(0, Math.abs(y - 511.5) - 238);
        const r = (dx ** 2.6 + dy ** 2.6) ** (1 / 2.6);
        if (r < 232) {
          const t = y / 1024;
          set(
            x,
            y,
            r > 224
              ? 0x2544b3
              : r > 214 && y < 440
                ? 0x9bceff
                : Math.round(95 - 51 * t) * 65536 +
                  Math.round(179 - 99 * t) * 256 +
                  Math.round(255 - 30 * t),
          );
        }
      }
    for (const [x, y] of [
      [6, 10],
      [23, 7],
      [25, 23],
    ]) {
      rect(x - 1, y, 3, 1, white);
      rect(x, y - 1, 1, 3, white);
    }
    // Stepped nape and long neck, tucked into a rounded shoulder.
    const spans = [
      [12, 17],
      [10, 19],
      [9, 20],
      [9, 20],
      [8, 21],
      [8, 21],
      [8, 21],
      [8, 21],
      [8, 21],
      [9, 21],
      [9, 20],
      [10, 19],
      [11, 18],
      [11, 18],
      [11, 18],
      [10, 18],
      [8, 18],
      [7, 19],
      [6, 19],
      [6, 20],
      [7, 20],
      [9, 19],
    ];
    spans.forEach(([a, b], j) => {
      rect(a, 6 + j, b - a + 1, 1, ink);
      if (j && j < 21) {
        rect(a + 1, 6 + j, b - a - 1, 1, white);
        if (j > 6) rect(a + 1, 6 + j, j === 20 ? b - a - 1 : 1, 1, cool);
      }
    });
    rect(14, 11, 2, 2, ink);
    rect(20, 12, 2, 1, ink);
    rect(19, 13, 6, 1, ink);
    rect(19, 14, 9, 3, ink);
    rect(20, 17, 6, 2, ink);
    rect(19, 13, 2, 1, orange);
    rect(19, 14, 5, 1, orange);
    rect(20, 15, 7, 1, orange);
    rect(20, 17, 5, 1, rust);
    rect(10, 23, 3, 1, cool);
    rect(9, 24, 2, 1, cool);
  } else {
    const spans = [
      [4, 8],
      [2, 10],
      [1, 11],
      [1, 11],
      [1, 11],
      [1, 14],
      [1, 15],
      [2, 15],
      [3, 12],
      [4, 10],
      [4, 9],
      [4, 9],
      [3, 9],
      [2, 10],
      [1, 10],
      [1, 10],
    ];
    spans.forEach(([a, b], y) => {
      rect(a, y, b - a + 1, 1, ink);
      if (y && y < 15) rect(a + 1, y, b - a - 1, 1, white);
    });
    rect(3, 1, 1, 1, ink);
    rect(9, 1, 1, 1, ink);
    rect(7, 3, 2, 2, ink);
    rect(10, 5, 4, 1, orange);
    rect(10, 6, 5, 1, orange);
    rect(10, 7, 6, 1, ink);
    rect(10, 8, 2, 1, rust);
    if (mono)
      for (let j = 0; j < p.data.length; j += 4) {
        if (p.data[j] === 255 && p.data[j + 1] === 254) p.data[j + 3] = 0;
        p.data.fill(0, j, j + 3);
      }
  }
  return PNG.sync.write(p);
}
const temp = mkdtempSync(join(tmpdir(), "classic-icons-"));
try {
  const input = join(temp, "goose.png");
  writeFileSync(input, source("app"));
  const out = join(temp, "out");
  execFileSync("bun", ["run", "tauri", "icon", input, "-o", out]);
  for (const file of readdirSync(root))
    if (readdirSync(out).includes(file))
      copyFileSync(join(out, file), join(root, file));
  for (const kind of ["windows", "template"] as const)
    writeFileSync(join(root, "tray-" + kind + ".png"), source(kind));
  copyFileSync(
    join(root, "128x128.png"),
    join(root, "../../static/favicon.png"),
  );
} finally {
  rmSync(temp, { recursive: true, force: true });
}
