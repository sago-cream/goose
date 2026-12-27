# Architecture

SvelteKit produces a static browser app. The entry route selects one of two
hosts. Both use the same Svelte sprite component and TypeScript playback code.

## Browser studio

The default browser entry loads `Studio.svelte` on demand, including its
fonts and icons. The studio owns the selected set, clip, speed, direction
and playback time. Its controls use native buttons and a select for touch
and keyboard access. `Meadow.svelte` draws a static pixel landscape once
on a low-resolution canvas.

The 3D set loads Three.js on demand in `ModelView.svelte`. The same frame
boundaries drive both the PNG and the live model. The model interpolates
between poses and applies the viewer’s rotation independently of clip time.
If WebGL initialization fails the sprite remains visible. The desktop
overlay loads neither the studio nor the model.

## Desktop overlay

Tauri configures the transparent, click-through window in
`src-tauri/src/overlay.rs`. The route detects Tauri with `isTauri()`.
A browser can also preview this mode with `?overlay` without native privileges.
`GooseRenderer.svelte` measures the viewport and passes elapsed time to
`motion.ts`. The returned position, direction, state and state timer drive
the Classic goose. Window behavior stays in Rust.

## Shared playback

`clock.ts` owns the animation frame callback and returns a cancellation
function. It caps elapsed time on resume so a background tab cannot cause
a large jump. `animationManifest.ts` maps clip time to a looping frame.
`Sprite.svelte` reads the shared atlas coordinates at build time and crops
the selected sheet using CSS. The sprite needs no WebGL context or native
API. The studio stops its clock while paused.

The Playwright suite serves the production build and checks both entry modes
in Chromium, Firefox and WebKit. Native window flags require separate OS testing.
