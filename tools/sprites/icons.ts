import {
  readFileSync,
  writeFileSync,
  mkdtempSync,
  copyFileSync,
  rmSync,
  readdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const root = join(import.meta.dir, "../../src-tauri/icons");
const temp = mkdtempSync(join(tmpdir(), "classic-icons-"));
function render(name: string, source: string, ...flags: string[]) {
  const out = join(temp, name);
  execFileSync("bun", ["run", "tauri", "icon", source, "-o", out, ...flags]);
  return out;
}
try {
  const out = render("app-icon", join(import.meta.dir, "app-icon.svg"));
  for (const file of readdirSync(out))
    if (/^(icon\.|Square|StoreLogo|32x32|128x128)/.test(file))
      copyFileSync(join(out, file), join(root, file));
  // Windows does not tint tray icons. Give the shared footprint mask
  // a dark edge for light taskbars and a bright fill for dark taskbars.
  const template = join(import.meta.dir, "tray-template.svg");
  const windows = join(temp, "tray-windows.svg");
  writeFileSync(
    windows,
    readFileSync(template, "utf8").replace(
      "<svg ",
      '<svg fill="#ffae34" stroke="#172644" stroke-width="1.6" stroke-linejoin="round" ',
    ),
  );
  for (const [name, source, size] of [
    ["tray-windows", windows, "32"],
    ["tray-template", template, "36"],
  ]) {
    const dir = render(name, source, "-p", size);
    copyFileSync(join(dir, readdirSync(dir)[0]), join(root, name + ".png"));
  }
  copyFileSync(
    join(root, "128x128.png"),
    join(root, "../../static/favicon.png"),
  );
} finally {
  rmSync(temp, { recursive: true, force: true });
}
