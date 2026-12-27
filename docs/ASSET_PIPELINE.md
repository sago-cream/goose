# Asset Pipeline

Each entry in `src/lib/goose/flock.ts` selects a transparent PNG in
`static/assets/`. All ten use the 128 by 128 pixel cells defined in
`goose_spritesheet.json`. Its default image is Classic. To use another set
in an external atlas loader, set `meta.image` to the downloaded filename.

## Animation Clips

Clip definitions live in `src/lib/goose/animationManifest.ts`.

Current clips:

- `idle`: 4-frame ambient standing cycle from `goose_actions`.
- `walk`: 8-frame right-facing walking cadence from `goose_walk`.
- `turn`: 4-frame pivot from `goose_actions`, with a front, rear or over-the-shoulder view.
- `inspect`: 4-frame looking or foraging cycle from `goose_actions`.
- `honk`: 6-frame open-beak attention cycle from `goose_reminders`.
- `hydrate`: 5-frame hydration reminder cycle with a small attached water drop from `goose_reminders`.
- `alert`: 4-frame reserved reminder cycle for future hydration or posture prompts.

Every clip must start from an idle-compatible contact pose. Short action clips must also end on an idle-compatible contact pose so the renderer can switch between states without a visual pop. The renderer restarts each clip at frame 0 on state changes, so frame 0 is the entry transition frame for every cycle.

The deterministic rebuilder in `tools/sprites/rebuild-goose-atlas.ts` owns this contract:

- `idle` begins and ends in the neutral standing pose, with subtle body motion in the middle frames.
- `walk` starts from a neutral standing contact pose before entering the individual gait.
- `turn`, `inspect`, `honk`, `hydrate`, and `alert` start and end in neutral standing contact poses.
- Reminder effects must stay attached to the goose silhouette and must not add detached particles, shadows, text, guide marks, or scenery.

## Validation

Run:

```bash
bun run sprites:check
```

For each sheet, the validator checks that required sprite groups exist, every frame stays inside atlas bounds, and every frame remains 128 by 128 pixels.

## Rebuilding

Run:

```bash
bun run sprites:rebuild
```

Classic, Tuft, Biscuit and Pebble are drawn in `tools/sprites/classic.ts`.
Their shared 64-pixel grid scales to 128-pixel cells with a single hard
outline. The original `tools/sprites/reference-goose.png` serves as a visual
reference only. Five stylized sets each
have a drawing function in `tools/sprites/birds.ts`. A shared frame name
selects the action. Each drawing defines its own proportions, joints and
walk cycle. The rebuilder renders the drawings to PNG using resvg. Pip,
Ink, Fold and Wisp also ship vector previews for the enlarged stage.

The tenth set is the 3D model in `src/lib/goose/model.ts`. After changing
its geometry, lighting or key poses, run `bunx playwright install chromium`
once and then `bun run sprites:3d` to regenerate `sculpt_spritesheet.png`.
This separate step renders each pose in Chromium with software WebGL,
downsamples it to the common grid, and preserves transparency. The checked-in
sheet works without Chromium or Three.js at playback time. Use
`bun run sprites:check` to validate the result.

Frame durations are in `src/lib/goose/animationManifest.ts`. Use
`frameStarts(set, clip)` to get each frame's starting time in milliseconds
followed by the total loop length. A PNG contains poses only. The studio
uses one clock and each set's own timings so the thumbnails stay in step
with the corresponding stage preview.

## Refresh Rules

- Keep generated source images outside the runtime bundle unless they are needed by the app.
- Do not use absolute local paths in asset tooling.
- Keep `tools/sprites/reference-goose.png` as the source of truth for Classic’s style and proportions.
- Keep atlas frame names stable or update `animationManifest.ts` in the same commit.
- Keep sprite dimensions stable unless renderer constants and validation rules change together.
- Regenerate `static/favicon.png` from `src-tauri/icons/icon.png` when the application icon changes.
