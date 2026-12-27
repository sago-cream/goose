import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { api, compare, credentials, homebrew, repo, run } from "./homebrew.mjs";
import "./ci/version.mjs";

const [mode, ...extra] = process.argv.slice(2);
assert.ok(
  !extra.length &&
    [undefined, "--verify", "--rehearse", "--resume"].includes(mode),
  "Use release, release --verify, release --rehearse or release --resume",
);
const { version } = JSON.parse(readFileSync("package.json"));
const { plugins } = JSON.parse(readFileSync("src-tauri/tauri.conf.json"));
const tag = "v" + version;
const git = (...args) => run("git", ...args);
const remote = "https://github.com/" + repo + ".git";

async function waitForRelease(head) {
  const deadline = Date.now() + 90 * 60_000;
  const path = `repos/${repo}/actions/workflows/desktop.yml/runs?event=push&head_sha=${head}`;
  console.log("Waiting for desktop checks and publication", tag);
  while (Date.now() < deadline) {
    const workflow = api(path).workflow_runs.find((r) => r.head_branch === tag);
    if (workflow?.status === "completed") {
      assert.equal(
        workflow.conclusion,
        "success",
        "Check " + workflow.html_url,
      );
      return;
    }
    await delay(30_000);
  }
  throw Error(
    "Timed out. Check GitHub Actions and use bun run release --resume.",
  );
}

if (mode === "--verify" || mode === "--rehearse") {
  homebrew(
    version,
    mode === "--verify" ? null : credentials(),
    plugins.updater.pubkey,
    { validate: mode === "--verify", rehearse: mode === "--rehearse" },
  );
} else {
  assert.equal(
    git("status", "--porcelain"),
    "",
    "Release requires a clean checkout",
  );
  const auth = credentials();
  const ref = "refs/tags/" + tag;
  const remoteTag = git("ls-remote", remote, ref, ref + "^{}");
  let head;
  if (mode === "--resume") {
    assert.ok(remoteTag, "No published tag to resume");
    head = remoteTag.split("\n").at(-1).split("\t")[0];
  } else {
    assert.equal(git("branch", "--show-current"), "main");
    head = git("rev-parse", "HEAD");
    assert.equal(
      git("ls-remote", remote, "refs/heads/main").split("\t")[0],
      head,
      "Update main first",
    );
    assert.ok(!remoteTag, "Tag exists. Use --resume to finish distribution.");
    assert.ok(api("repos/" + repo).permissions.push);
    const latest = api("repos/" + repo + "/releases/latest").tag_name;
    assert.ok(
      latest.startsWith("v") && compare(version, latest.slice(1)) > 0,
      "Merge a newer version first",
    );
    console.log("Publishing", tag, head);
    git("push", remote, head + ":" + ref);
  }
  await waitForRelease(head);
  homebrew(version, auth, plugins.updater.pubkey);
}
