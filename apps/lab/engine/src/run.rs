//! The single simulation: the days episode. The legacy ordinary-campaign
//! implementation was retired; every session runs this episode behind KVP.
use serde::{Deserialize, Serialize};
use serde_json::Value;

#[derive(Clone, Serialize, Deserialize)]
pub struct Game {
    pub days: crate::days::Episode,
}
impl Default for Game {
    fn default() -> Self {
        Self::new(0)
    }
}
impl Game {
    pub fn new(seed: u32) -> Self {
        Self {
            days: crate::days::Episode::new(seed),
        }
    }
    pub fn timed(&self) -> bool {
        self.days.timed()
    }
    pub fn step(&mut self) {
        self.days.step();
    }
    pub fn apply(&mut self, c: &Value) -> Result<(), &'static str> {
        self.days.apply(c)
    }
    pub fn project(&self) -> Value {
        self.days.project()
    }
}
