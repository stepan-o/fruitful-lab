use crate::{
    navigation::rect_clear,
    world::{distance, point, rows, Point},
};
use serde_json::Value;
use std::sync::LazyLock;

pub(super) static RENDER: LazyLock<Value> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../../content/days-compact-render.json")).unwrap()
});
pub(super) static OPENING: LazyLock<Value> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../../content/days-one-score.json")).unwrap()
});

fn geom() -> &'static Value {
    &RENDER["geometry"]
}
pub(super) fn mark(key: &str) -> Point {
    point(&geom()[key])
}
pub(super) fn belt_mark(key: &str) -> i32 {
    geom()["belt_marks"][key].as_i64().unwrap() as i32
}
pub(super) fn belt_position(mm: i32) -> Point {
    let stride = belt_mark("step");
    let index = (mm / stride) as usize;
    let track = rows(&geom()["belt"]);
    let Some(end) = track.get(index + 1) else {
        return point(track.last().unwrap());
    };
    let start = point(&track[index]);
    let end = point(end);
    let step = mm % stride;
    [
        start[0] + (end[0] - start[0]) * step / stride,
        start[1] + (end[1] - start[1]) * step / stride,
    ]
}
pub(super) fn fixture(key: &str) -> Point {
    let obj = &geom()["fixtures"][key];
    [
        obj["x"].as_i64().unwrap() as i32,
        obj["y"].as_i64().unwrap() as i32,
    ]
}
pub(super) fn seat(key: &str, index: usize) -> Point {
    point(&geom()[key][index])
}
pub(super) fn contact(key: &str, index: usize) -> Point {
    let v = &geom()["contacts"][key];
    point(if v[0].is_array() { &v[index] } else { v })
}
pub(super) fn door(key: &str) -> Point {
    point(&geom()["doors"][key]["p"])
}
pub(super) fn route(key: &str) -> Vec<Point> {
    rows(&geom()["routes"][key]).iter().map(point).collect()
}
pub(super) fn desk(key: &str) -> Point {
    point(&geom()["desk"][key])
}
pub(super) fn panel() -> Point {
    point(&geom()["intercoms"]["intercom.conveyor"]["stand"])
}
pub(super) fn panel_approach() -> Point {
    let r = rows(&geom()["intercoms"]["intercom.conveyor"]["path"]);
    point(&r[r.len() - 2])
}
pub(super) fn room(p: Point) -> &'static str {
    for (id, label) in [
        ("security", "security"),
        ("forge", "conveyor"),
        ("logistics", "logistics"),
        ("dispatch", "dispatch"),
        ("lobby", "lobby"),
        ("theatre", "theatre"),
    ] {
        let bounds = &geom()["rooms"][id];
        if p[0] >= bounds["west"].as_i64().unwrap() as i32
            && p[0] <= bounds["east"].as_i64().unwrap() as i32
            && p[1] >= bounds["north"].as_i64().unwrap() as i32
            && p[1] < bounds["south"].as_i64().unwrap() as i32
        {
            return label;
        }
    }
    "yard"
}
type Rect = [i32; 4];
static WALLS: LazyLock<Vec<Rect>> = LazyLock::new(|| {
    rows(&geom()["walls"])
        .iter()
        .map(|v| {
            let [x, y] = point(&v["a"]);
            let [b, e] = point(&v["b"]);
            [
                x.min(b) - 100,
                y.min(e) - 100,
                x.max(b) + 100,
                y.max(e) + 100,
            ]
        })
        .collect()
});
static FIXTURES: LazyLock<Vec<Rect>> = LazyLock::new(|| {
    geom()["fixtures"]
        .as_object()
        .unwrap()
        .iter()
        .filter(|(k, _)| {
            !matches!(
                k.as_str(),
                "truck" | "bridge" | "muster" | "waiting" | "discard"
            )
        })
        .map(|(_, r)| {
            let n = |k| r[k].as_i64().unwrap() as i32;
            let (x, y, w, h) = (n("x"), n("y"), n("w"), n("h"));
            [x - w / 2, y - h / 2, x + w / 2, y + h / 2]
        })
        .collect()
});
fn clear(a: Point, b: Point, radius: i32) -> bool {
    WALLS
        .iter()
        .chain(FIXTURES.iter())
        .all(|&r| rect_clear(a, b, r, radius))
}
pub(super) fn visible(a: Point, b: Point) -> bool {
    clear(a, b, 0)
}
pub(super) fn hearing(a: Point, b: Point, running: bool) -> bool {
    distance(a, b) <= if running { 4800 } else { 6500 } && visible(a, b)
}
pub(super) fn walk(from: Point, to: Point, loaded: bool) -> Option<Vec<Point>> {
    let radius = if loaded { 510 } else { 380 };
    if clear(from, to, radius) {
        return Some(vec![to]);
    }
    let mut nodes = vec![from, to];
    for r in FIXTURES.iter().chain(WALLS.iter()) {
        let margin = radius + 110;
        for p in [
            [r[0] - margin, r[1] - margin],
            [r[0] - margin, r[3] + margin],
            [r[2] + margin, r[1] - margin],
            [r[2] + margin, r[3] + margin],
        ] {
            if clear(p, p, radius) {
                nodes.push(p);
            }
        }
    }
    let mut total = vec![i32::MAX; nodes.len()];
    let mut previous = vec![0; nodes.len()];
    let mut closed = vec![false; nodes.len()];
    total[0] = 0;
    while let Some(i) = (0..nodes.len())
        .filter(|&i| !closed[i] && total[i] < i32::MAX)
        .min_by_key(|&i| total[i] + distance(nodes[i], to))
    {
        if i == 1 {
            let mut path = vec![to];
            let mut at = previous[1];
            while at != 0 {
                path.push(nodes[at]);
                at = previous[at];
            }
            path.reverse();
            return Some(path);
        }
        closed[i] = true;
        for j in 1..nodes.len() {
            let next = total[i] + distance(nodes[i], nodes[j]);
            if !closed[j] && next < total[j] && clear(nodes[i], nodes[j], radius) {
                previous[j] = i;
                total[j] = next;
            }
        }
    }
    None
}
