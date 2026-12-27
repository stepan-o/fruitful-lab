use crate::{campaign::Game, days};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;
pub fn hash_bytes(data: &[u8]) -> String {
    format!("{:x}", Sha256::digest(data))
}
pub fn hash(v: &Value) -> String {
    hash_bytes(&serde_json::to_vec(v).unwrap())
}
pub const INTERVAL: u32 = 100;
const LIMIT: u32 = 1_000_000;
#[derive(Clone, Serialize, Deserialize)]
pub struct Input {
    pub id: String,
    pub command: Value,
}
#[derive(Serialize, Deserialize)]
pub struct Journal {
    pub version: u8,
    pub run_id: String,
    pub cursor: u32,
    pub head: u32,
    pub inputs: BTreeMap<u32, Input>,
    pub step_hash: String,
}
pub struct History {
    pub game: Game,
    pub cursor: u32,
    pub head: u32,
    pub inputs: BTreeMap<u32, Input>,
    keys: BTreeMap<u32, Game>,
}
impl Default for History {
    fn default() -> Self {
        Self::from_game(Game::default())
    }
}
impl History {
    pub fn from_game(game: Game) -> Self {
        Self {
            keys: BTreeMap::from([(0, game.clone())]),
            game,
            cursor: 0,
            head: 0,
            inputs: BTreeMap::new(),
        }
    }
    fn replay_step(g: &mut Game, input: Option<&Input>) -> Result<(), &'static str> {
        if let Some(i) = input {
            g.apply(&i.command)
        } else if g.timed() {
            g.step();
            Ok(())
        } else {
            Err("Journal crosses a held clock")
        }
    }
    pub fn past(&self, target: u32) -> Result<Game, &'static str> {
        if target > self.head {
            return Err("Outside recording");
        }
        let (start, base) = self.keys.range(..=target).next_back().unwrap();
        let mut game = base.clone();
        for t in start + 1..=target {
            Self::replay_step(&mut game, self.inputs.get(&t))?
        }
        Ok(game)
    }
    pub fn seek(&mut self, t: u32) -> Result<(), &'static str> {
        self.game = self.past(t)?;
        self.cursor = t;
        Ok(())
    }
    fn commit(&mut self) {
        self.cursor += 1;
        self.head = self.head.max(self.cursor);
        if self.cursor % INTERVAL == 0 {
            self.keys.insert(self.cursor, self.game.clone());
        }
    }
    pub fn step(&mut self) -> bool {
        if self.cursor >= LIMIT {
            return false;
        }
        if Self::replay_step(&mut self.game, self.inputs.get(&(self.cursor + 1))).is_err() {
            return false;
        }
        self.commit();
        true
    }
    pub fn input(&mut self, id: &str, c: Value) -> Result<(), &'static str> {
        if self.cursor >= LIMIT {
            return Err("Run limit reached");
        }
        // Commands occasionally affect more than one worker. Commit the entire
        // transaction only after every reservation and receipt has been admitted.
        let mut proposed = self.game.clone();
        proposed.apply(&c)?;
        self.game = proposed;
        self.head = self.cursor;
        self.keys.retain(|t, _| *t <= self.cursor);
        self.inputs.retain(|t, _| *t <= self.cursor);
        self.inputs.insert(
            self.cursor + 1,
            Input {
                id: id.into(),
                command: c,
            },
        );
        self.commit();
        Ok(())
    }
    pub fn save(&self, id: &str) -> Value {
        if let Some(episode) = &self.game.days {
            let mut journal = json!({
                "version":3,"run_id":id,"run":id,"build":days::build(),"profile":days::PROFILE,
                "schema_version":days::SCHEMA,"content":days::CONTENT,"preset":days::PRESET,
                "tuning":episode.effective_tuning(),"seed":episode.seed(),
                "run_anchors":{"run_id":id,"world_id":days::WORLD_ID,"schema_version":days::SCHEMA,
                    "seed":episode.seed(),"tick_rate_hz":20,"time_origin_ms":0},"cursor":self.cursor,"head":self.head,
                "inputs":self.inputs,"step_hash":hash(&self.game.project()),
                "head_hash":hash(&self.past(self.head).unwrap().project())
            });
            journal["journal_sha256"] = json!(hash(&journal));
            return journal;
        }
        json!(Journal {
            version: 2,
            run_id: id.into(),
            cursor: self.cursor,
            head: self.head,
            inputs: self.inputs.clone(),
            step_hash: hash(&self.game.project())
        })
    }
    pub fn restore_days(mut save: Value, id: &str, seed: u32) -> Result<Self, &'static str> {
        if save["version"] != 3
            || save["run"] != id
            || save["run_id"] != id
            || save["profile"] != days::PROFILE
            || save["schema_version"] != days::SCHEMA
            || save["build"] != days::build()
            || save["preset"] != days::PRESET
            || save["content"] != days::CONTENT
            || save["seed"] != seed
        {
            return Err("Playtest save pins differ");
        }
        let digest = save.as_object_mut().unwrap().remove("journal_sha256");
        if digest != Some(json!(hash(&save))) {
            return Err("Playtest journal integrity differs");
        }
        let head_hash = save["head_hash"].clone();
        let tuning = save["tuning"].clone();
        let anchors = save["run_anchors"].clone();
        if anchors
            != json!({"run_id":id,"world_id":days::WORLD_ID,"schema_version":days::SCHEMA,
            "seed":seed,"tick_rate_hz":20,"time_origin_ms":0})
        {
            return Err("Playtest journal anchors differ");
        }
        let values: days::Tuning = serde_json::from_value(tuning["values"].clone())
            .map_err(|_| "Invalid journal tuning")?;
        if !values.valid() {
            return Err("Journal tuning outside playtest range");
        }

        let j: Journal = serde_json::from_value(save).map_err(|_| "Invalid playtest save")?;
        let mut ids = std::collections::BTreeSet::new();
        if j.cursor > j.head
            || j.head > 100_000
            || j.inputs.len() > 10000
            || j.inputs.iter().any(|(&tick, i)| {
                tick == 0
                    || tick > j.head
                    || i.id.is_empty()
                    || i.id.len() > 96
                    || !ids.insert(&i.id)
            })
        {
            return Err("Invalid playtest journal");
        }
        let mut h = Self::from_game(Game::review(seed));
        h.inputs = j.inputs;
        while h.cursor < j.head {
            if !h.step() {
                return Err("Invalid playtest command history");
            }
        }
        if head_hash != hash(&h.game.project()) {
            return Err("Saved playtest head differs");
        }
        h.seek(j.cursor)?;
        if tuning != h.game.days.as_ref().unwrap().effective_tuning() {
            return Err("Saved playtest tuning differs");
        }
        if j.step_hash != hash(&h.game.project()) {
            return Err("Saved playtest cursor differs");
        }
        Ok(h)
    }

    pub fn restore(j: Journal) -> Result<Self, &'static str> {
        if !matches!(j.version, 1 | 2)
            || j.cursor > j.head
            || j.head > LIMIT
            || j.inputs.len() > 10000
            || j.inputs.keys().any(|t| *t == 0 || *t > j.head)
        {
            return Err("Invalid journal");
        }
        let mut h = Self {
            inputs: j.inputs,
            ..Self::default()
        };
        while h.cursor < j.head {
            if !h.step() {
                return Err("Invalid command history");
            }
        }
        h.seek(j.cursor)?;
        // Version 1 hashed the live projection at the saved cursor.
        let projection = h.game.project_with_case_history(j.version == 2);
        if hash(&projection) != j.step_hash {
            return Err("Saved run hash differs");
        }
        Ok(h)
    }
}
pub fn difference(old: &Value, new: &Value, path: &mut Vec<Value>, ops: &mut Vec<Value>) {
    if old == new {
        return;
    }
    match (old, new) {
        (Value::Object(a), Value::Object(b)) => {
            for k in a.keys().filter(|k| !b.contains_key(*k)) {
                path.push(json!(k));
                ops.push(json!({"op":"REMOVE","path":path}));
                path.pop();
            }
            for (k, v) in b {
                path.push(json!(k));
                if let Some(prev) = a.get(k) {
                    difference(prev, v, path, ops)
                } else {
                    ops.push(json!({"op":"SET","path":path,"value":v}))
                }
                path.pop();
            }
        }
        (Value::Array(a), Value::Array(b)) => {
            for i in (b.len()..a.len()).rev() {
                path.push(json!(i));
                ops.push(json!({"op":"REMOVE","path":path}));
                path.pop();
            }
            for (i, v) in b.iter().enumerate() {
                path.push(json!(i));
                if let Some(prev) = a.get(i) {
                    difference(prev, v, path, ops)
                } else {
                    ops.push(json!({"op":"SET","path":path,"value":v}))
                }
                path.pop();
            }
        }
        _ => ops.push(json!({"op":"SET","path":path,"value":new})),
    }
}
