use std::time::Duration;
use tauri::{menu::MenuItem, AppHandle, Wry};
use tauri_plugin_dialog::{DialogExt, MessageDialogButtons};
use tauri_plugin_updater::UpdaterExt;

pub fn check(app: AppHandle, item: MenuItem<Wry>, silent: bool) {
    if !item.is_enabled().unwrap_or(false) || item.set_enabled(false).is_err() {
        return;
    }
    let _ = item.set_text("Checking for Updates…");
    tauri::async_runtime::spawn(async move {
        let mut installing = false;
        if let Err(err) = run(&app, &item, silent, &mut installing).await {
            eprintln!("Goose updater: {err}");
            if !silent || installing {
                let message = match err {
                    tauri_plugin_updater::Error::ReleaseNotFound => {
                        "No update feed is available yet. Try again after the next release."
                    }
                    _ => "Goose couldn’t complete the update. Check your connection and try again.",
                };
                app.dialog()
                    .message(message)
                    .title("Goose Updates")
                    .show(|_| {});
            }
        }
        let _ = item.set_text("Check for Updates…");
        let _ = item.set_enabled(true);
    });
}

async fn run(
    app: &AppHandle,
    item: &MenuItem<Wry>,
    silent: bool,
    installing: &mut bool,
) -> tauri_plugin_updater::Result<()> {
    let updater = app
        .updater_builder()
        .timeout(Duration::from_secs(90))
        .build()?;
    let Some(update) = updater.check().await? else {
        if silent {
            return Ok(());
        }
        app.dialog()
            .message(format!(
                "Goose {} is up to date.",
                app.package_info().version
            ))
            .title("Goose Updates")
            .show(|_| {});
        return Ok(());
    };
    let prompt = app
        .dialog()
        .message(format!(
            "Goose {} is available. Install it and restart Goose?",
            update.version
        ))
        .title("Goose Updates")
        .buttons(MessageDialogButtons::OkCancelCustom(
            "Install and Restart".into(),
            "Later".into(),
        ));
    if tauri::async_runtime::spawn_blocking(move || prompt.blocking_show())
        .await
        .unwrap_or(false)
    {
        *installing = true;
        let _ = item.set_text("Installing Update…");
        update.download_and_install(|_, _| {}, || {}).await?;
        app.restart();
    }
    Ok(())
}
