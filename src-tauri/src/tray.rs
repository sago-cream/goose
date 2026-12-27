use tauri::{
    menu::{CheckMenuItem, Menu, MenuBuilder, MenuItem, PredefinedMenuItem},
    tray::TrayIconBuilder,
    Emitter, Manager, Wry,
};

struct Controls {
    menu: Menu<Wry>,
    replies: [MenuItem<Wry>; 3],
    separator: PredefinedMenuItem<Wry>,
    mute: CheckMenuItem<Wry>,
    pause: CheckMenuItem<Wry>,
    quiet: CheckMenuItem<Wry>,
}

// Keep one native menu. Only expose responses while a break is active.
#[tauri::command]
pub fn tray_state(
    app: tauri::AppHandle,
    pending: bool,
    muted: bool,
    paused: bool,
    quiet: bool,
) -> tauri::Result<()> {
    let c = app.state::<Controls>();
    c.mute.set_checked(muted)?;
    c.pause.set_checked(paused)?;
    c.quiet.set_checked(quiet)?;
    if pending != c.menu.get("done").is_some() {
        if pending {
            c.menu.insert_items(
                &[&c.replies[0], &c.replies[1], &c.replies[2], &c.separator],
                0,
            )?;
        } else {
            for reply in &c.replies {
                c.menu.remove(reply)?;
            }
            c.menu.remove(&c.separator)?;
        }
    }
    Ok(())
}

pub fn install(app: &tauri::App) -> tauri::Result<()> {
    let check = |id, label| CheckMenuItem::with_id(app, id, label, true, false, None::<&str>);
    let mute = check("mute", "Mute Goose")?;
    let pause = check("pause", "Pause reminders")?;
    let quiet = check("quiet", "Quiet hours (22:00–08:00)")?;
    let play = CheckMenuItem::with_id(
        app,
        "play",
        "Cursor nudges (Esc to release)",
        cfg!(any(target_os = "windows", target_os = "macos")),
        false,
        None::<&str>,
    )?;
    let menu = MenuBuilder::new(app)
        .text("catch", "Catch my cursor once")
        .items(&[&mute, &pause, &quiet, &play])
        .separator();
    #[cfg(any(target_os = "macos", target_os = "windows"))]
    let update = MenuItem::with_id(app, "update", "Check for Updates…", true, None::<&str>)?;
    #[cfg(any(target_os = "macos", target_os = "windows"))]
    let menu = menu.item(&update);
    let menu = menu.text("quit", "Quit Goose").build()?;
    let item = |id, label| MenuItem::with_id(app, id, label, true, None::<&str>);
    app.manage(Controls {
        menu: menu.clone(),
        mute,
        pause,
        quiet,
        replies: [
            item("done", "Done")?,
            item("snooze", "Snooze 5 minutes")?,
            item("dismiss", "Dismiss")?,
        ],
        separator: PredefinedMenuItem::separator(app)?,
    });
    #[cfg(target_os = "macos")]
    let icon = tauri::include_image!("./icons/tray-template.png");
    #[cfg(not(target_os = "macos"))]
    let icon = tauri::include_image!("./icons/tray-windows.png");
    TrayIconBuilder::new()
        .menu(&menu)
        .tooltip("Goose")
        .icon(icon)
        .icon_as_template(cfg!(target_os = "macos"))
        .on_menu_event(move |app, event| match event.id.as_ref() {
            "play" => app.state::<crate::pet_input::CursorPlay>().0.store(
                play.is_checked().unwrap_or(false),
                std::sync::atomic::Ordering::Relaxed,
            ),
            "catch" => {
                *app.state::<crate::pet_input::CursorPlay>()
                    .1
                    .lock()
                    .unwrap() = Some(std::time::Instant::now());
                let _ = app.emit_to(
                    "overlay",
                    "cursor-status",
                    "Move your cursor, then hold still",
                );
            }
            #[cfg(any(target_os = "macos", target_os = "windows"))]
            "update" => crate::updates::check(app.clone(), update.clone()),
            "quit" => app.exit(0),
            action => {
                let _ = app.emit_to("overlay", "goose-action", action);
            }
        })
        .build(app)?;
    Ok(())
}
