//! Static obstacle clearance shared by the days floor walk. The legacy
//! goal-directed campaign pathing (directed/step_toward/walk_tracks) was retired.
use crate::world::Point;
type Rect = [i32; 4];
fn point_segment(p: Point, a: Point, b: Point) -> f64 {
    let dx = (b[0] - a[0]) as f64;
    let dy = (b[1] - a[1]) as f64;
    let x = (p[0] - a[0]) as f64;
    let y = (p[1] - a[1]) as f64;
    let dd = dx * dx + dy * dy;
    let t = if dd == 0. {
        0.
    } else {
        ((x * dx + y * dy) / dd).clamp(0., 1.)
    };
    (x - t * dx).powi(2) + (y - t * dy).powi(2)
}
pub(crate) fn rect_clear(a: Point, b: Point, r: Rect, rad: i32) -> bool {
    if (0..2).any(|i| a[i].min(b[i]) - rad > r[i + 2] || a[i].max(b[i]) + rad < r[i]) {
        return true;
    }
    let (mut lo, mut hi) = (0.0_f64, 1.0_f64);
    for i in 0..2 {
        let d = b[i] - a[i];
        if d == 0 {
            if a[i] < r[i] || a[i] > r[i + 2] {
                lo = 2.;
                break;
            }
        } else {
            let u = (r[i] - a[i]) as f64 / d as f64;
            let v = (r[i + 2] - a[i]) as f64 / d as f64;
            lo = lo.max(u.min(v));
            hi = hi.min(u.max(v));
        }
    }
    if lo <= hi {
        return false;
    }
    let d = (rad as f64).powi(2);
    for p in [a, b] {
        let x = (r[0] - p[0]).max(0).max(p[0] - r[2]) as f64;
        let y = (r[1] - p[1]).max(0).max(p[1] - r[3]) as f64;
        if x * x + y * y < d {
            return false;
        }
    }
    [[r[0], r[1]], [r[0], r[3]], [r[2], r[1]], [r[2], r[3]]]
        .into_iter()
        .all(|p| point_segment(p, a, b) >= d)
}
