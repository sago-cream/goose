// Desktop installers and the signed update feed ship together from the tag.
module.exports = {
  git: {
    commitMessage: "chore: release goose-overlay v${version}",
    tagName: "v${version}",
    requireBranch: "main",
    push: true,
  },
  github: { release: false },
  hooks: {
    "before:bump": "bun run format:check && bun run check",
    "after:bump": "node tools/sync-version.mjs",
    "before:git:release":
      "git add src-tauri/tauri.conf.json src-tauri/Cargo.toml src-tauri/Cargo.lock",
  },
  npm: { publish: false },
};
