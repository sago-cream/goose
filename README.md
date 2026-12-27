# Goose

Goose Studio opens with Pixel 3D, a rotatable pixel-art goose. Drag the goose sideways
or focus it and use the arrow keys to inspect it. Press Home or choose Reset
view to return to the original angle. The Pixel 3D download contains 160 transparent
frames rendered at the default angle. The desktop companion uses this sheet.
The studio renders the same poses at any angle without WebGL.

Classic has its own 160-frame sheet drawn directly on a 64 × 64 pixel grid.
Choose Classic or Pixel 3D from the desktop tray to remember your preferred goose.
Classic and its three close
variants, Tuft, Biscuit, and Pebble, share a tall, white pixel-art silhouette.
Play any of seven clips to compare Classic’s waddle, Pip’s hop, Ink’s high step, Fold’s rocking paper
wings, Brick’s stomp, and Wisp’s glide side by side. Pause, step
through frames, change speed, mirror the preview, or download the selected
PNG sheet. The demo starts paused when reduced motion is enabled.

## Try a reminder

Select Classic or Pixel 3D and choose **Water break** or **Posture break**. The goose
walks over, looks up and offers a glass or demonstrates a stretch. Try
**Done** for a happy hop, **Snooze 5 min** or **Dismiss** for a quiet exit.
Studio shortens the wait and leaves desktop timers alone.

The desktop goose wanders quietly between reminders. It prompts for water
every 40 minutes and posture every 30 minutes. Unanswered prompts get one
silent honk, then the goose leaves. Use the tray menu to respond, request a
break, pause reminders, toggle local quiet hours (22:00–08:00 by default)
or quit. The overlay stays click-through. Deadlines and preferences persist
locally. Overdue reminders are combined on wake.

## Stack

- Tauri 2 for the transparent desktop shell.
- Rust for native bootstrap and window configuration.
- SvelteKit and TypeScript for the overlay surface.
- A 64 × 64 software renderer for Pixel 3D.
- CSS sprite cropping and requestAnimationFrame for playback.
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

Pixel 3D uses a 16-column grid with one row per clip. The other nine PNGs share the coordinates in `static/assets/goose_spritesheet.json`.
Animation clips are declared in `src/lib/goose/animationManifest.ts` and
validated by `bun run sprites:check`.

See `docs/ASSET_PIPELINE.md` for sprite requirements and refresh rules.
