// Prepare a version PR. Only the reviewed main commit may start a release.
module.exports = {
  git: false,
  github: false,
  hooks: {
    "after:bump": "node tools/sync-version.mjs && node tools/ci/version.mjs",
  },
  npm: { publish: false },
};
