use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{Manager, WebviewWindow, WindowEvent};

#[derive(Clone, Copy)]
struct Target {
    rects: [[f64; 4]; 2],
    dragging: bool,
    updated: Instant,
}

impl Target {
    fn accepts(&self, x: f64, y: f64) -> bool {
        self.updated.elapsed() < Duration::from_secs(1)
            && (self.dragging
                || self.rects.iter().any(|[left, top, right, bottom]| {
                    x >= *left && x < *right && y >= *top && y < *bottom
                }))
    }
}

#[derive(Default, Clone)]
pub struct PetInput(Arc<Mutex<Option<Target>>>);

#[tauri::command]
pub fn pet_target(state: tauri::State<'_, PetInput>, rects: [[f64; 4]; 2], dragging: bool) {
    *state.0.lock().unwrap() = Some(Target {
        rects,
        dragging,
        updated: Instant::now(),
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
    let window = window.clone();
    std::thread::spawn(move || {
        let mut active = false;
        loop {
            std::thread::sleep(Duration::from_millis(20));
            let target = *state.0.lock().unwrap();
            let Some(target) = target else { continue };
            let Ok(cursor) = window.cursor_position() else {
                let _ = window.set_ignore_cursor_events(true);
                break;
            };
            let pos = *origin.lock().unwrap();
            let hit = target.accepts(cursor.x - pos.x as f64, cursor.y - pos.y as f64);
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
    fn only_the_pet_or_a_live_drag_accepts_clicks() {
        let mut pet = Target {
            rects: [[100., 100., 135., 145.], [80., 145., 160., 180.]],
            dragging: false,
            updated: Instant::now(),
        };
        assert!(pet.accepts(110., 115.));
        assert!(pet.accepts(82., 159.));
        assert!(!pet.accepts(82., 115.));
        pet.dragging = true;
        assert!(pet.accepts(400., 100.));
        pet.updated -= Duration::from_secs(2);
        assert!(!pet.accepts(110., 115.));
    }
}
