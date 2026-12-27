# Desktop release checklist

## Rehearsal

Open a PR to main or select **Desktop releases → Run workflow** on a branch.
Both routes use a disposable signing key. No public release is created.

- Confirm the browser suite, sprite checks, Rust tests and both packaging jobs pass.
- The Mac runner mounts the DMG and checks both executable architectures and the ad hoc signature. Windows installs and removes the NSIS package.
- Each runner installs a 0.0.1 test client, updates through a temporary local feed and checks the installed binary against the packaged candidate after restart.
- Inspect the Windows UI artifact for the settings and reminder screenshots. WebView2 exercises preferences and replies. A disposable Windows desktop supplies real pointer input for the drag test.
- The verified-release artifact contains both installers, the Mac updater archive, two signatures and latest.json. Rehearsal signatures only work with the disposable key. Never publish these files directly.
- Check idle CPU and memory over a long session, resume after sleep, and try both a second display and a full-screen app. Check that the pet releases the cursor immediately on movement and that hiding it stops sound and reminders.

## Publish

1. Confirm the intended main revision passed rehearsal. Review release notes and any distribution warnings. Keep a secure backup of the updater key. The repository secret `TAURI_SIGNING_PRIVATE_KEY` must match the public key in the installed application.
2. From a clean, current main checkout, run `bun run release patch --dry-run` and review the proposed version. Use minor or major for larger changes.
3. Only when ready to publish, run `bun run release patch`. This synchronizes package.json, tauri.conf.json and both Cargo files, then pushes the commit and stable version tag.
4. The tag run checks main ancestry and version agreement, rebuilds, repeats the upgrade tests and verifies both real signatures with the embedded public key. Only the final job can write a GitHub release. It uploads the complete set to a draft before publishing.
5. Inspect the public assets and exercise **Check for Updates…** from an older installed release on each platform. The first release establishes the feed.

## Recovery

A failed build or signature check leaves the previous public feed in place.
Re-run transient failures. If a draft remains after an interrupted upload, inspect its assets before removing or publishing it. Never replace a public version or move its tag. Ship fixes with a higher version. Keep the signing key stable across updates.

Updater signatures authenticate downloads within Goose. The Mac package is ad hoc signed and lacks Apple notarization. The Windows installer lacks an Authenticode certificate. Gatekeeper or SmartScreen may warn or block first-time installs. Review this trade-off before public distribution.
