use crate::pet_input::CursorPlay;
use std::sync::atomic::Ordering;
use tauri::{
    menu::{
        CheckMenuItem, Menu, MenuBuilder, MenuItem, PredefinedMenuItem, Submenu, SubmenuBuilder,
    },
    tray::TrayIconBuilder,
    Emitter, Manager, Wry,
};

struct Controls {
    menu: Menu<Wry>,
    heading: MenuItem<Wry>,
    replies: [MenuItem<Wry>; 3],
    separator: PredefinedMenuItem<Wry>,
    visibility: MenuItem<Wry>,
    mute: CheckMenuItem<Wry>,
    play: CheckMenuItem<Wry>,
    frequent: std::sync::atomic::AtomicBool,
    #[cfg(any(target_os = "macos", target_os = "windows"))]
    update: MenuItem<Wry>,
    pause: MenuItem<Wry>,
    status: MenuItem<Wry>,

    cursor: Submenu<Wry>,
}

#[derive(serde::Deserialize)]
pub struct TrayState {
    pending: Option<String>,
    busy: bool,
    muted: bool,
    paused: bool,
    snooze: u16,
    water: bool,
    posture: bool,
    status: String,
}

#[tauri::command]
pub fn tray_state(app: tauri::AppHandle, state: TrayState) -> tauri::Result<()> {
    let c = app.state::<Controls>();
    let play = app.state::<CursorPlay>();
    let hidden = play.hidden.load(Ordering::Relaxed);
    c.mute.set_checked(state.muted)?;
    c.replies[1].set_text(format!("Snooze {} min", state.snooze))?;
    c.status.set_text(if hidden {
        "Goose is hidden"
    } else {
        &state.status
    })?;
    c.pause.set_text(if state.paused {
        "Resume Reminders"
    } else {
        "Pause for 1 Hour"
    })?;
    c.pause
        .set_enabled(state.paused || state.water || state.posture)?;
    c.cursor.set_enabled(!hidden && !state.busy)?;
    if hidden || state.busy {
        *play.request.lock().unwrap() = None;
    }
    let showing = c.menu.get("done").is_some();
    if let Some(kind) = state.pending.filter(|_| !hidden) {
        c.heading.set_text(if kind == "water" {
            "Water Break"
        } else {
            "Posture Break"
        })?;
        if !showing {
            c.menu.insert_items(
                &[
                    &c.heading,
                    &c.replies[0],
                    &c.replies[1],
                    &c.replies[2],
                    &c.separator,
                ],
                0,
            )?;
        }
    } else if showing {
        c.menu.remove(&c.heading)?;
        for reply in &c.replies {
            c.menu.remove(reply)?;
        }
        c.menu.remove(&c.separator)?;
    }
    Ok(())
}

pub fn toggle_visibility(app: &tauri::AppHandle) -> tauri::Result<()> {
    let Some(window) = app.get_webview_window("overlay") else {
        return Ok(());
    };
    let controls = app.state::<Controls>();
    let play = app.state::<CursorPlay>();
    if play.hidden.load(Ordering::Relaxed) {
        window.show()?;
        play.hidden.store(false, Ordering::Relaxed);
        controls.visibility.set_text("Hide Goose")?;
        window.emit("goose-action", "show")?;
    } else {
        window.hide()?;
        play.hidden.store(true, Ordering::Relaxed);
        *play.request.lock().unwrap() = None;
        window.set_ignore_cursor_events(true)?;
        controls.visibility.set_text("Show Goose")?;
        controls.cursor.set_enabled(false)?;
        window.emit("goose-action", "hide")?;
    }
    Ok(())
}

pub fn install(app: &tauri::App) -> tauri::Result<()> {
    let check = |id, label| CheckMenuItem::with_id(app, id, label, true, false, None::<&str>);
    let item = |id, label| MenuItem::with_id(app, id, label, true, None::<&str>);
    let label = |id, text| MenuItem::with_id(app, id, text, false, None::<&str>);
    let visibility = item("visibility", "Hide Goose")?;
    let mute = check("mute", "Mute Sounds")?;
    let pause = item("pause", "Pause for 1 Hour")?;
    let status = label("status", "Next break")?;
    let reminders = SubmenuBuilder::new(app, "Reminders")
        .item(&status)
        .separator()
        .item(&pause)
        .build()?;
    let play = CheckMenuItem::with_id(
        app,
        "play",
        "Allow Automatic Catches",
        cfg!(any(target_os = "windows", target_os = "macos")),
        false,
        None::<&str>,
    )?;
    let cursor = SubmenuBuilder::new(app, "Cursor Play")
        .text("catch", "Catch My Cursor Once")
        .item(&play)
        .separator()
        .item(&label("escape", "Move, click or hold Esc to release")?)
        .build()?;
    let menu = MenuBuilder::new(app)
        .items(&[&visibility, &mute, &reminders, &cursor])
        .separator()
        .item(&MenuItem::with_id(
            app,
            "settings",
            "Settings…",
            true,
            Some("CmdOrCtrl+,"),
        )?);
    #[cfg(any(target_os = "macos", target_os = "windows"))]
    let update = item("update", "Check for Updates…")?;
    #[cfg(any(target_os = "macos", target_os = "windows"))]
    let menu = menu.item(&update);
    let menu = menu.text("quit", "Quit Goose").build()?;
    app.manage(Controls {
        menu: menu.clone(),
        visibility,
        mute,
        play: play.clone(),
        frequent: false.into(),
        #[cfg(any(target_os = "macos", target_os = "windows"))]
        update: update.clone(),
        pause,

        status,
        cursor,
        heading: label("break", "Break")?,
        replies: [
            item("done", "Done")?,
            item("snooze", "Snooze 5 Minutes")?,
            item("dismiss", "Skip This Break")?,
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
            "visibility" => {
                if let Err(error) = toggle_visibility(app) {
                    eprintln!("Could not change Goose visibility: {error}");
                }
            }
            "settings" => {
                if let Err(e) = crate::settings::open(app) {
                    eprintln!("Settings: {e}");
                }
            }
            "play" => {
                let _ = set_cursor(
                    app,
                    if play.is_checked().unwrap_or(false) {
                        1
                    } else {
                        0
                    },
                );
            }
            "catch" => {
                *app.state::<CursorPlay>().request.lock().unwrap() =
                    Some(std::time::Instant::now());
                let _ = app.emit_to(
                    "overlay",
                    "cursor-status",
                    "Move your cursor, then hold still",
                );
            }
            #[cfg(any(target_os = "macos", target_os = "windows"))]
            "update" => crate::updates::check(app.clone(), update.clone(), false),
            "quit" => app.exit(0),
            action => {
                let _ = app.emit_to("overlay", "goose-action", action);
            }
        })
        .build(app)?;
    Ok(())
}

fn set_cursor(app: &tauri::AppHandle, mode: u8) -> tauri::Result<()> {
    let c = app.state::<Controls>();
    c.play.set_checked(mode != 0)?;
    c.frequent.store(mode == 2, Ordering::Relaxed);
    app.state::<CursorPlay>()
        .automatic
        .store(mode != 0, Ordering::Relaxed);
    app.emit("cursor-mode", mode)
}

#[tauri::command]
pub fn cursor_mode(window: tauri::WebviewWindow, mode: Option<u8>) -> tauri::Result<u8> {
    let app = window.app_handle();
    if let Some(value) = mode.filter(|m| *m <= 2 && window.label() == "settings") {
        set_cursor(app, value)?;
    }
    let c = app.state::<Controls>();
    Ok(if !c.play.is_checked()? {
        0
    } else if c.frequent.load(Ordering::Relaxed) {
        2
    } else {
        1
    })
}

#[cfg(any(target_os = "macos", target_os = "windows"))]
#[tauri::command]
pub fn auto_check(app: tauri::AppHandle) {
    let item = app.state::<Controls>().update.clone();
    crate::updates::check(app, item, true);
}
