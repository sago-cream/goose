import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (file) => readFileSync(file, "utf8");
const { version } = JSON.parse(read("package.json"));
assert.match(version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
assert.equal(
  JSON.parse(read("src-tauri/tauri.conf.json")).version,
  version,
  "Tauri version",
);
for (const file of ["src-tauri/Cargo.toml", "src-tauri/Cargo.lock"]) {
  const entry = read(file).match(
    /^name = "tauri-app"\r?\nversion = "([^"]+)"/m,
  );
  assert.equal(entry?.[1], version, file + " version");
}
if (process.env.GITHUB_REF_TYPE === "tag")
  assert.equal(process.env.GITHUB_REF_NAME, "v" + version, "Release tag");
console.log("Verified desktop version", version);
