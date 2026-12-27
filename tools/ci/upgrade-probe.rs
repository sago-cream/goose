// Only compiled as the old application in a disposable Actions checkout.
// Use the real Tauri updater with a temporary key and loopback feed.
use tauri_plugin_updater::UpdaterExt;

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            let handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                let result = async {
                    let update = handle.updater()?.check().await?.expect("new version");
                    println!("Upgrading to {}", update.version);
                    update.download_and_install(|_, _| {}, || {}).await
                }
                .await;
                match result {
                    Ok(()) => handle.restart(),
                    Err(error) => {
                        eprintln!("Upgrade failed: {error}");
                        handle.exit(1);
                    }
                }
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("start upgrade probe");
}
