# Architecture

SvelteKit produces a static browser app. The entry route selects Studio, the desktop overlay or the settings window. All three use the same Svelte sprite component and TypeScript playback code.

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
`behavior.ts` layers temporary actions over idle, walk, turn and inspection.
Its per-pet memory includes energy, curiosity, confidence, confusion, attachment, misses
and reminder responses. Handling interrupts play and suspends reminders.
A chase resolves into a snap and carry or a skid. After a miss the goose looks at the last spot. After three it
stares at the viewer. Height changes use viewport coordinates, without inspecting app windows.
`calls.ts` synthesizes seven short calls and closes the audio context after playback.
`reminders.ts` uses wall-clock deadlines for scheduling and animation time
for the approach, attention, demonstration, wait, call and departure.
The studio uses the same sequence with shorter waits. The overlay stores
deadlines in local storage and receives menu events from `tray.rs`.

The three reply buttons report separate click regions only while a prompt is visible.
The body and neck capture the pointer during a drag. The webview reports
their bounds in physical pixels to `pet_input.rs`, which checks the cursor
relative to the overlay origin. The window ignores clicks outside those
bounds unless a drag is active. If updates stop for one second the window
returns to click-through mode. On drop the new walking height stays in
memory until the next flight or drag. The current reminder resumes.

Rust samples the cursor every 88 ms at a distance and every 24 ms near
the goose or during a drag. Only nearby movement and boundary changes go
to the webview. The tray owns a session-only opt-in for cursor nudges.
The one-shot test samples the real pointer after a short delay. Its
authorization expires after five seconds and is consumed on the first
carry. Each step checks input, distance, target freshness and elapsed time.
On macOS, `mac_cursor.rs` uses Quartz global display points for both the
read and the warp. Moving one point relative to the live cursor avoids
converting a webview-local destination across display scales. The app
leaves mouse association unchanged and checks the result after each warp.
Trackpad positions can be fractional. Quartz can truncate both axes on
a warp, so Goose rounds the target first and uses the measured change
on both axes when checking for external input on the next poll.
The live round-trip test is excluded from ordinary test runs because it
moves the system pointer.

The webview refreshes stationary hit regions every 450 ms and sends
changing geometry at most about 36 times per second during motion.

## Settings and updates

The tray opens a single settings window. Launching the executable with
`--settings` opens the same window at startup. Only that window can
change launch-at-login preferences. Changes use local storage events to
update the overlay. The overlay owns the deadlines. Try now bypasses
quiet hours without advancing them. Cursor permissions live in memory.

On macOS and Windows, automatic update checks are opt-in. The updater asks
before installing and verifies the downloaded payload with the embedded
public key.

## Shared playback

`clock.ts` schedules Studio playback with animation frames. The pet uses
a single timeout targeting the next frame or state boundary, with a 34 ms
step during travel. Input wakes it early. It caps elapsed time on resume so a background tab cannot cause
a large jump. `animationManifest.ts` maps clip time to a looping frame.
`Sprite.svelte` uses the common 16-column grid and crops
the selected sheet using CSS. The sprite needs no WebGL context or native
API. The studio stops its clock while paused.

The Playwright suite serves the production build and checks all three entry modes
in Chromium, Firefox and WebKit. Native window flags require separate OS testing.
