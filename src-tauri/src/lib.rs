mod bootstrap;
mod overlay;
#[cfg(desktop)]
mod pet_input;
#[cfg(desktop)]
mod tray;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            overlay::configure_overlay_window(app)?;
            #[cfg(desktop)]
            tray::install(app)?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            bootstrap::get_bootstrap_state,
            #[cfg(desktop)]
            tray::tray_state,
            #[cfg(desktop)]
            pet_input::pet_target
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
