use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder};

pub fn open(app: &AppHandle) -> tauri::Result<()> {
    let window = if let Some(window) = app.get_webview_window("settings") {
        window
    } else {
        WebviewWindowBuilder::new(app, "settings", WebviewUrl::App("/?settings".into()))
            .title("Goose Settings")
            .inner_size(466., 436.)
            .resizable(false)
            .minimizable(false)
            .maximizable(false)
            .center()
            .build()?
    };
    window.unminimize()?;
    window.show()?;
    window.set_focus()
}

#[tauri::command]
pub fn try_reminder(window: tauri::WebviewWindow, kind: String) -> tauri::Result<()> {
    if window.label() != "settings" || !matches!(kind.as_str(), "water" | "posture") {
        return Ok(());
    }
    let app = window.app_handle();
    if app
        .state::<crate::pet_input::CursorPlay>()
        .hidden
        .load(std::sync::atomic::Ordering::Relaxed)
    {
        crate::tray::toggle_visibility(app)?;
    }
    app.emit_to("overlay", "goose-action", kind)
}

// Query only when a reminder is due, never on an animation tick.
#[tauri::command]
pub fn presenting() -> bool {
    #[cfg(target_os = "macos")]
    {
        use objc2_app_kit::{NSApplication, NSApplicationPresentationOptions as Mode};
        let Some(main) = objc2::MainThreadMarker::new() else {
            return false;
        };
        NSApplication::sharedApplication(main)
            .currentSystemPresentationOptions()
            .intersects(Mode::FullScreen | Mode::HideDock | Mode::HideMenuBar)
    }
    #[cfg(target_os = "windows")]
    {
        #[link(name = "shell32")]
        extern "system" {
            fn SHQueryUserNotificationState(state: *mut i32) -> i32;
        }
        let mut state = 0;
        unsafe { SHQueryUserNotificationState(&mut state) == 0 && matches!(state, 2..=4) }
    }
    #[cfg(not(any(target_os = "macos", target_os = "windows")))]
    false
}
