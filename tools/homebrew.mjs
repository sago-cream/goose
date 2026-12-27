import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  mkdtempSync,
  rmSync,
} from "node:fs";
import { tmpdir, homedir } from "node:os";
import { join } from "node:path";

export const repo = "sago-cream/goose";
const tap = "sago-cream/homebrew-tap";
const caskPath = `repos/${tap}/contents/Casks/goose.rb`;
const team = "D925G8G7CS";
const app = "Goose Overlay.app";
const source = "Goose.app.tar.gz";
const sha = (bytes) => createHash("sha256").update(bytes).digest("hex");
export function run(command, ...args) {
  return execFileSync(command, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  }).trim();
}
export const api = (path) => JSON.parse(run("gh", "api", path));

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
export function latest(version) {
  const release = api(`repos/${repo}/releases/latest`);
  assert.equal(
    release.tag_name,
    "v" + version,
    "Only the latest stable release can update Homebrew",
  );
  assert.ok(!release.draft && !release.prerelease);
  return release;
}
function download(release, name, dir) {
  const asset = release.assets.find((a) => a.name === name);
  assert.ok(asset && asset.size > 0, "Missing asset " + name);
  const file = join(dir, name);
  run(
    "gh",
    "release",
    "download",
    release.tag_name,
    "--repo",
    repo,
    "--pattern",
    name,
    "--dir",
    dir,
  );
  const digest = sha(readFileSync(file));
  assert.equal(asset.digest, "sha256:" + digest, "Download checksum mismatch");
  return digest;
}
export function credentials() {
  const profile =
    process.env.GOOSE_NOTARY_PROFILE ||
    run("git", "config", "--get", "goose.notaryProfile");
  const identity = run("security", "find-identity", "-v", "-p", "codesigning")
    .split("\n")
    .find(
      (line) =>
        line.includes("Developer ID Application:") &&
        line.includes("(" + team + ")"),
    );
  assert.ok(identity, "Missing Goose Developer ID Application identity");
  run(
    "xcrun",
    "notarytool",
    "history",
    "--keychain-profile",
    profile,
    "--output-format",
    "json",
  );
  run("minisign", "-v");
  assert.ok(
    api("repos/" + tap).permissions.push,
    "No write access to the Homebrew tap",
  );
  return { profile, identity: identity.match(/[A-F0-9]{40}/)[0] };
}
function inspect(bundle, version) {
  const plist = join(bundle, "Contents/Info.plist");
  const field = (key) => run("plutil", "-extract", key, "raw", plist);
  assert.equal(field("CFBundleIdentifier"), "com.hsi.goose");
  assert.equal(field("CFBundleShortVersionString"), version);
  assert.equal(field("CFBundleExecutable"), "tauri-app");
  assert.deepEqual(
    run("lipo", "-archs", join(bundle, "Contents/MacOS/tauri-app"))
      .split(/\s+/)
      .sort(),
    ["arm64", "x86_64"],
  );
  run("codesign", "--verify", "--deep", "--strict", bundle);
}
function validateZip(file, version, dir) {
  const unpack = join(dir, "unpacked");
  run("ditto", "-x", "-k", file, unpack);
  const bundle = join(unpack, app);
  inspect(bundle, version);
  run(
    "codesign",
    "--verify",
    "--strict",
    '-R=anchor apple generic and certificate leaf[subject.OU] = "' + team + '"',
    bundle,
  );
  run("xcrun", "stapler", "validate", bundle);
  run("spctl", "--assess", "--type", "execute", "--verbose=2", bundle);
}
function notarize(release, version, dir, auth, pubkey) {
  const hash = download(release, source, dir);
  download(release, source + ".sig", dir);
  const archive = join(dir, source);
  writeFileSync(archive + ".pub", Buffer.from(pubkey, "base64"));
  writeFileSync(
    archive + ".minisig",
    Buffer.from(readFileSync(archive + ".sig", "utf8"), "base64"),
  );
  run("minisign", "-Vm", archive, "-p", archive + ".pub");
  // Preserve the exact signed bytes and Apple request ID across interrupted waits.
  const cache = join(homedir(), "Library/Caches/com.hsi.goose.release", hash);
  mkdirSync(cache, { recursive: true, mode: 0o700 });
  const submission = join(cache, "submission.zip"),
    receipt = join(cache, "receipt.json");
  const bundle = join(dir, app);
  const notary = (...args) =>
    JSON.parse(
      run(
        "xcrun",
        "notarytool",
        ...args,
        "--keychain-profile",
        auth.profile,
        "--output-format",
        "json",
      ),
    );
  if (!existsSync(receipt)) {
    run("tar", "-xzf", archive, "-C", dir, app);
    inspect(bundle, version);
    run(
      "codesign",
      "--force",
      "--timestamp",
      "--options",
      "runtime",
      "--sign",
      auth.identity,
      bundle,
    );
    run(
      "ditto",
      "-c",
      "-k",
      "--sequesterRsrc",
      "--keepParent",
      bundle,
      submission,
    );
    const { id } = notary("submit", submission);
    assert.ok(id);
    writeFileSync(
      receipt,
      JSON.stringify({ id, checksum: sha(readFileSync(submission)) }),
    );
  } else {
    const saved = JSON.parse(readFileSync(receipt));
    assert.equal(sha(readFileSync(submission)), saved.checksum);
    run("ditto", "-x", "-k", submission, dir);
  }
  const { id } = JSON.parse(readFileSync(receipt));
  console.log("Waiting for Apple", id);
  const { status } = notary("wait", id, "--timeout", "30m");
  assert.equal(status, "Accepted", "Apple status " + status + " for " + id);
  run("xcrun", "stapler", "staple", bundle);
  const file = join(dir, `Goose-${version}.zip`);
  run("ditto", "-c", "-k", "--sequesterRsrc", "--keepParent", bundle, file);
  validateZip(file, version, dir);
  return sha(readFileSync(file));
}

export function notes(body, version) {
  if (body.includes("brew install --cask sago-cream/tap/goose")) return body;
  return `## macOS

\`\`\`sh
brew install --cask sago-cream/tap/goose
open -a "Goose Overlay"
\`\`\`

[Notarized universal ZIP](https://github.com/${repo}/releases/download/v${version}/Goose-${version}.zip) · [Windows x64 installer](https://github.com/${repo}/releases/download/v${version}/Goose-x64-setup.exe)

The DMG and Mac in-app update are ad hoc signed. Windows SmartScreen may warn about the unsigned installer.

${body}`;
}

export function homebrew(
  version,
  auth,
  pubkey,
  { rehearse = false, validate = false } = {},
) {
  const release = latest(version);
  const name = `Goose-${version}.zip`;
  const dir = mkdtempSync(join(tmpdir(), "goose-release-"));
  try {
    const published = release.assets.some((asset) => asset.name === name);
    let digest;
    if (published && !rehearse) {
      digest = download(release, name, dir);
      validateZip(join(dir, name), version, dir);
    } else {
      assert.ok(!validate, "No published ZIP to verify");
      digest = notarize(release, version, dir, auth, pubkey);
      if (rehearse) {
        console.log("Rehearsal passed. No GitHub changes.");
        return;
      }
      latest(version);
      run(
        "gh",
        "release",
        "upload",
        release.tag_name,
        join(dir, name),
        "--repo",
        repo,
      );
    }
    const current = latest(version);
    assert.equal(
      current.assets.find((a) => a.name === name)?.digest,
      "sha256:" + digest,
    );
    const cask = api(caskPath + "?ref=main");
    const before = Buffer.from(cask.content, "base64").toString();
    const after = updateCask(before, version, digest);
    mkdirSync(join(dir, "Casks"));
    const path = join(dir, "Casks", "goose.rb");
    writeFileSync(path, after);
    run("brew", "style", path);
    if (validate) {
      assert.equal(after, before, "Cask is stale");
      console.log("Live cask and notarized ZIP verified");
      return;
    }
    if (after !== before) {
      latest(version);
      // A concurrent tap edit must cause a conflict, never a blind overwrite.
      run(
        "gh",
        "api",
        "--method",
        "PUT",
        caskPath,
        "-f",
        "branch=main",
        "-f",
        "sha=" + cask.sha,
        "-f",
        "content=" + Buffer.from(after).toString("base64"),
        "-f",
        "message=chore: update Goose to v" + version,
      );
    }
    const live = api(caskPath + "?ref=main");
    assert.equal(Buffer.from(live.content, "base64").toString(), after);
    const body = notes(current.body ?? "", version);
    if (body !== current.body) {
      writeFileSync(join(dir, "notes.md"), body);
      run(
        "gh",
        "release",
        "edit",
        release.tag_name,
        "--repo",
        repo,
        "--notes-file",
        join(dir, "notes.md"),
      );
    }
    console.log("Homebrew ready", release.html_url);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
