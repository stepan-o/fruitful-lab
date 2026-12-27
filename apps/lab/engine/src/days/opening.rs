use super::*;
use crate::world::{distance, n, rows};

fn t(v: &Value) -> u32 {
    v.as_u64().unwrap() as u32
}
fn index_of(id: &str) -> Option<usize> {
    (0..12).find(|&i| name(i) == id)
}
fn interpolate(track: &[Value], now: u32, column: usize) -> Point {
    let i = track.partition_point(|r| t(&r[0]) <= now);
    let row = &track[i.saturating_sub(1)];
    let from = [n(&row[column]), n(&row[column + 1])];
    if i == 0 || i == track.len() {
        return from;
    }
    let next = &track[i];
    let start = t(&row[0]);
    let end = t(&next[0]);
    if end - start > 4 {
        return from;
    }
    let elapsed = (now - start) as i32;
    let span = (end - start) as i32;
    [
        from[0] + (n(&next[column]) - from[0]) * elapsed / span,
        from[1] + (n(&next[column + 1]) - from[1]) * elapsed / span,
    ]
}

impl Episode {
    pub(super) fn mark_tick(&self, label: &str) -> u32 {
        t(&OPENING["marks"][label])
    }
    pub(super) fn opening_hold(&self) -> Option<&'static str> {
        let hold = OPENING["holds"].get(self.opening_inputs)?;
        if t(&hold[0]) != self.presentation_tick {
            return None;
        }
        Some(if hold[1] == "medium" {
            "request_speed"
        } else {
            word(&hold[1])
        })
    }
    pub(super) fn apply_opening(&mut self, action: &str) -> Result<(), &'static str> {
        if self.opening_hold().is_none() {
            self.dispatch(true);
            return Ok(());
        }
        match action {
            "pickup" => {
                let panel = panel();
                let actor = &self.actors[STILETTO];
                if distance(actor.at(), panel) > 250 || actor.facing[1] >= 0 {
                    return Err("STILETTO is outside receiver contact");
                }
                self.call.stage = "connected".into();
                self.event(
                    "call.connected",
                    json!({"call_id":self.call.id,"actor_id":"STILETTO"}),
                );
            }
            "dispatch" => {
                self.dispatch(true);
                self.call.stage = "idle".into();
            }
            "request_speed" => {
                self.drive.requested = Speed::Medium;
                self.drive.stage = OrderStage::Walking;
                self.drive.id = "d1.request_speed.3".into();
                self.call.stage = "idle".into();
                self.event(
                    "drive.requested",
                    json!({"speed":"medium","order_id":self.drive.id}),
                );
            }
            _ => return Err("Unknown Day 1 opportunity"),
        }
        self.opening_inputs += 1;
        self.opening_frame();
        Ok(())
    }
    pub(super) fn step_opening(&mut self) {
        let prior = self.factory_tick;
        self.presentation_tick += 1;
        self.expire_captions();
        self.opening_frame();
        // The edited cut may advance more than one factory tick. Unload reservations,
        // docking and egress continue through that hidden factory interval.
        if self.truck.as_ref().is_some_and(|t| t.id == 2) {
            let end = self.factory_tick;
            for tick in prior + 1..=end {
                self.factory_tick = tick;
                self.opening_gate();
            }
            self.factory_tick = end;
        }
        if self.presentation_tick == self.mark_tick("bell") {
            self.record_bell();
        }
        if self.presentation_tick == DAY1_END {
            self.phase = Phase::Checkout;
            self.checkout_done = true;
            self.drive.actual = Speed::Stopped;
            self.event("checkout.closed", json!({"blackout":true}));
        }
    }
    pub(super) fn opening_frame(&mut self) {
        let now = self.presentation_tick;
        let accepted = self.opening_inputs;
        let changes = rows(&OPENING["clocks"]);
        self.factory_tick = now
            + changes
                .iter()
                .rev()
                .find(|r| t(&r[0]) <= now && t(&r[2]) <= accepted as u32)
                .map_or(0, |r| t(&r[1]));
        self.shift_tick = self.factory_tick.min(OPENING_BELL_FACTORY);
        let shots = rows(&OPENING["shots"]);
        while let Some(row) = shots.get(self.opening_shot + 1) {
            if t(&row[0]) > now || t(&row[4]) > accepted as u32 {
                break;
            }
            self.opening_shot += 1;
        }
        let cues = rows(&OPENING["cues"]);
        while let Some(cue) = cues.get(self.opening_cues) {
            if t(&cue["at"]) > now || t(&cue["accepted"]) > accepted as u32 {
                break;
            }
            self.opening_cues += 1;
            let id = format!("d1.{:03}", self.opening_cues);
            self.cue(
                &id,
                word(&cue["speaker"]),
                word(&cue["text"]),
                t(&cue["duration"]),
            );
        }
        for i in 0..12 {
            if self.actors[i].job.is_some() {
                continue;
            }
            let track = rows(&OPENING["bodies"][name(i)]);
            let pos = interpolate(track, now, 1);
            let row = &track[track.partition_point(|r| t(&r[0]) <= now).saturating_sub(1)];
            self.actors[i].place(pos);
            self.actors[i].facing = [n(&row[3]), n(&row[4])];
            if let Some(holder) = index_of(word(&row[5])) {
                if self.actors[i].card_holder != holder {
                    self.actors[i].card_holder = holder;
                    self.event(
                        "card.transferred",
                        json!({"subject_id":name(i),"holder_id":name(holder)}),
                    );
                }
            }
            let person = &mut self.actors[i];
            person.duty = if pos == panel() {
                "at receiver"
            } else if now >= 6756 {
                "checking out"
            } else {
                "opening"
            }
            .into();
        }
        let scenes = rows(&OPENING["scene"]);
        while let Some(event) = scenes.get(self.opening_scene) {
            if t(&event["at"]) > now || t(&event["accepted"]) > accepted as u32 {
                break;
            }
            self.opening_scene += 1;
            match word(&event["kind"]) {
                "phone-ring" => {
                    self.call.id = format!("d1.call.{}", 1 + usize::from(accepted >= 2));
                    self.call.caller = Some(STILETTO);
                    self.call.stage = "ringing".into();
                    self.event("call.ringing",json!({"call_id":self.call.id,"actor_id":"STILETTO","room":"conveyor","contact":true}));
                }
                "truck-docked" => self.authored_gate(Some(Gate::Docked)),
                "truck-depart" => self.authored_gate(Some(Gate::Departing)),
                "gate-clear" => self.authored_gate(None),
                "drive-start" => {
                    self.drive.actual = Speed::Medium;
                    self.drive.stage = OrderStage::Applied;
                    self.event(
                        "drive.switched",
                        json!({"actor_id":"kit","speed":"medium","order_id":self.drive.id}),
                    );
                }
                "logistics-receipt" => self.event(
                    "logistics.received",
                    json!({"item_id":event["unit"],"actor_id":event["actor"]}),
                ),
                "press-stroke" => self.event(
                    "press.stroke",
                    json!({"item_id":event["unit"],"actor_id":event["actor"],"clean":true}),
                ),
                "presentation-cut" => self.event(
                    "presentation.cut",
                    json!({"presentation_tick":now,"factory_tick":self.factory_tick}),
                ),
                _ => {}
            }
        }
        for unit in self.units.iter_mut().take(4) {
            let stock = rows(&OPENING["stock"][unit.id - 1]);
            let i = stock.partition_point(|r| t(&r[0]) <= now);
            if i == 0 {
                continue;
            }
            let row = &stock[i - 1];
            let Some(place) = place_from_score(word(&row[1])) else {
                continue;
            };
            let position = interpolate(stock, now, 8);
            unit.place(place, row[3].as_u64().map(|x| x as usize), position);
            unit.holder = index_of(word(&row[2]));
            unit.clean = row[4] == true;
            if row[5] == true && !unit.credited {
                self.clean += 1;
                unit.credited = true;
            }
            if row[6] == true && !unit.delivered {
                self.delivered += 1;
                unit.delivered = true;
            }
        }
        if now == 6770 {
            self.drive.actual = Speed::Stopped;
            self.event(
                "drive.switched",
                json!({"actor_id":"kit","speed":"stopped"}),
            );
        }
    }
    fn authored_gate(&mut self, phase: Option<Gate>) {
        if self.truck_count != 1 || self.truck.is_none() {
            return;
        }
        if let Some(p) = phase {
            let truck = self.truck.as_mut().unwrap();
            truck.phase = p;
            truck.offset = 0;
            self.event(
                if p == Gate::Docked {
                    "truck.docked"
                } else {
                    "truck.departed"
                },
                json!({"truck_id":"truck-1"}),
            );
        } else {
            self.truck = None;
            self.event("truck.gate_clear", json!({"truck_id":"truck-1"}));
        }
    }

    fn opening_gate(&mut self) {
        self.tick_gate(true);
        if !self.truck.as_ref().is_some_and(|t| t.phase == Gate::Docked) {
            return;
        }
        self.advance_unloads(true);
        // Ben can approach at docking. Sam and Jo wait for their authored prep/feed
        // handoffs. This allows the first receipt cut to carry one extra booking.
        let closing = self.factory_tick >= 8768;
        if closing {
            return;
        }
        let available = [(8, 0), (SAM, 8280), (2, 8500)];
        for (actor, ready) in available {
            if self.factory_tick >= ready && self.actors[actor].job.is_none() {
                self.reserve_opening_unload(actor);
            }
        }
    }
}
const OPENING_BELL_FACTORY: u32 = 9465;

fn place_from_score(owner: &str) -> Option<Place> {
    Some(match owner {
        "truck" => Place::Truck,
        "intake" => Place::Intake,
        "prep" => Place::Prep,
        "ready" => Place::Ready,
        "wash" => Place::Wash,
        "belt" => Place::Belt,
        "press" => Place::Press,
        "output" => Place::Output,
        "logistics" => Place::Logistics,
        "hand" => Place::Hand,
        "discard" | "discard-processed" | "lost" => Place::Scrap,
        _ => return None,
    })
}
