import { mkdtempSync, copyFileSync, rmSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const root = join(import.meta.dir, "../../src-tauri/icons");
const temp = mkdtempSync(join(tmpdir(), "classic-icons-"));
function render(name: string, ...flags: string[]) {
  const out = join(temp, name);
  execFileSync("bun", [
    "run",
    "tauri",
    "icon",
    join(import.meta.dir, name + ".svg"),
    "-o",
    out,
    ...flags,
  ]);
  return out;
}
try {
  const out = render("app-icon");
  for (const file of readdirSync(out))
    if (/^(icon\.|Square|StoreLogo|32x32|128x128)/.test(file))
      copyFileSync(join(out, file), join(root, file));
  for (const [source, target] of [
    ["tray", "tray-windows"],
    ["tray-template", "tray-template"],
  ]) {
    const dir = render(source, "-p", source === "tray-template" ? "36" : "32");
    copyFileSync(join(dir, readdirSync(dir)[0]), join(root, target + ".png"));
  }
  copyFileSync(
    join(root, "128x128.png"),
    join(root, "../../static/favicon.png"),
  );
} finally {
  rmSync(temp, { recursive: true, force: true });
}
