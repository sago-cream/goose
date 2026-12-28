# Developing Goose

## Run locally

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
cargo fmt --manifest-path src-tauri/Cargo.toml --check
CARGO_TARGET_DIR=/tmp/goose-tauri-target cargo check --manifest-path src-tauri/Cargo.toml
```

The temporary Cargo target avoids stale Tauri generated permission files from older absolute checkout paths.

## Goose Studio

Goose Studio previews Classic, a pixel-art goose with 51 animations and 816 frames.
Pause, step through frames, change speed, mirror the preview, or download the selected
PNG sheet. The demo starts paused when reduced motion is enabled.

### Preview the desktop pet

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

## Stack

- Tauri 2 for the transparent desktop shell.
- Rust for window configuration, cursor input, tray controls and updates.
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

## Assets

The Classic sheet uses a 16-column grid with one row per clip. Animation clips are declared in `src/lib/goose/pixelMotion.ts` and
validated by `bun run sprites:check`.

See the [asset pipeline](ASSET_PIPELINE.md) for sprite requirements and refresh rules.

See also [Architecture](ARCHITECTURE.md) and [Releases](RELEASE.md).
