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

## Publish from a Mac

Use a trusted Mac with Xcode, Bun, Node, Rust, Homebrew, GitHub CLI and `brew install minisign`. Authenticate Git and `gh` for writes to Goose and `sago-cream/homebrew-tap`. Install the team's Developer ID Application certificate with its private key in Keychain. Set `git config --local goose.notaryProfile "PROFILE NAME"` to an existing notarytool Keychain profile or export `GOOSE_NOTARY_PROFILE`. Apple credentials stay on the Mac.

1. On a version branch run `bun run release:prepare patch` (or `minor` / `major`). Add `--dry-run` to preview. Commit the package, Tauri and Cargo version changes and merge through a reviewed PR. This step never pushes a tag.
2. Confirm the intended main revision passed rehearsal. Back up the updater key. The repository secret `TAURI_SIGNING_PRIVATE_KEY` must match the app's public key.
3. From clean, up-to-date main run **`bun run release`**. Keep the Mac awake and online until Homebrew is ready.
4. Test `brew install --cask sago-cream/tap/goose` or upgrade an existing install. Exercise **Check for Updates…** on both platforms.

The command checks credentials and version, pushes only the new version tag, then waits for that commit's Desktop releases workflow. GitHub rebuilds, tests upgrades, verifies updater signatures and publishes the installers and feed. **GitHub publication precedes notarization.** A Mac-side failure can leave the new updater feed live while Homebrew stays on the previous version.

The Mac verifies the release archive against GitHub's digest and the embedded updater key before extraction. It checks the app identity, version and architectures, signs with hardened runtime, submits to Apple, staples the ticket and checks the unpacked ZIP with Gatekeeper. It uploads the versioned ZIP, verifies the remote digest, checks cask style, updates only version and SHA-256 using the tap file's current revision, and adds install instructions to the release notes.

## Verify and resume

Use a checkout with the target version and trusted updater public key. Only the latest stable release can update the tap.

- `bun run release --verify` checks the public ZIP and live cask without publishing.
- `bun run release --rehearse` verifies the public updater and exercises Apple signing and notarization without writing to GitHub. It can submit to Apple. The signed submission and receipt are cached by archive digest under `~/Library/Caches/com.hsi.goose.release/` for retries.
- `bun run release --resume` waits for an existing tag's workflow, resumes notarization or validates an existing ZIP, then finishes the tap and notes. It never replaces an asset or moves a tag. For a rejected submission inspect `xcrun notarytool log REQUEST_ID --keychain-profile "PROFILE NAME"` before retrying. After correcting signing issues, remove only that archive's cache directory to submit again.

## Recovery

A failed build or signature check leaves the previous public feed in place.
Re-run transient failures. If a draft remains after an interrupted upload, inspect its assets before removing or publishing it. Never replace a public version or move its tag. Ship fixes with a higher version. Keep the signing key stable across updates.

Updater signatures authenticate downloads within Goose. The automated Mac DMG and updater archive are ad hoc signed. The Homebrew ZIP carries a separate Developer ID signature and notarization ticket. The Windows installer lacks an Authenticode certificate. Gatekeeper or SmartScreen may warn or block first-time installs. Review this trade-off before public distribution.
