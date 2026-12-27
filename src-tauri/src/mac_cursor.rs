// Keep movement in Quartz global points. The transparent overlay never needs
// to take focus, disconnect the mouse, or post synthetic input events.
use core_graphics::{
    display::CGDisplay,
    event::CGEvent,
    event_source::{CGEventSource, CGEventSourceStateID},
    geometry::CGPoint,
};

fn position() -> Result<CGPoint, &'static str> {
    let source = CGEventSource::new(CGEventSourceStateID::CombinedSessionState)
        .map_err(|_| "Cursor source unavailable")?;
    Ok(CGEvent::new(source)
        .map_err(|_| "Cursor position unavailable")?
        .location())
}

fn warp(target: CGPoint) -> Result<(), &'static str> {
    CGDisplay::warp_mouse_cursor_position(target).map_err(|code| {
        eprintln!("CGWarpMouseCursorPosition failed ({code})");
        "macOS rejected cursor movement"
    })
}

fn matches(a: CGPoint, b: CGPoint) -> bool {
    (a.x - b.x).abs() < 0.51 && (a.y - b.y).abs() < 0.51
}

pub(super) fn nudge(direction: i8) -> Result<(), &'static str> {
    let start = position()?;
    let target = CGPoint::new(start.x + direction.signum() as f64, start.y);
    warp(target)?;
    let actual = position()?;
    if matches(actual, target) {
        Ok(())
    } else if matches(actual, start) {
        Err("Cursor stayed in place")
    } else {
        Err("Cursor moved during catch")
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn movement_tolerance_is_less_than_one_point() {
        let origin = CGPoint::new(-175.25, 32.5);
        assert!(matches(origin, CGPoint::new(-175., 32.)));
        assert!(!matches(origin, CGPoint::new(-174.25, 32.5)));
    }

    #[test]
    #[ignore = "moves the macOS pointer by one point, requires explicit consent"]
    fn live_cursor_round_trip() {
        use std::{thread::sleep, time::Duration};
        let start = position().unwrap();
        sleep(Duration::from_millis(120));
        assert!(matches(position().unwrap(), start) && !super::super::stop_requested());
        let dir = if start.x > CGDisplay::main().bounds().size.width / 2. {
            -1
        } else {
            1
        };
        let result = nudge(dir);
        sleep(Duration::from_millis(50));
        let actual = position().unwrap();
        let reached = matches(actual, CGPoint::new(start.x + dir as f64, start.y));
        if reached && !super::super::stop_requested() {
            warp(start).unwrap();
        }
        assert!(reached, "cursor did not reach requested position");
        assert!(matches(position().unwrap(), start));
        result.unwrap();
    }
}
