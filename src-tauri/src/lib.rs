mod overlay;
#[cfg(desktop)]
mod pet_input;
mod settings;
#[cfg(desktop)]
mod tray;
#[cfg(any(target_os = "macos", target_os = "windows"))]
mod updates;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_autostart::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            #[cfg(any(target_os = "macos", target_os = "windows"))]
            {
                app.handle().plugin(tauri_plugin_dialog::init())?;
                app.handle()
                    .plugin(tauri_plugin_updater::Builder::new().build())?;
            }
            overlay::configure_overlay_window(app)?;
            #[cfg(desktop)]
            tray::install(app)?;
            if std::env::args_os().skip(1).any(|arg| arg == "--settings") {
                settings::open(app.handle())?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            #[cfg(desktop)]
            tray::tray_state,
            settings::try_reminder,
            settings::presenting,
            tray::cursor_mode,
            #[cfg(any(target_os = "macos", target_os = "windows"))]
            tray::auto_check,
            #[cfg(desktop)]
            pet_input::pet_target
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
