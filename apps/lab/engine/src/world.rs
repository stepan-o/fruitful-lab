use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::BTreeMap;
use std::sync::LazyLock;

pub type Point = [i32; 2];
pub type Table<T> = BTreeMap<String, T>;
pub static GEOM: LazyLock<Value> = LazyLock::new(|| {
    serde_json::from_str(include_str!("../../lib/loopforge/intro/geometry.json")).unwrap()
});
pub fn n(v: &Value) -> i32 {
    v.as_i64().unwrap_or_default() as i32
}
pub fn word(v: &Value) -> &str {
    v.as_str().unwrap_or("")
}
pub fn rows(v: &Value) -> &[Value] {
    v.as_array().map(Vec::as_slice).unwrap_or_default()
}
pub fn point(v: &Value) -> Point {
    [n(&v[0]), n(&v[1])]
}
pub fn meters(v: &Value) -> Point {
    [mm(&v[0]), mm(&v[1])]
}
fn mm(v: &Value) -> i32 {
    (1000. * v.as_f64().unwrap()).round() as i32
}
pub fn distance(a: Point, b: Point) -> i32 {
    let dx = (a[0] - b[0]) as f64;
    let dy = (a[1] - b[1]) as f64;
    (dx * dx + dy * dy).sqrt().round() as i32
}
pub fn towards(a: Point, b: Point, step: i32) -> Point {
    let d = distance(a, b);
    if d <= step {
        return b;
    }
    [
        a[0] + (b[0] - a[0]) * step / d,
        a[1] + (b[1] - a[1]) * step / d,
    ]
}
pub fn room(p: Point) -> String {
    for z in rows(&GEOM["zones"]) {
        let poly = rows(&z["polygon"]);
        let mut inside = false;
        let mut prev = meters(poly.last().unwrap());
        for vertex in poly {
            let next = meters(vertex);
            if (prev[1] > p[1]) != (next[1] > p[1])
                && (p[0] as f64)
                    < (next[0] - prev[0]) as f64 * (p[1] - prev[1]) as f64
                        / (next[1] - prev[1]) as f64
                        + prev[0] as f64
            {
                inside = !inside
            }
            prev = next
        }
        if inside {
            return word(&z["id"]).into();
        }
    }
    "outside".into()
}
#[derive(Clone, Serialize, Deserialize)]
pub struct Belief {
    pub source: String,
    pub tick: i32,
    pub value: Value,
}
#[derive(Clone, Serialize, Deserialize)]
pub struct Actor {
    pub p: Point,
    pub room: String,
    pub facing: String,
    pub walked: i32,
    pub moving: bool,
    pub beliefs: Table<Belief>,
    pub commitments: Table<crate::bdi::Commitment>,
    pub duty: String,
    pub post: i32,
    pub target: Option<Point>,
    pub waypoint: Option<Point>,
    pub destination: Option<Point>,
}
impl Actor {
    pub fn at(p: Point, room: &str) -> Self {
        Self {
            p,
            room: room.into(),
            facing: "S".into(),
            walked: 0,
            moving: false,
            beliefs: Table::new(),
            commitments: Table::new(),
            duty: "standing".into(),
            post: -1,
            target: None,
            waypoint: None,
            destination: None,
        }
    }
    pub fn travel(&mut self, to: Point) {
        let d = distance(self.p, to);
        self.moving = d > 0;
        if self.moving {
            let [x, y] = [to[0] - self.p[0], to[1] - self.p[1]];
            self.facing = (if x.abs() > y.abs() {
                if x > 0 {
                    "E"
                } else {
                    "W"
                }
            } else if y > 0 {
                "S"
            } else {
                "N"
            })
            .into();
            self.walked += d;
            self.p = to;
            self.room = room(to)
        }
    }
    pub fn believe(&mut self, k: &str, value: Value, source: &str, tick: i32) {
        self.beliefs.insert(
            k.into(),
            Belief {
                source: source.into(),
                tick,
                value,
            },
        );
    }
}
