# Asset Pipeline

## Classic

Classic plays `classic-runtime.png` and exports `classic_spritesheet.png`. Run `bun run sprites:rebuild` to
regenerate the stepped contours from `tools/sprites/classic-motion.ts`.
The original `goose_spritesheet.png` remains available for existing atlas users.

The Classic sheet has 16 columns and 51 rows in the order defined by `timing`.
Each exported cell is 128 × 128 pixels,
with every 64 × 64 model pixel expanded to a 2 × 2 block. Use
`src/lib/goose/pixelMotion.ts` for the frame durations in milliseconds.
The goose offers a glass on one wing and opens both wings for a stretch.
One short burst of accent marks indicates the honk.

Run `bun run sprites:check` to compare every frame against the drawing code.

## Refresh Rules

- Keep generated source images outside the runtime bundle unless they are needed by the app.
- Do not use absolute local paths in asset tooling.
- Keep `tools/sprites/reference-goose.png` as the source of truth for Classic’s style and proportions.
- Keep sprite dimensions stable unless renderer constants and validation rules change together.
- Run `bun tools/sprites/icons.ts` to rebuild the desktop icons and favicon from the two SVG drawings. Both trays use the footprints in `tray-template.svg`. macOS tints the 36 px mask. The Windows build uses a 32 px PNG with orange fill and a dark outline.
