use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{Emitter, Manager, WebviewWindow, WindowEvent};
#[cfg(target_os = "macos")]
#[path = "mac_cursor.rs"]
mod mac_cursor;
fn nudge(
    window: &WebviewWindow,
    x: f64,
    y: f64,
    direction: i8,
    pixel: f64,
) -> Result<(f64, f64), &'static str> {
    #[cfg(target_os = "macos")]
    {
        let _ = (window, x, y);
        mac_cursor::nudge(direction).map(|(dx, dy)| (x + dx * pixel, y + dy * pixel))
    }
    #[cfg(not(target_os = "macos"))]
    window
        .set_cursor_position(tauri::PhysicalPosition::new(
            x + direction.signum() as f64 * pixel,
            y,
        ))
        .map(|_| (x + direction.signum() as f64 * pixel, y))
        .map_err(|_| "Cursor move unavailable")
}

// Cursor play is session-only. Only the native tray can grant it.
#[derive(Default)]
pub struct CursorPlay {
    pub automatic: AtomicBool,
    pub request: Mutex<Option<Instant>>,
    pub hidden: AtomicBool,
}
#[cfg(target_os = "macos")]
fn stop_requested() -> bool {
    #[link(name = "CoreGraphics", kind = "framework")]
    extern "C" {
        fn CGEventSourceKeyState(state: i32, key: u16) -> bool;
        fn CGEventSourceButtonState(state: i32, button: u32) -> bool;
    }
    // Combined session state, Escape and mouse buttons only while carrying.
    unsafe { CGEventSourceKeyState(0, 53) || (0..3).any(|b| CGEventSourceButtonState(0, b)) }
}
#[cfg(target_os = "windows")]
fn stop_requested() -> bool {
    #[link(name = "user32")]
    extern "system" {
        fn GetAsyncKeyState(key: i32) -> i16;
    }
    [27, 1, 2, 4]
        .iter()
        .any(|key| unsafe { GetAsyncKeyState(*key) < 0 })
}
#[cfg(not(any(target_os = "macos", target_os = "windows")))]
fn stop_requested() -> bool {
    true
}

#[derive(Clone, Copy)]
struct Target {
    rects: [[f64; 4]; 2],
    buttons: Option<[[f64; 4]; 3]>,
    dragging: bool,
    updated: Instant,
    carry: i8,
}

fn poll_delay(near: bool, active: bool) -> Duration {
    Duration::from_millis(if near || active { 24 } else { 88 })
}

impl Target {
    fn can_nudge(&self, elapsed: Duration, moved: bool, dx: f64, dy: f64) -> bool {
        !moved
            && !self.dragging
            && self.carry != 0
            && self.updated.elapsed() <= Duration::from_millis(160)
            && elapsed <= Duration::from_millis(2700)
            && dx.abs() <= 68.
            && dy.abs() <= 60.
    }

    fn accepts(&self, x: f64, y: f64) -> bool {
        self.updated.elapsed() < Duration::from_secs(1)
            && (self.dragging
                || self.rects.iter().chain(self.buttons.iter().flatten()).any(
                    |[left, top, right, bottom]| {
                        x >= *left && x < *right && y >= *top && y < *bottom
                    },
                ))
    }
}

#[derive(Default, Clone)]
pub struct PetInput(Arc<Mutex<Option<Target>>>);

#[tauri::command]
pub fn pet_target(
    state: tauri::State<'_, PetInput>,
    rects: [[f64; 4]; 2],
    buttons: Option<[[f64; 4]; 3]>,
    dragging: bool,
    carry: i8,
) {
    *state.0.lock().unwrap() = Some(Target {
        rects,
        buttons,
        dragging,
        updated: Instant::now(),
        carry,
    });
}

// A click-through window receives no pointerenter events. Test the cursor
// locally and only switch the OS input mode when crossing the pet's outline.
// A stale webview must never leave a monitor-sized input blocker behind.
pub fn install(window: &WebviewWindow) -> tauri::Result<()> {
    let state = PetInput::default();
    window.manage(state.clone());
    let origin = Arc::new(Mutex::new(window.inner_position()?));
    let moved = origin.clone();
    window.on_window_event(move |event| {
        if let WindowEvent::Moved(position) = event {
            *moved.lock().unwrap() = *position;
        }
    });
    window.manage(CursorPlay::default());
    let window = window.clone();
    std::thread::spawn(move || {
        let mut requested = None;
        let mut active = false;
        let mut previous = None;
        let mut near = false;
        let mut carrying = false;
        let mut stopped = false;
        let mut carry_start = Instant::now();
        let mut catch_offset = 0.;
        let play = window.state::<CursorPlay>();
        loop {
            std::thread::sleep(poll_delay(near, active));
            if play.hidden.load(Ordering::Relaxed) {
                requested = None;
                carrying = false;
                active = false;
                near = false;
                previous = None;
                std::thread::sleep(Duration::from_millis(250));
                continue;
            }
            let target = *state.0.lock().unwrap();
            let Some(target) = target else { continue };
            let Ok(cursor) = window.cursor_position() else {
                let _ = window.set_ignore_cursor_events(true);
                break;
            };
            let pos = *origin.lock().unwrap();
            let mut x = cursor.x - pos.x as f64;
            let mut y = cursor.y - pos.y as f64;
            let [left, top, right, bottom] = target.rects[0];
            let pixel = ((right - left) / 40.7).clamp(1., 4.);
            let cx = (left + right) * 0.5;
            let cy = (top + bottom) * 0.5;
            let close = (x - cx).hypot(y - cy) < pixel * 235.;
            let moved = previous
                .is_some_and(|(px, py): (f64, f64)| (px - x).abs() > 0.51 || (py - y).abs() > 0.51);
            if target.carry == 0 {
                carrying = false;
                stopped = false;
            }
            // The menu grants one attempt only. Give the user time to move
            // away from the menu, then sample the pointer for this approach.
            let mut request = play.request.lock().unwrap();
            if let Some(at) = *request {
                if at.elapsed() >= Duration::from_millis(1250) {
                    *request = None;
                    if !stop_requested() && !target.dragging {
                        requested = Some(Instant::now());
                        let _ = window.emit("pet-catch", [x, y]);
                    }
                }
            }
            drop(request);
            if let Some(at) = requested {
                if at.elapsed() > Duration::from_secs(5) || stop_requested() || target.dragging {
                    requested = None;
                    let _ = window.emit("pet-release", ());
                }
            }
            let single = target.carry.unsigned_abs() == 2;
            let enabled = if single {
                requested.is_some() || carrying
            } else {
                play.automatic.load(Ordering::Relaxed)
            };
            if single {
                requested = None;
            }

            if target.carry != 0 && enabled && !stopped {
                if !carrying {
                    carry_start = Instant::now();
                    catch_offset = x - cx;
                }
                // Never constrain or restore the pointer. Bail out on the first
                // external movement or input, stale geometry or a missed catch.
                if !target.can_nudge(
                    carry_start.elapsed(),
                    moved,
                    (x - cx) / pixel,
                    (y - cy) / pixel,
                ) || stop_requested()
                {
                    stopped = true;
                    let _ = window.emit("pet-release", ());
                } else if !carrying
                    || (cx + catch_offset - x) * f64::from(target.carry.signum()) >= pixel * 0.5
                {
                    // Follow the rendered gait. Never move ahead on repeated
                    // samples of the same frame, or jump after a slow frame.
                    match nudge(&window, x, y, target.carry, pixel) {
                        Ok(next) => {
                            carrying = true;
                            (x, y) = next;
                        }
                        Err(message) => {
                            let _ = window.emit("cursor-status", message);
                            stopped = true;
                            let _ = window.emit("pet-release", ());
                        }
                    }
                }
            }
            if (close || near || requested.is_some())
                && (moved || near != close)
                && !target.dragging
                && (!carrying || stopped)
            {
                let _ = window.emit("pet-pointer", [x, y]);
            }
            previous = Some((x, y));
            near = close;
            let hit = target.accepts(x, y);
            if active != hit && window.set_ignore_cursor_events(!hit).is_ok() {
                active = hit;
            }
        }
    });
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn background_polling_and_carry_limits() {
        assert!(poll_delay(false, false) >= Duration::from_millis(80));
        assert!(poll_delay(true, false) <= Duration::from_millis(25));
        let mut pet = Target {
            rects: [[0.; 4]; 2],
            buttons: None,
            dragging: false,
            updated: Instant::now(),
            carry: 1,
        };
        let zero = Duration::ZERO;
        assert!(pet.can_nudge(zero, false, 30., 0.));
        assert!(!pet.can_nudge(zero, true, 30., 0.));
        assert!(!pet.can_nudge(zero, false, 100., 0.));
        assert!(pet.can_nudge(Duration::from_millis(2496), false, 30., 0.));
        assert!(!pet.can_nudge(Duration::from_millis(2701), false, 30., 0.));
        pet.updated -= Duration::from_millis(200);
        assert!(!pet.can_nudge(zero, false, 30., 0.));
    }
    #[test]
    fn only_the_pet_or_a_live_drag_accepts_clicks() {
        let mut pet = Target {
            rects: [[100., 100., 135., 145.], [80., 145., 160., 180.]],
            buttons: None,
            dragging: false,
            updated: Instant::now(),
            carry: 0,
        };
        assert!(pet.accepts(110., 115.));
        assert!(pet.accepts(82., 159.));
        assert!(!pet.accepts(82., 115.));
        pet.buttons = Some([
            [25., 50., 70., 80.],
            [75., 50., 160., 80.],
            [165., 50., 220., 80.],
        ]);
        for x in [35., 90., 185.] {
            assert!(pet.accepts(x, 65.));
        }
        assert!(!pet.accepts(72., 65.));
        assert!(!pet.accepts(90., 40.));
        pet.buttons = None;
        assert!(!pet.accepts(90., 65.));
        pet.dragging = true;
        assert!(pet.accepts(400., 100.));
        pet.updated -= Duration::from_secs(2);
        assert!(!pet.accepts(110., 115.));
    }
}
