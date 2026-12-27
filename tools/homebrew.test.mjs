import assert from "node:assert/strict";
import test from "node:test";
import { updateCask, notes, compare } from "./homebrew.mjs";

const hash = "a".repeat(64);
const next = "b".repeat(64);
const cask = `cask "goose" do
  version "0.9.8"
  sha256 "${hash}"
  url "https://github.com/sago-cream/goose/releases/download/v#{version}/Goose-#{version}.zip"
  app "Goose Overlay.app"
end
`;
test("only version and checksum change, retries are a no-op", () => {
  const result = updateCask(cask, "0.10.0", next);
  assert.equal(result, cask.replace("0.9.8", "0.10.0").replace(hash, next));
  assert.equal(updateCask(result, "0.10.0", next), result);
  assert.ok(compare("1.0.0", "0.99.9") > 0);
});
test("reject rollback, republishing, malformed versions, and cask drift", () => {
  for (const v of ["0.9.7", "0.9.8", "0.10.1-beta", "0.11.01"])
    assert.throws(() => updateCask(cask, v, next));
  for (const text of [
    cask.replace("goose/releases", "other/releases"),
    cask + cask,
    cask.replace(hash, ""),
  ])
    assert.throws(() => updateCask(text, "1.0.0", next));
  assert.throws(() => updateCask(cask, "1.0.0", "bad"));
});
test("release instructions retain generated notes and are added once", () => {
  const published = notes("Changes", "0.2.0");
  assert.match(published, /v0\.2\.0\/Goose-0\.2\.0\.zip/);
  assert.ok(published.endsWith("Changes"));
  assert.equal(notes(published, "0.2.0"), published);
});
