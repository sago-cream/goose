import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { compare, updateCask, notes } from "./homebrew.mjs";

const {
  GITHUB_REPOSITORY: repo,
  GITHUB_SHA: head,
  RUNNER_TEMP: tmp,
} = process.env;
assert.equal(repo, "sago-cream/goose");
assert.equal(process.env.GITHUB_REF, "refs/heads/main");
const { version } = JSON.parse(readFileSync("package.json"));
const tag = "v" + version;
const zip = `Goose-${version}.zip`;
const gh = (...args) => execFileSync("gh", args, { encoding: "utf8" }).trim();
const api = (path) => JSON.parse(gh("api", `repos/${repo}/${path}`));
const latest = () => api("releases/latest");
const files = [
  zip,
  "Goose.app.tar.gz",
  "Goose.app.tar.gz.sig",
  "Goose-universal.dmg",
  "Goose-x64-setup.exe",
  "Goose-x64-setup.exe.sig",
  "latest.json",
];
assert.deepEqual(readdirSync("out").sort(), files.sort());
const hashes = new Map(
  files.map((name) => [
    name,
    createHash("sha256")
      .update(readFileSync("out/" + name))
      .digest("hex"),
  ]),
);
const path = join(tmp, "tap/Casks/goose.rb");
writeFileSync(
  path,
  updateCask(readFileSync(path, "utf8"), version, hashes.get(zip)),
);
function verifyAssets(release) {
  assert.equal(release.tag_name, tag);
  for (const [name, digest] of hashes) {
    assert.equal(
      release.assets.find((a) => a.name === name)?.digest,
      "sha256:" + digest,
      "Asset mismatch " + name,
    );
  }
}
const current = latest();
assert.match(current.tag_name, /^v/);
if (compare(version, current.tag_name.slice(1)) > 0) {
  // Publish only once. If a draft upload was interrupted, inspect it first.
  assert.equal(
    api("branches/main").commit.sha,
    head,
    "Refusing to publish stale main",
  );
  const refs = api("git/matching-refs/tags/" + tag);
  assert.ok(
    !refs.some((r) => r.ref === "refs/tags/" + tag),
    "Tag already exists",
  );
  const body = JSON.parse(
    gh(
      "api",
      `repos/${repo}/releases/generate-notes`,
      "-f",
      "tag_name=" + tag,
      "-f",
      "target_commitish=" + head,
    ),
  ).body;
  const file = join(tmp, "notes.md");
  writeFileSync(file, notes(body, version));
  gh(
    "release",
    "create",
    tag,
    "--draft",
    "--target",
    head,
    "--title",
    "Goose " + tag,
    "--notes-file",
    file,
    ...files.map((name) => "out/" + name),
  );
  const draft = api("releases?per_page=100").find(
    (r) => r.draft && r.tag_name === tag,
  );
  assert.equal(draft?.target_commitish, head);
  verifyAssets(draft);
  gh("release", "edit", tag, "--draft=false", "--latest");
}
verifyAssets(latest());
assert.equal(
  api("git/ref/tags/" + tag).object.sha,
  head,
  "Unexpected tag commit",
);
