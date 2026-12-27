use tauri::{menu::MenuBuilder, tray::TrayIconBuilder, Emitter};

pub fn install(app: &tauri::App) -> tauri::Result<()> {
    let menu = MenuBuilder::new(app)
        .text("done", "Done")
        .text("snooze", "Snooze 5 minutes")
        .text("dismiss", "Dismiss")
        .separator()
        .text("water", "Water break now")
        .text("posture", "Posture break now")
        .separator()
        .text("classic", "Use Classic goose")
        .text("sculpt", "Use Pixel 3D goose")
        .separator()
        .text("pause", "Pause / resume reminders")
        .text("quiet", "Toggle quiet hours (22:00–08:00)")
        .separator()
        .text("quit", "Quit Goose")
        .build()?;
    let mut tray = TrayIconBuilder::new().menu(&menu).tooltip("Goose Overlay");
    if let Some(icon) = app.default_window_icon() {
        tray = tray.icon(icon.clone());
    }
    tray.on_menu_event(|app, event| match event.id.as_ref() {
        "quit" => app.exit(0),
        action => {
            let _ = app.emit_to("overlay", "goose-action", action);
        }
    })
    .build(app)?;
    Ok(())
}
