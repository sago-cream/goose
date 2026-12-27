# Goose Overlay Roadmap

## Current Product Goal

Build a cross-platform desktop pet for macOS and Windows that lives in a transparent overlay window, moves around the screen, reminds the user about hydration and posture, and later supports opt-in cursor interaction with strict guardrails.

## Engineering Rules

- Keep the app usable even when native permissions are denied.
- Treat cursor and window interaction as opt-in features with hard kill switches.
- Keep the overlay click-through outside the pet and an active drag.
- Keep generated asset tooling portable; no absolute local source paths.
- Keep motion and renderer state in TypeScript until native constraints require Rust.

## Completed

- Transparent always-on-top Tauri overlay window.
- Drag the goose without taking keyboard focus from other windows.
- Shared sprite renderer and browser studio.
- Typed goose motion states.
- Sprite atlas validation.
- Bun-based JavaScript tooling.
- Split Rust bootstrap and overlay modules.
- Scheduled hydration and posture cues with snooze, dismissal and acknowledgment.
- Persistent deadlines, quiet hours and a tray menu for responses, pause and quit.

## Later Milestones

### Native System Awareness

- Implement idle detection.
- Add startup-on-login.
- Add permission checks for macOS accessibility.
- Display supported and unsupported capability states in UI.

### Opt-In Cursor Interaction

- Add Enigo.
- Implement small cursor nudges only.
- Protect with cooldowns, feature flags, and work mode.
- Never let the goose seize the user’s pointer.

### Packaging and QA

- Add packaging and release automation.
- Validate multi-monitor, high-DPI, full-screen, and sleep/wake behavior.
- Add logging for overlay and permission failures.

## Backlog

- Optional posture detection via webcam with explicit consent.
- Audio cues.
- Multiple goose personalities.
- Analytics only if strictly local and user-visible.

## Risks and Guardrails

- macOS accessibility permissions are the main product risk for cursor interaction.
- Transparent overlay behavior can be fragile on multi-monitor and scaling setups.
- The app must never trap pointer input or feel malicious.
- Performance matters more than visual complexity in the first release.
