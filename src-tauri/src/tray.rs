use tauri::{menu::MenuBuilder, tray::TrayIconBuilder, Emitter, Manager};

pub fn install(app: &tauri::App) -> tauri::Result<()> {
    let play = tauri::menu::CheckMenuItem::with_id(
        app,
        "play",
        "Allow brief cursor nudges (Esc releases)",
        cfg!(any(target_os = "windows", target_os = "macos")),
        false,
        None::<&str>,
    )?;
    let menu = MenuBuilder::new(app)
        .text("done", "Done")
        .text("snooze", "Snooze 5 minutes")
        .text("dismiss", "Dismiss")
        .separator()
        .text("water", "Water break now")
        .text("posture", "Posture break now")
        .separator()
        .text("call", "Honk now")
        .text("mute", "Mute / unmute calls")
        .item(&play)
        .text("pause", "Pause / resume reminders")
        .text("quiet", "Toggle quiet hours (22:00–08:00)")
        .separator()
        .text("quit", "Quit Goose")
        .build()?;
    let mut tray = TrayIconBuilder::new().menu(&menu).tooltip("Goose Overlay");
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.on_menu_event(move |app, event| match event.id.as_ref() {
        "play" => app.state::<crate::pet_input::CursorPlay>().0.store(
            play.is_checked().unwrap_or(false),
            std::sync::atomic::Ordering::Relaxed,
        ),
        "quit" => app.exit(0),
        action => {
            let _ = app.emit_to("overlay", "goose-action", action);
        }
    })
    .build(app)?;
    Ok(())
}
