# Desktop release checklist

## Rehearsal

Open a PR to main or select **Desktop releases → Run workflow** on a branch.
Both routes use a disposable updater key and cannot publish. For real Apple signing, run the workflow on main with **Rehearse Apple notarization** selected. Changes to the notarization script also rehearse Apple signing on main without publishing unless the version changes.

- Confirm the browser suite, sprite checks, Rust tests and both packaging jobs pass.
- The Mac runner mounts the DMG and checks both executable architectures and the ad hoc signature. Windows installs and removes the NSIS package.
- Each runner installs a 0.0.1 test client, updates through a temporary local feed and checks the installed binary against the packaged candidate after restart.
- Inspect the Windows UI artifact for the settings and reminder screenshots. WebView2 exercises preferences and replies. A disposable Windows desktop supplies real pointer input for the drag test.
- The verified-release artifact contains both installers, the Mac updater archive, two signatures and latest.json. Rehearsal signatures only work with the disposable key. Never publish these files directly.
- Check idle CPU and memory over a long session, resume after sleep, and try both a second display and a full-screen app. Check that the pet releases the cursor immediately on movement and that hiding it stops sound and reminders.

## Publish

1. Run `bun run release:prepare patch` on a version branch (or use `minor` or `major`). Add `--dry-run` to preview. Commit the package, Tauri and Cargo version changes and merge the PR. No local Apple tools, tag push or running Mac are needed.
2. A change to the package version on main starts distribution. GitHub Actions rebuilds both platforms and runs the tests. A hosted Mac signs the universal app and DMG with Developer ID, submits the DMG to Apple, staples both tickets and checks Gatekeeper. The ZIP and updater archive contain the signed app. The signing job verifies both updater signatures against the embedded public key.
3. Review the verified-release artifact and approve **Production** in GitHub Actions. The workflow checks tap access, creates the tag and GitHub release from the reviewed commit, verifies the asset digests and updates the Homebrew cask. Keep main at the reviewed commit until approval.
4. Test `brew upgrade --cask sago-cream/tap/goose` and **Check for Updates…** from a previous release. Windows lacks an Authenticode certificate and SmartScreen may warn on first install.

## GitHub environments

Restrict both environments to the main branch. Keep a secure backup of the updater key.

- **release** holds `APPLE_DEVELOPER_CERTIFICATE_P12_BASE64`, `APPLE_DEVELOPER_CERTIFICATE_PASSWORD`, `APPLE_NOTARY_PRIVATE_KEY`, `APPLE_NOTARY_KEY_ID`, `APPLE_NOTARY_ISSUER_ID` and `TAURI_SIGNING_PRIVATE_KEY`. The updater public key must match the installed app.
- **Production** requires maintainer approval. Its `HOMEBREW_TAP_DEPLOY_KEY` is a dedicated write deploy key for sago-cream/homebrew-tap.

## Recovery

Re-run failed jobs for transient errors. A failed Apple submission blocks publication. Never move a public tag or replace public assets. Inspect an incomplete draft before retrying. If publication succeeded but the tap push failed, re-run only the failed publication job from the same run within the seven-day artifact retention period. It verifies all public checksums and the tag before retrying the tap update. If main advanced before approval, prepare a newer version.
