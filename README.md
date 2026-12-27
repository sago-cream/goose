# Goose

Goose Studio previews Classic, a pixel-art goose with 51 animations and 816 frames.
Pause, step through frames, change speed, mirror the preview, or download the selected
PNG sheet. The demo starts paused when reduced motion is enabled.

## Show the desktop pet

Choose **Show desktop pet** in the web studio to let Classic wander over this tab.
Select any animation to try it on the roaming goose. Drag it by its body or neck
and hold for a few seconds. It kicks, protests and eventually hangs limp.
Release it to land at a new height. Pending reminders resume on release.
It also hops, flutters and glides between virtual perches.

Hover over its head to pet it, circle twice to make it dizzy, or linger a
short distance ahead of its bill to invite a chase. Moving away breaks a catch.
Choose **Catch** to try it directly. Move the pointer into the middle of
the page and hold still. The goose uses your existing pointer throughout.

Try **Quirks** with the pet visible. The goose can forget why it walked
somewhere, stumble while preening, nod off on its feet or startle itself
with a honk.
The small tray along the bottom lets you trigger and answer reminders.
Press Escape or choose Hide to close the preview. Its timer state lasts only
until the preview closes.

Launch the desktop app with `bun run tauri dev` to run the goose above other
windows. The native app opens directly into the transparent overlay. Use its
menu bar or system tray icon for reminders, settings and Quit Goose.

Calls occur at random intervals of 8–20 minutes of active pet time, with
additional reactions to handling and play. Use **Mute Goose** in the desktop tray. Sound depends on webview audio permissions.

On macOS and Windows, select **Catch my cursor once** in the menu bar
or system tray. Move into open space within 1.25 seconds and hold still.
This lets the goose nudge the cursor for one catch. **Cursor nudges**
controls future spontaneous catches and is off at launch. If you
enable it in the tray, a successful catch can move the pointer slightly for
three waddles (about 2.5 seconds). Move the mouse, click or hold Escape to stop the nudge.
The goose never locks the cursor. To try a catch, leave the pointer still
about 90 points in front of its bill while it watches and approaches.
The web demo cannot move the system cursor. On macOS, the native app
checks the resulting position and displays a short notice if the move fails.

## Try a reminder

Choose **Water break** or **Posture break**. The goose
walks over, looks up and offers a glass or demonstrates a stretch. Try
**Done** for a happy hop, **Snooze 5 min** or **Dismiss** for a quiet exit.
Studio shortens the wait and leaves desktop timers alone.

The desktop goose wanders between reminders. It prompts for water
every 40 minutes and posture every 30 minutes. Unanswered prompts get one
honk, then the goose leaves. Response actions appear in the tray only during a break.
Use the tray to pause reminders, toggle local quiet hours (22:00–08:00 by default)
or quit. Clicks outside the goose pass through to your apps. Deadlines and preferences persist
locally. Overdue reminders are combined on wake.

## Desktop updates

On macOS or Windows, choose **Check for Updates…** from the goose menu.
Goose contacts GitHub only when you ask. Choose **Install and Restart** to
download and verify the update, or **Later** to keep your current version.
Drag the Mac app into Applications before using the updater.

### Publishing

From a clean, up-to-date `main`, run `bun run release patch` (or `minor` or
`major`). This bumps the package, app and Cargo versions and pushes the
release commit and tag. A matching stable `vX.Y.Z` tag triggers GitHub
Actions. It builds a universal Mac DMG and Windows x64 NSIS installer,
signs the update payloads, checks both signatures, and publishes the
installers and `latest.json` together. A branch run from the Actions tab
uses a temporary key and never publishes.

Keep the private key backed up outside the repository. The Actions secret
`TAURI_SIGNING_PRIVATE_KEY` must match the public key in the installed app.
Replacing the key without a migration prevents existing installs from updating.
Updater signatures are independent of platform signing. These builds use ad hoc
Mac signing and have no Apple notarization or Windows Authenticode certificate.

## Stack

- Tauri 2 for the transparent desktop shell.
- Rust for native bootstrap and window configuration.
- SvelteKit and TypeScript for the overlay surface.
- A 64 × 64 pixel grid for Classic.
- CSS sprite cropping with a timer that sleeps between overlay frames.
- Bun for JavaScript package management and scripts.

## Repository Layout

```text
src/lib/goose/          Motion rules, sprite clips, and goose-specific types
src/lib/components/     Svelte renderer host components
src/routes/             Browser studio and desktop overlay entry point
src-tauri/src/          Native bootstrap and overlay window setup
static/assets/          Runtime sprite atlas and atlas JSON
tools/sprites/          Asset validation utilities
docs/                   Architecture, roadmap, and asset pipeline notes
```

## Development

Install dependencies:

```bash
bun install
```

Run the demo with `bun run dev` and open the printed URL. Add `?overlay` to
preview the desktop animation in a browser. Use `bun run dev --host 0.0.0.0`
on a trusted network to try the demo from a phone. For static hosting, run
`bun run build` and serve `build/` at the site root.

Run the desktop app:

```bash
bun run tauri dev
```

Run checks:

```bash
bun run check
bun run sprites:check
bun run build
bunx playwright install chromium firefox webkit
bunx playwright test
cd src-tauri && cargo fmt --check
cd src-tauri && env CARGO_TARGET_DIR=/tmp/goose-tauri-target cargo check
```

The temporary Cargo target avoids stale Tauri generated permission files from older absolute checkout paths.

## Assets

The Classic sheet uses a 16-column grid with one row per clip. Animation clips are declared in `src/lib/goose/pixelMotion.ts` and
validated by `bun run sprites:check`.

See `docs/ASSET_PIPELINE.md` for sprite requirements and refresh rules.
