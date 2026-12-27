# Asset Pipeline

## Classic

Classic uses `classic_spritesheet.png`. Run `bun run sprites:rebuild` to
regenerate the stepped contours from `tools/sprites/classic-motion.ts`.
The original `goose_spritesheet.png` remains available for existing atlas users.

The Classic sheet has 16 columns and ten rows in idle, walk, turn,
inspect, honk, hydrate, alert, posture, wait and cheer order. Each cell is 128 × 128 pixels,
with every 64 × 64 model pixel expanded to a 2 × 2 block. Use
`src/lib/goose/pixelMotion.ts` for the frame durations in milliseconds.
The goose offers a glass on one wing and opens both wings for a stretch.
One short burst of accent marks indicates the silent honk.

Run `bun run sprites:check` to compare every frame against the drawing code.

## Refresh Rules

- Keep generated source images outside the runtime bundle unless they are needed by the app.
- Do not use absolute local paths in asset tooling.
- Keep `tools/sprites/reference-goose.png` as the source of truth for Classic’s style and proportions.
- Keep sprite dimensions stable unless renderer constants and validation rules change together.
- Regenerate `static/favicon.png` from `src-tauri/icons/icon.png` when the application icon changes.
