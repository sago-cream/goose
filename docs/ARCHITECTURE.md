# Architecture

SvelteKit produces a static browser app. The entry route selects one of two
hosts. Both use the same Svelte sprite component and TypeScript playback code.

## Browser studio

The default browser entry loads `Studio.svelte` on demand, including its
fonts and icons. The studio owns the selected clip, speed, direction
and playback time. Its controls use native buttons and a select for touch
and keyboard access. `Meadow.svelte` draws a static pixel landscape once
on a low-resolution canvas.

The studio and desktop overlay use the same Classic PNG and frame timings.

## Desktop overlay

Tauri configures the transparent, click-through window in
`src-tauri/src/overlay.rs`. The route detects Tauri with `isTauri()`.
A browser can also preview this mode with `?overlay` without native privileges.
`GooseRenderer.svelte` measures the viewport and passes elapsed time to
`motion.ts`. The returned position, direction, state and state timer drive
the Classic sprite. A turn flips the sprite when it faces away.
Ambient motion is limited to idle, walk, turn and inspection.
`reminders.ts` uses wall-clock deadlines for scheduling and animation time
for the approach, attention, demonstration, wait, call and departure.
The studio uses the same sequence with shorter waits. The overlay stores
deadlines in local storage and receives menu events from `tray.rs`.

The body and neck capture the pointer during a drag. The webview reports
their bounds in physical pixels to `pet_input.rs`, which checks the cursor
relative to the overlay origin. The window ignores clicks outside those
bounds unless a drag is active. If updates stop for one second the window
returns to click-through mode. On drop the new walking height stays in
memory and the current reminder resumes.

## Shared playback

`clock.ts` owns the animation frame callback and returns a cancellation
function. It caps elapsed time on resume so a background tab cannot cause
a large jump. `animationManifest.ts` maps clip time to a looping frame.
`Sprite.svelte` uses the common 16-column grid and crops
the selected sheet using CSS. The sprite needs no WebGL context or native
API. The studio stops its clock while paused.

The Playwright suite serves the production build and checks both entry modes
in Chromium, Firefox and WebKit. Native window flags require separate OS testing.
