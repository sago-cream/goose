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

fn same(a: CGPoint, b: CGPoint) -> bool {
    a.x == b.x && a.y == b.y
}

fn matches(a: CGPoint, b: CGPoint) -> bool {
    (a.x - b.x).abs() < 0.51 && (a.y - b.y).abs() < 0.51
}

// Trackpads supply fractional points. Quartz can truncate both axes on warp,
// including the axis we didn't intend to change. Choose the nearest point
// explicitly and report both measured deltas to the physical-pixel hit test.
fn destination(start: CGPoint, direction: i8) -> CGPoint {
    CGPoint::new(
        start.x.round() + f64::from(direction.signum()),
        start.y.round(),
    )
}

pub(super) fn nudge(direction: i8) -> Result<(f64, f64), &'static str> {
    let start = position()?;
    let target = destination(start, direction);
    warp(target)?;
    let actual = position()?;
    if same(actual, start) {
        Err("Cursor stayed in place")
    } else if matches(actual, target) {
        Ok((actual.x - start.x, actual.y - start.y))
    } else {
        Err("Cursor moved during catch")
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    macro_rules! assert_point {
        ($a:expr,$b:expr) => {
            assert!(same($a, $b), "{:?} != {:?}", $a, $b)
        };
    }
    #[test]
    fn movement_tolerance_is_less_than_one_point() {
        let origin = CGPoint::new(-175.25, 32.5);
        assert!(matches(origin, CGPoint::new(-175., 32.)));
        assert!(!matches(origin, CGPoint::new(-174.25, 32.5)));
    }

    #[test]
    fn fractional_trackpad_coordinates_round_before_moving() {
        let start = CGPoint::new(86.98828125, 17.93359375);
        assert_point!(destination(start, -1), CGPoint::new(86., 18.));
        assert_point!(destination(start, 1), CGPoint::new(88., 18.));
        assert_point!(
            destination(CGPoint::new(-86.9, -17.8), 1),
            CGPoint::new(-86., -18.)
        );
    }

    #[test]
    #[ignore = "moves the macOS pointer briefly, requires explicit consent"]
    fn live_cursor_round_trip() {
        use std::{thread::sleep, time::Duration};
        let start = position().unwrap();
        sleep(Duration::from_millis(120));
        assert!(same(position().unwrap(), start) && !super::super::stop_requested());
        let dir = if start.x > CGDisplay::main().bounds().size.width / 2. {
            -1
        } else {
            1
        };
        let mut previous = start;
        for step in 1..=5 {
            assert!(same(position().unwrap(), previous) && !super::super::stop_requested());
            let (dx, dy) = nudge(dir).unwrap();
            sleep(Duration::from_millis(24));
            let actual = position().unwrap();
            eprintln!("step {step}: measured delta ({dx}, {dy})");
            assert_point!(actual, destination(previous, dir));
            assert_point!(actual, CGPoint::new(previous.x + dx, previous.y + dy));
            previous = actual;
        }
        assert!(same(position().unwrap(), previous) && !super::super::stop_requested());
        warp(destination(start, 0)).unwrap();
        sleep(Duration::from_millis(25));
        assert!(matches(position().unwrap(), start));
    }
}
