//! The opt-in compact-floor episode. No ordinary campaign data is read here.
mod floor;
mod opening;
mod personnel;
mod production;
mod speech;

use crate::world::{word, Actor, Point};
use floor::*;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::{BTreeMap, VecDeque};
use std::sync::LazyLock;

pub const PROFILE: &str = "days-1-3";
pub const SCHEMA: &str = "loopforge_days_1_3_1";
pub const PRESET: &str = "days-1-3/v1";
pub const CONTENT: &str = "days-1-3/v1";
pub const BUILD: &str = env!("LOOPFORGE_BUILD");
pub const WORLD_ID: &str = "33fa7da4-a7d6-4bf2-b140-f9bad22ca7f6";
const CREW: [&str; 10] = [
    "bob", "sam", "jo", "kit", "max", "ed", "gus", "mae", "ben", "lou",
];
const STILETTO: usize = 11;
const LIMEN: usize = 10;
const SAM: usize = 1;
const KIT: usize = 3;
const MAX: usize = 4;
const ED: usize = 5;
const GUS: usize = 6;
const LOU: usize = 9;
const POST: [&str; 10] = [
    "wash", "intake", "intake", "drive", "press", "intake", "intake", "intake", "intake", "press",
];
const RULES: [&str; 3] = ["lift_bar", "protocol_important", "protocol_paramount"];
const POSTS: [&str; 4] = ["intake", "wash", "drive", "press"];
const DAY1_END: u32 = 7240;
const CALL: &str = "Operator. My pressman’s in Logistics and my fucking runner’s still in line. Tell LIMEN to lift the bar. I want the two behind the desks, too.";
const RUNNER: &str = "runner.in_line";
const PRECEDENT: &str = "supervisor.id_checked";

#[derive(Clone, Copy, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Tuning {
    shift_ticks: u32,
    initial_interval: u32,
    prompt_interval: u32,
    gradual_interval: u32,
    pass_ticks: u32,
    switch_ticks: u32,
    medium_mm_s: u32,
    high_mm_s: u32,
    prep_ticks: u32,
    wash_ticks: u32,
    stroke_ticks: u32,
    good_clean: u32,
    dirty_wear: u32,
    stress_gain: u32,
    recovery: u32,
}
pub const TUNING: Tuning = Tuning {
    shift_ticks: 6000,
    initial_interval: 160,
    prompt_interval: 40,
    gradual_interval: 300,
    pass_ticks: 520,
    switch_ticks: 40,
    medium_mm_s: 850,
    high_mm_s: 1450,
    prep_ticks: 220,
    wash_ticks: 340,
    stroke_ticks: 56,
    good_clean: 9,
    dirty_wear: 1,
    stress_gain: 0,
    recovery: 0,
};
impl Tuning {
    pub fn valid(self) -> bool {
        (1200..=12000).contains(&self.shift_ticks)
            && (80..=240).contains(&self.initial_interval)
            && (20..=120).contains(&self.prompt_interval)
            && (200..=480).contains(&self.gradual_interval)
            && (440..=600).contains(&self.pass_ticks)
            && (20..=80).contains(&self.switch_ticks)
            && (550..=1100).contains(&self.medium_mm_s)
            && (1150..=1750).contains(&self.high_mm_s)
            && (120..=400).contains(&self.prep_ticks)
            && (200..=540).contains(&self.wash_ticks)
            && (35..=100).contains(&self.stroke_ticks)
            && (1..=20).contains(&self.good_clean)
            && (1..=3).contains(&self.dirty_wear)
            && self.stress_gain == 0
            && self.recovery == 0
    }
}
#[derive(Clone, Serialize, Deserialize)]
struct EffectiveTuning {
    day: u8,
    label: String,
    values: Tuning,
}

pub fn render_spec() -> Value {
    RENDER.clone()
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
enum Phase {
    Intro,
    Morning,
    Working,
    Checkout,
    Complete,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
enum Place {
    Truck,
    Intake,
    Prep,
    Ready,
    Belt,
    Wash,
    Press,
    Output,
    Hand,
    Logistics,
    Scrap,
}

#[derive(Clone, Serialize, Deserialize)]
struct Unit {
    id: usize,
    truck: usize,
    at: Place,
    holder: Option<usize>,
    slot: Option<usize>,
    reserved: Option<usize>,
    p: Point,
    clean: bool,
    credited: bool,
    delivered: bool,
    loss: Option<String>,
    progress: u32,
    belt_mm: i32,
    miss: bool,
    raw_fault: bool,
}
impl Unit {
    fn new(id: usize, truck: usize, slot: usize) -> Self {
        Self {
            id,
            truck,
            at: Place::Truck,
            holder: None,
            slot: Some(slot),
            reserved: None,
            p: seat("bed", slot),
            clean: false,
            credited: false,
            delivered: false,
            loss: None,
            progress: 0,
            belt_mm: 0,
            miss: false,
            raw_fault: false,
        }
    }
    fn place(&mut self, at: Place, slot: Option<usize>, p: Point) {
        self.at = at;
        self.slot = slot;
        self.p = p;
        self.holder = None;
    }
    fn grip(&mut self, worker: usize, p: Point) {
        self.place(Place::Hand, None, p);
        self.holder = Some(worker);
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
enum Gate {
    Approaching,
    Docked,
    Departing,
}
#[derive(Clone, Serialize, Deserialize)]
struct Truck {
    id: usize,
    phase: Gate,
    started: u32,
    due: u32,
    offset: i32,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
enum Speed {
    Stopped,
    Medium,
    High,
}
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
enum OrderStage {
    Pending,
    AtReceiver,
    Walking,
    Switching,
    Applied,
    Failed,
}
#[derive(Clone, Serialize, Deserialize)]
struct Drive {
    requested: Speed,
    actual: Speed,
    stage: OrderStage,
    due: u32,
    id: String,
}
impl Default for Drive {
    fn default() -> Self {
        Self {
            requested: Speed::Stopped,
            actual: Speed::Stopped,
            stage: OrderStage::Applied,
            due: 0,
            id: String::new(),
        }
    }
}

#[derive(Clone, Default, Serialize, Deserialize)]
struct Yard {
    release: [Option<u32>; 10],
    crossed: [bool; 10],
    last_cross: u32,
    ack: bool,
    policy: String,
    reader_ready: Option<u32>,
    reader_direction: Option<u32>,
    first_cross: Option<u32>,
    retention: bool,
}
#[derive(Clone, Serialize, Deserialize)]
struct Desk {
    choice: String,
    stage: u8,
    due: u32,
    holder: usize,
    checked: bool,
}
impl Default for Desk {
    fn default() -> Self {
        Self {
            choice: String::new(),
            stage: 0,
            due: 0,
            holder: STILETTO,
            checked: false,
        }
    }
}

#[derive(Clone, Serialize, Deserialize)]
struct Person {
    mind: Actor,
    facing: Point,
    post: String,
    next_post: Option<String>,
    duty: String,
    path: VecDeque<Point>,
    job: Option<production::Job>,
    card_holder: usize,
    bed: bool,
}
impl Person {
    fn new(i: usize, p: Point) -> Self {
        Self {
            mind: Actor::at(p, room(p)),
            facing: [0, -1000],
            post: String::new(),
            next_post: None,
            duty: "walking".into(),
            path: VecDeque::new(),
            job: None,
            card_holder: i,
            bed: false,
        }
    }
    fn at(&self) -> Point {
        self.mind.p
    }
    fn place(&mut self, p: Point) {
        self.mind.p = p;
        self.mind.room = room(p).into();
    }
    fn travel(&mut self, p: Point) {
        let old = self.at();
        if old != p {
            let d = crate::world::distance(old, p).max(1);
            self.facing = [(p[0] - old[0]) * 1000 / d, (p[1] - old[1]) * 1000 / d];
            self.place(p);
        }
    }
    fn idle(&self) -> bool {
        self.job.is_none() && self.path.is_empty()
    }
}

#[derive(Clone, Serialize, Deserialize)]
struct CallState {
    id: String,
    stage: String,
    ruling: String,
    caller: Option<usize>,
}
impl Default for CallState {
    fn default() -> Self {
        Self {
            id: String::new(),
            stage: "idle".into(),
            ruling: String::new(),
            caller: None,
        }
    }
}

#[derive(Clone, Serialize, Deserialize)]
struct Intervention {
    id: String,
    kind: String,
    post: String,
    target: Option<usize>,
    stage: String,
    due: u32,
}

#[derive(Clone, Serialize, Deserialize)]
struct Bell {
    day: u8,
    boundary_tick: u32,
    clean_daily: u32,
    clean_total: u32,
    delivered_daily: u32,
    delivered_total: u32,
    dirty_strikes: u32,
    scrap_by_cause: BTreeMap<String, u32>,
    wear: u32,
    unfinished_by_location: BTreeMap<String, Vec<usize>>,
}
#[derive(Clone, Serialize, Deserialize)]
pub struct Episode {
    seed: u32,
    tick: u32,
    day: u8,
    phase: Phase,
    presentation_tick: u32,
    shift_tick: u32,
    factory_tick: u32,
    opening_inputs: usize,
    opening_cues: usize,
    opening_scene: usize,
    opening_shot: usize,
    actors: Vec<Person>,
    units: Vec<Unit>,
    truck: Option<Truck>,
    truck_count: usize,
    security: Option<usize>,
    prior_security: Option<usize>,
    yard: Yard,
    desk: Desk,
    drive: Drive,
    call: CallState,
    intervention: Option<Intervention>,
    autonomous_done: bool,
    aliases: BTreeMap<String, usize>,
    spoken: VecDeque<Value>,
    events: VecDeque<Value>,
    seq: u32,
    epoch: u32,
    bells: Vec<Bell>,
    wear: u32,
    dirty: u32,
    scrap: BTreeMap<String, u32>,
    clean: u32,
    delivered: u32,
    checkout_done: bool,
    checkout_tick: u32,
    sam_check: Option<u32>,
    tuning: Tuning,
    tuning_history: Vec<EffectiveTuning>,
    perception: personnel::Perception,
    speech: speech::Speech,
}

fn name(i: usize) -> &'static str {
    match i {
        LIMEN => "LIMEN",
        STILETTO => "STILETTO",
        _ => CREW[i],
    }
}
fn label(place: Place) -> String {
    serde_json::to_value(place)
        .unwrap()
        .as_str()
        .unwrap()
        .into()
}
impl Episode {
    pub fn new(seed: u32) -> Self {
        let mut episode = Self {
            seed,
            tick: 0,
            day: 1,
            phase: Phase::Intro,
            presentation_tick: 0,
            shift_tick: 0,
            factory_tick: 0,
            opening_inputs: 0,
            opening_cues: 0,
            opening_scene: 0,
            opening_shot: 0,
            actors: (0..12).map(|i| Person::new(i, [0; 2])).collect(),
            units: vec![],
            truck: None,
            truck_count: 0,
            security: None,
            prior_security: None,
            yard: Yard::default(),
            desk: Desk::default(),
            drive: Drive::default(),
            call: CallState::default(),
            intervention: None,
            autonomous_done: false,
            aliases: BTreeMap::new(),
            spoken: VecDeque::new(),
            events: VecDeque::new(),
            seq: 0,
            epoch: 0,
            bells: vec![],
            wear: 0,
            dirty: 0,
            scrap: BTreeMap::new(),
            clean: 0,
            delivered: 0,
            checkout_done: false,
            checkout_tick: 0,
            sam_check: None,
            tuning: TUNING,
            tuning_history: Vec::new(),
            perception: Default::default(),
            speech: Default::default(),
        };
        episode.opening_frame();
        episode
    }
    pub fn seed(&self) -> u32 {
        self.seed
    }
    pub fn effective_tuning(&self) -> Value {
        json!({"values":self.tuning,"history":self.tuning_history})
    }
    pub fn timed(&self) -> bool {
        match self.phase {
            Phase::Intro => self.opening_hold().is_none(),
            Phase::Working => {
                let pending_policy =
                    self.day == 3 && self.security == Some(LIMEN) && self.yard.policy.is_empty();
                !pending_policy
                    && self.call.stage != "ringing"
                    && (self.call.id != "d2.call.runner"
                        || self.call.stage != "connected"
                        || self.speech.pending())
            }
            Phase::Checkout => {
                !self.checkout_done && (!self.yard.retention || !self.desk.choice.is_empty())
            }
            Phase::Morning | Phase::Complete => false,
        }
    }
    fn conveyor(&self) -> Option<usize> {
        self.security
            .map(|s| if s == LIMEN { STILETTO } else { LIMEN })
    }
    fn event(&mut self, kind: &str, mut fields: Value) {
        self.seq += 1;
        let map = fields.as_object_mut().unwrap();
        map.insert(
            "event_id".into(),
            json!(format!("d{}.{}", self.day, self.seq)),
        );
        map.insert("kind".into(), json!(kind));
        map.insert("day".into(), json!(self.day));
        map.insert("tick".into(), json!(self.tick));
        map.insert("shift_tick".into(), json!(self.shift_tick));
        if kind == "cue.presented" {
            self.spoken.push_back(fields.clone());
        }
        self.events.push_back(fields);
        if self.events.len() > 32 {
            self.events.pop_front();
        }
    }
    fn cue(&mut self, id: &str, speaker: &str, text: &str, duration: u32) {
        self.event(
            "cue.presented",
            json!({"cue_id":id,"speaker_label":speaker,"text":text,
            "presentation_tick":self.presentation_tick,"duration_ticks":duration}),
        );
    }
    fn expire_captions(&mut self) {
        let clock = self.presentation_tick;
        self.spoken.retain(|cue| {
            cue["presentation_tick"].as_u64().unwrap() + cue["duration_ticks"].as_u64().unwrap()
                > u64::from(clock)
        });
    }
    fn record_bell(&mut self) {
        let mut unfinished: BTreeMap<String, Vec<usize>> = BTreeMap::new();
        for unit in &self.units {
            if !matches!(unit.at, Place::Logistics | Place::Scrap) {
                unfinished.entry(label(unit.at)).or_default().push(unit.id);
            }
        }
        let previous = self.bells.last();
        self.bells.push(Bell {
            day: self.day,
            boundary_tick: self.tick,
            clean_daily: self.clean - previous.map_or(0, |b| b.clean_total),
            clean_total: self.clean,
            delivered_daily: self.delivered - previous.map_or(0, |b| b.delivered_total),
            delivered_total: self.delivered,
            dirty_strikes: self.dirty,
            scrap_by_cause: self.scrap.clone(),
            wear: self.wear,
            unfinished_by_location: unfinished,
        });
        self.event(
            "shift.bell",
            json!({"clean_total":self.clean,"wear":self.wear}),
        );
    }
    pub fn step(&mut self) {
        self.tick += 1;
        match self.phase {
            Phase::Intro => self.step_opening(),
            Phase::Working
                if self.call.id == "d2.call.runner" && self.call.stage == "connected" =>
            {
                self.advance_required_speech()
            }
            Phase::Working => {
                self.shift_tick += 1;
                self.factory_tick += 1;
                self.presentation_tick += 1;
                self.expire_captions();
                self.step_personnel();
                self.step_production();
                self.try_call();
                if self.shift_tick >= self.tuning.shift_ticks {
                    self.record_bell();
                    self.phase = if self.day == 3 {
                        Phase::Complete
                    } else {
                        Phase::Checkout
                    };
                    self.checkout_tick = 0;
                    self.speech.cancel();
                    self.spoken.clear();
                }
            }
            Phase::Checkout => {
                self.factory_tick += 1;
                self.checkout_tick += 1;
                self.step_checkout();
            }
            _ => {}
        }
    }
    fn opportunity(&self, action: &str, room: &str, suffix: &str, choices: Value) -> Value {
        json!({"id":format!("d{}.{action}.{suffix}",self.day),"action":action,"day":self.day,"room":room,"choices":choices})
    }
    fn opportunities(&self) -> Vec<Value> {
        let op = |action, room, suffix, choices| self.opportunity(action, room, suffix, choices);
        let token = self.epoch.to_string();
        let next_truck = (self.truck_count + 1).to_string();
        let opening_token = self.opening_inputs.to_string();
        if self.phase == Phase::Intro {
            if let Some(action) = self.opening_hold() {
                return vec![op(
                    action,
                    "conveyor",
                    &opening_token,
                    match action {
                        "dispatch" => json!([4]),
                        "request_speed" => json!(["medium"]),
                        _ => json!([]),
                    },
                )];
            }
            if self.presentation_tick >= self.mark_tick("first-receipt")
                && self.presentation_tick < self.mark_tick("bell")
                && self.truck_count == 1
                && self.truck.is_none()
            {
                return vec![op("dispatch", "conveyor", "optional", json!([4]))];
            }
            return vec![];
        }
        match self.phase {
            Phase::Morning => vec![if self.yard.ack {
                op("appoint", "operator", "1", json!(["LIMEN", "STILETTO"]))
            } else {
                op("ack_quota", "operator", "1", json!([]))
            }],
            Phase::Checkout if self.checkout_done => {
                vec![op("next_morning", "operator", "1", json!([self.day + 1]))]
            }
            Phase::Checkout if self.yard.retention && self.desk.choice.is_empty() => vec![op(
                "checkout_rule",
                "security",
                "1",
                json!(["check_id", "recognize"]),
            )],
            Phase::Working => {
                if self.call.stage == "ringing" {
                    return vec![op("pickup", "conveyor", "1", json!([]))];
                }
                if self.call.stage == "connected" && self.call.id == "d2.call.runner" {
                    return if !self.speech.pending() {
                        vec![op("rule", "conveyor", "1", json!(RULES))]
                    } else {
                        vec![]
                    };
                }
                if self.day == 3 && self.security == Some(LIMEN) && self.yard.policy.is_empty() {
                    return vec![op("rule", "operator", "policy", json!(RULES))];
                }
                let mut out = vec![];
                if self.truck.is_none() {
                    out.push(op("dispatch", "conveyor", &next_truck, json!([4])));
                }
                if matches!(self.drive.stage, OrderStage::Applied | OrderStage::Failed) {
                    let speeds = if self.conveyor() == Some(STILETTO) {
                        json!(["medium", "high"])
                    } else {
                        json!(["medium"])
                    };
                    out.push(op("request_speed", "conveyor", &token, speeds));
                }
                if self.conveyor() == Some(LIMEN) && self.intervention.is_none() {
                    if self.call.stage == "connected" && self.at_receiver(LIMEN) {
                        out.push(op("inspect", "conveyor", &token, json!(POSTS)));
                        if !self.aliases.is_empty() {
                            let choices = POSTS
                                .into_iter()
                                .chain(self.aliases.keys().map(String::as_str))
                                .collect::<Vec<_>>();
                            out.push(op("reassign", "conveyor", &token, json!(choices)));
                        }
                    } else if self.call.stage != "waiting" {
                        out.push(op("ring", "conveyor", &token, json!([])));
                    }
                }
                out
            }
            _ => vec![],
        }
    }
    pub fn apply(&mut self, c: &Value) -> Result<(), &'static str> {
        let action = word(&c["action"]);
        let opportunity = self
            .opportunities()
            .into_iter()
            .find(|o| {
                o["action"] == action
                    && o["id"] == c["opportunity_id"]
                    && o["day"] == c["day"]
                    && o["room"] == c["room"]
            })
            .ok_or("Opportunity is stale, unavailable, or outside this room")?;
        let field = match action {
            "dispatch" => "load",
            "request_speed" => "speed",
            "appoint" => "security",
            "rule" | "checkout_rule" => "choice",
            "inspect" | "reassign" => "post",
            "next_morning" => "to_day",
            _ => "",
        };
        if !field.is_empty()
            && !opportunity["choices"]
                .as_array()
                .unwrap()
                .contains(&c[field])
        {
            return Err("Choice is outside the active opportunity");
        }
        self.tick += 1;
        if self.phase == Phase::Intro {
            return self.apply_opening(action);
        }
        match action {
            "next_morning" => self.next_morning(),
            "ack_quota" => {
                self.yard.ack = true;
                self.event("quota.acknowledged", json!({}));
            }
            "appoint" => {
                let mut label = PRESET;
                if !c["tuning"].is_null() {
                    let tuning: Tuning = serde_json::from_value(c["tuning"].clone())
                        .map_err(|_| "Invalid tuning fields")?;
                    label = word(&c["tuning_label"]);
                    if !tuning.valid()
                        || label.trim() != label
                        || label.is_empty()
                        || label.len() > 64
                        || label.chars().any(char::is_control)
                    {
                        return Err("Invalid morning tuning or branch label");
                    }
                    self.tuning = tuning;
                }
                self.tuning_history.push(EffectiveTuning {
                    day: self.day,
                    label: label.into(),
                    values: self.tuning,
                });
                self.appoint(if c["security"] == "LIMEN" {
                    LIMEN
                } else {
                    STILETTO
                });
            }
            "dispatch" => self.dispatch(false),
            "request_speed" => self.request_speed(word(&c["speed"]), word(&opportunity["id"])),
            "pickup" => {
                if !self.at_receiver(STILETTO) {
                    return Err("Caller left the receiver");
                }
                self.call.stage = "connected".into();
                self.speech.required(self.tick);
                self.event(
                    "call.connected",
                    json!({"call_id":self.call.id,"actor_id":"STILETTO"}),
                );
                self.cue("d2.4of60", "STILETTO", CALL, 160);
            }
            "rule" => self.apply_rule(word(&c["choice"]))?,
            "ring" => self.ring(word(&opportunity["id"])),
            "inspect" => self.order(word(&opportunity["id"]), action, word(&c["post"]), None)?,
            "reassign" => {
                if !POSTS.contains(&word(&c["post"])) {
                    return Err("Unknown destination post");
                }
                let target = self
                    .aliases
                    .get(word(&c["nickname"]))
                    .copied()
                    .ok_or("Unknown shift nickname")?;
                self.order(
                    word(&opportunity["id"]),
                    action,
                    word(&c["post"]),
                    Some(target),
                )?;
            }
            "checkout_rule" => {
                self.desk.choice = word(&c["choice"]).into();
                self.event("checkout.policy", json!({"choice":self.desk.choice}));
            }
            _ => return Err("Unknown action"),
        }
        Ok(())
    }
    pub fn project(&self) -> Value {
        let actors:Vec<_>=self.actors.iter().enumerate().map(|(i,a)| {
            json!({"id":name(i),"x_mm":a.at()[0],"y_mm":a.at()[1],"room":a.mind.room,"post":a.post,
                "duty":a.duty,"facing_mm":a.facing,"on_bed":a.bed,"walking":!a.path.is_empty()})
        }).collect();
        let mut items:Vec<_>=self.units.iter().map(|u| {
            let p=if let Some(i)=u.holder { self.actors[i].at() } else if u.at==Place::Truck && !(self.day==1 && u.truck==1) {
                [u.p[0]+self.truck.as_ref().map_or(0,|t|t.offset),u.p[1]]
            } else {u.p};
            json!({"id":u.id,"number":u.id,"truck_id":format!("truck-{}",u.truck),
                "kind":if u.credited {"cortex"} else {"brain"},
                "location":u.at,"holder_id":u.holder.map(name),"slot":u.slot,"quality":if u.clean {"clean"} else if u.raw_fault {"damaged"} else {"raw"},
                "clean_credited":u.credited,"delivered":u.delivered,"loss":u.loss,
                "reserved_by":u.reserved.map(name),"operation_ticks":u.progress,"x_mm":p[0],"y_mm":p[1]})
        }).collect();
        for (i, a) in self.actors.iter().take(10).enumerate() {
            items.push(json!({"id":format!("{}:id",name(i)),"kind":"card","location":"hand",
                "holder_id":name(a.card_holder),"owner_id":name(i),"slot":null,"clean_credited":false,"delivered":false}));
        }
        if self.day == 3 || self.day == 2 && self.phase != Phase::Morning {
            items.push(json!({"id":"STILETTO:id","kind":"card","location":"hand","holder_id":name(self.desk.holder),
                "owner_id":"STILETTO","slot":null,"clean_credited":false,"delivered":false}));
        }
        let truck = self.truck.as_ref().map_or(
            json!({"id":null,"phase":"free","offset_mm":0}),
            |t| json!({"id":format!("truck-{}",t.id),"phase":t.phase,"offset_mm":t.offset}),
        );
        let speed = match self.drive.actual {
            Speed::Stopped => 0,
            Speed::Medium => self.tuning.medium_mm_s,
            Speed::High => self.tuning.high_mm_s,
        };
        let next_tray = self
            .units
            .iter()
            .filter(|u| matches!(u.at, Place::Belt | Place::Press))
            .max_by_key(|u| (u.at == Place::Press, u.belt_mm))
            .map(|u| json!({"id":u.id,"location":u.at,"clean":u.clean,"travel_mm":u.belt_mm}));
        let open = &OPENING["shots"][self.opening_shot];
        let previous = self.bells.iter().find(|b| b.day == 2);
        let preferences = previous
            .filter(|_| self.day == 3 && self.prior_security == Some(STILETTO))
            .map(|b| {
                let threshold = self
                    .tuning_history
                    .iter()
                    .find(|p| p.day == 2)
                    .map_or(TUNING.good_clean, |p| p.values.good_clean);
                let good = b.clean_daily >= threshold;
                json!({"clean_daily":b.clean_daily,"threshold":threshold,
                "STILETTO":if good {"security"} else {"conveyor"},
                "LIMEN":if good {"security"} else {"conveyor"}})
            });
        json!({"world":{
            "profile":PROFILE,"schema_version":SCHEMA,"seed":self.seed,"preset":PRESET,"content":CONTENT,
            "layout_id":"lattice-forge/compact","day":self.day,"phase":self.phase,"presentation_tick":self.presentation_tick,
            "shift_tick":self.shift_tick,"factory_tick":self.factory_tick,"held":!self.timed(),
            "posting":{"security":self.security.map(name),"conveyor":self.conveyor().map(name)},
            "opportunities":self.opportunities(),"truck":truck,"quota":{"clean_total":self.clean,"target":60,"shifts_left":8-self.day},
            "speed":{"requested":self.drive.requested,"actual":self.drive.actual,"stage":self.drive.stage,
                "actual_mm_s":speed,"order_id":self.drive.id},
            "admission_policy":self.yard.policy,"crew_waiting":CREW.iter().enumerate()
                .filter(|(i,_)|!self.yard.crossed[*i] && !(self.yard.retention && matches!(*i,ED|GUS))).map(|(_,id)|id).collect::<Vec<_>>(),
            "call":{"id":self.call.id,"stage":self.call.stage,"caller":self.call.caller.map(name),
                "ruling":self.call.ruling},
            "checkout":{"choice":self.desk.choice,"checked":self.desk.checked,"card_holder":name(self.desk.holder),
                "reader_ready_tick":self.yard.reader_ready,"reader_direction_tick":self.yard.reader_direction,
                "first_crossing_tick":self.yard.first_cross},
            "work_order":self.intervention.as_ref().map(|o|json!({"id":o.id,"kind":o.kind,"post":o.post,"stage":o.stage,
                "actor_id":o.target.map(name)})),
            "preferences":preferences,"nicknames":self.aliases.keys().collect::<Vec<_>>(),"bells":self.bells,
            "wear":self.wear,"dirty_strikes":self.dirty,"delivered_total":self.delivered,"next_tray":next_tray,
            "captions":self.spoken,"shot":if self.day==1 {json!({"label":open[1],"targets":open[2],"track":open[3],"offset_mm":open[5]})} else {Value::Null}
        },"agents":actors,"items":items,"events":self.events})
    }
}

static BUILD_ANCHOR: LazyLock<String> = LazyLock::new(|| {
    // Also binds authored geometry and choreography in artifacts.
    crate::history::hash(&json!([
        BUILD, PROFILE, SCHEMA, PRESET, CONTENT, TUNING, &*RENDER
    ]))
});
pub fn build() -> &'static str {
    &BUILD_ANCHOR
}

#[cfg(test)]
mod tests;
