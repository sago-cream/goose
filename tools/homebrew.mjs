import assert from "node:assert/strict";
export function versionParts(version) {
  assert.match(version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  return version.split(".").map(Number);
}
export function compare(a, b) {
  const previous = versionParts(b);
  return (
    versionParts(a)
      .map((n, i) => n - previous[i])
      .find((n) => n !== 0) ?? 0
  );
}
export function updateCask(text, version, digest) {
  assert.match(digest, /^[a-f0-9]{64}$/);
  assert.ok(
    text.startsWith('cask "goose" do\n') &&
      text.includes(
        'url "https://github.com/sago-cream/goose/releases/download/v#{version}/Goose-#{version}.zip"',
      ),
    "Unexpected Goose cask",
  );
  const versions = [...text.matchAll(/^  version "([^"]+)"$/gm)];
  const hashes = [...text.matchAll(/^  sha256 "([a-f0-9]{64})"$/gm)];
  assert.equal(versions.length, 1);
  assert.equal(hashes.length, 1);
  const diff = compare(version, versions[0][1]);
  assert.ok(diff >= 0, "Refusing to downgrade the cask");
  if (!diff)
    assert.equal(digest, hashes[0][1], "Published cask checksum changed");
  return text
    .replace(versions[0][0], `  version "${version}"`)
    .replace(hashes[0][0], `  sha256 "${digest}"`);
}
export function notes(body, version) {
  if (body.includes("brew install --cask sago-cream/tap/goose")) return body;
  return `## macOS

\`\`\`sh
brew install --cask sago-cream/tap/goose
open -a "Goose Overlay"
\`\`\`

[Notarized universal ZIP](https://github.com/sago-cream/goose/releases/download/v${version}/Goose-${version}.zip) · [Windows x64 installer](https://github.com/sago-cream/goose/releases/download/v${version}/Goose-x64-setup.exe)

The universal macOS ZIP, DMG and updater are notarized. Windows SmartScreen may warn about the unsigned installer.

${body}`;
}
