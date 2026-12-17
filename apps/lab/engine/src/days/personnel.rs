use super::*;
use crate::{
    bdi::{Desire, Evidence},
    world::{distance, towards},
};

const QUEUE: Point = [9600, -6800];
const ED_DESK: Point = [10550, -5000];
const GUS_DESK: Point = [9000, -7400];
const PREP_REVIEW: Point = [5300, 2260];
const DIRECTION_AT: u32 = 150;
const ALIAS: &str = "Tortoise";

#[derive(Clone, Default, Serialize, Deserialize)]
pub(super) struct Perception {
    // These controls are private test fixtures. Neither the wire nor a save can set them.
    pub(super) ed_occluded: bool,
    pub(super) sam_masked: bool,
}

impl Episode {
    pub(super) fn next_morning(&mut self) {
        self.day += 1;
        self.phase = Phase::Morning;
        self.shift_tick = 0;
        self.presentation_tick = 0;
        self.checkout_tick = 0;
        self.checkout_done = false;
        self.dirty = 0;
        self.scrap.clear();
        self.prior_security = self.security;
        self.security = None;
        self.yard = Yard {
            policy: self.yard.policy.clone(),
            ..Yard::default()
        };
        self.call = CallState::default();
        self.intervention = None;
        self.autonomous_done = false;
        self.drive = Drive::default();
        self.aliases.clear();
        self.spoken.clear();
        self.speech = speech::Speech::default();
        self.sam_check = None;
        for (i, a) in self.actors.iter_mut().enumerate() {
            if i < 10 {
                // This is the morning arrival after an overnight cut. An active
                // production job keeps its reservation, piece and operation timer.
                let position = [
                    QUEUE[0] - (i % 4) as i32 * 780,
                    QUEUE[1] - (i / 4) as i32 * 720,
                ];
                if a.job.is_none() && !a.bed {
                    a.path.clear();
                    a.place(position);
                }
                a.duty = "waiting at Security".into();
            } else {
                a.path.clear();
                a.place([9600 + (i - LIMEN) as i32 * 900, -8500]);
                a.duty = "awaiting appointment".into();
            }
        }
        self.event(
            "morning.opened",
            json!({"clean_total":self.clean,"shifts_left":8-self.day,"wear":self.wear}),
        );
    }
    pub(super) fn appoint(&mut self, security: usize) {
        self.security = Some(security);
        self.phase = Phase::Working;
        let conveyor = self.conveyor().unwrap();
        if security == STILETTO || self.prior_security != Some(security) {
            self.yard.policy.clear();
        }
        self.yard.retention = security == LIMEN && self.yard.policy != "lift_bar";
        for i in 0..10 {
            let at_desk = self.yard.retention && matches!(i, ED | GUS);
            let post = if at_desk {
                "security"
            } else if security == LIMEN {
                POST[i]
            } else {
                scrambled(self.seed, self.day, i)
            };
            if (self.actors[i].job.is_some() || self.actors[i].bed) && self.actors[i].post != post {
                self.actors[i].next_post = Some(post.into());
                self.yard.release[i] = Some(1);
            } else {
                self.actors[i].post = post.into();
                if at_desk {
                    let dest = if i == ED { ED_DESK } else { GUS_DESK };
                    self.move_body(i, dest, false);
                    self.actors[i].duty = "at the register".into();
                }
            }
        }
        if security == STILETTO {
            self.yard.policy = "all_clear".into();
            for i in 0..10 {
                self.yard.release[i] = Some(60 + i as u32 * 64);
            }
            self.event(
                "security.notice",
                json!({"code":"all_crew_cleared","actor_id":"STILETTO"}),
            );
            self.event(
                "conveyor.notice",
                json!({"code":"posts_pending","actor_id":"LIMEN"}),
            );
        } else {
            for i in 0..5 {
                self.yard.release[i] = Some(100 + i as u32 * self.tuning.initial_interval);
            }
            if self.day == 3 && !self.yard.policy.is_empty() {
                self.schedule_ruling(self.yard.policy.clone());
            }
        }
        self.move_body(security, desk("limen"), false);
        self.actors[security].duty = "taking Security".into();
        let entrance = door("forgeGate");
        let to = mark("supervisor");
        self.actors[conveyor].path =
            VecDeque::from([door("inspection"), entrance, [entrance[0], 1550], to]);
        self.actors[conveyor].duty = "taking Conveyor".into();
        if self.day == 3 && security == LIMEN && self.desk.choice == "check_id" {
            self.actors[STILETTO].path.clear();
            self.actors[STILETTO].path = VecDeque::from([[10100, -5900]]);
            self.desk.checked = false;
            self.desk.stage = 0;
        }
        self.request_speed("medium", "opening-drive");
        self.event(
            "posting.accepted",
            json!({"security":name(security),"conveyor":name(conveyor)}),
        );
    }
    pub(super) fn apply_rule(&mut self, choice: &str) -> Result<(), &'static str> {
        if self.day == 2 {
            if self.security != Some(LIMEN)
                || !self.at_receiver(STILETTO)
                || self.clean != 4
                || self.yard.crossed[LOU]
                || self.actors[MAX].mind.room != "logistics"
            {
                return Err("The caller and staffing case no longer agree");
            }
            self.call.ruling = choice.into();
            self.call.stage = "resolved".into();
        }
        self.schedule_ruling(choice.into());
        self.event("ruling.applied", json!({"choice":choice}));
        Ok(())
    }
    fn schedule_ruling(&mut self, choice: String) {
        let time = self.shift_tick;
        self.yard.retention = choice != "lift_bar";
        let span = if choice == "protocol_paramount" {
            self.tuning.gradual_interval
        } else {
            self.tuning.prompt_interval
        };
        let eligible = if self.yard.retention {
            &[LOU, 7, 8][..]
        } else {
            &[LOU, 7, 8, ED, GUS][..]
        };
        for (j, &i) in eligible.iter().enumerate() {
            self.yard.release[i] = Some(time + span * (j as u32 + 1));
            if self.actors[i].next_post.is_some() {
                self.actors[i].next_post = Some(POST[i].into());
            } else {
                self.actors[i].post = POST[i].into();
            }
        }
        self.yard.policy = choice;
        if self.call.stage == "resolved" && self.actors[MAX].mind.room == "logistics" {
            self.actors[MAX].path = route("rack to Logistics")
                .into_iter()
                .rev()
                .chain([contact("press", 0)])
                .collect();
            self.actors[MAX].duty = "returning to Press".into();
        }
    }
    fn release(&mut self) {
        let now = self.shift_tick;
        let gate = door("forgeGate");
        // One body in the controlled passage at a time. The passage remains occupied
        // until that body has moved clear of the threshold.
        for i in 0..10 {
            if self.actors[i].duty == "crossing Security" && self.actors[i].path.is_empty() {
                self.yard.crossed[i] = true;
                self.yard.last_cross = now;
                self.yard.first_cross.get_or_insert(self.tick);
                if self.yard.crossed.iter().filter(|&&passed| passed).count() == 2 {
                    self.speech.open(speech::Opening::Queue, self.tick + 180);
                }
                self.event(
                    "admission.crossed",
                    json!({"actor_id":name(i),"room":"conveyor"}),
                );
                self.actors[i].duty = "available".into();
                let post = self.actors[i].post.clone();
                let dest = self.actors[i]
                    .job
                    .as_ref()
                    .map_or_else(|| self.post_contact(&post, i), |j| j.destination);
                self.move_body(i, dest, self.units.iter().any(|u| u.holder == Some(i)));
            }
        }
        let controlled = self.day == 3
            && self.security == Some(LIMEN)
            && self.yard.retention
            && self.desk.choice == "check_id";
        if controlled && self.desk.stage < 3 {
            return;
        }
        if self
            .actors
            .iter()
            .any(|a| a.duty == "crossing Security" && a.at()[1] < -4950)
        {
            return;
        }
        let next = (0..10)
            .filter(|&i| {
                !self.yard.crossed[i]
                    && self.actors[i].duty != "crossing Security"
                    && self.yard.release[i].is_some_and(|ready| ready <= now)
            })
            .min_by_key(|&i| self.yard.release[i]);
        let Some(i) = next else {
            return;
        };
        let actor = &mut self.actors[i];
        if matches!(actor.mind.room.as_str(), "conveyor" | "logistics") || actor.bed {
            // A retained operation at the bell starts from that contact the
            // next day. This worker may keep only the same task reservation.
            self.yard.crossed[i] = true;
            actor.duty = "resuming retained operation".into();
            self.event("admission.retained", json!({"actor_id":name(i)}));
            return;
        }
        actor.path = VecDeque::from([[9600, -6500], door("inspection"), gate, [gate[0], 1450]]);
        actor.duty = "crossing Security".into();
    }
    pub(super) fn at_receiver(&self, i: usize) -> bool {
        let a = &self.actors[i];
        a.path.is_empty()
            && self.receiver_free(i)
            && distance(a.at(), panel()) <= 170
            && a.facing[1] < -700
            && a.mind.room == "conveyor"
    }
    fn receiver_free(&self, i: usize) -> bool {
        self.actors
            .iter()
            .enumerate()
            .all(|(other, a)| other == i || distance(a.at(), panel()) >= 750)
    }
    fn approach_receiver(&mut self, i: usize) {
        if self.at_receiver(i) || !self.receiver_free(i) {
            return;
        }
        let a = &self.actors[i];
        if a.path.back() == Some(&panel()) {
            return;
        }
        if a.at() == panel() {
            self.actors[i].facing = [0, -1000];
        } else {
            let mut path = walk(a.at(), panel_approach(), false).unwrap_or_default();
            if !path.is_empty() {
                path.push(panel());
                self.actors[i].path = path.into();
                self.actors[i].duty = "walking to receiver".into();
            }
        }
    }
    fn leave_receiver(&mut self, i: usize) {
        self.move_body(i, mark("supervisor"), false);
        self.actors[i].duty = "rounds".into();
    }
    pub(super) fn try_call(&mut self) {
        if self.day != 2
            || self.security != Some(LIMEN)
            || !self.call.id.is_empty()
            || self.clean != 4
            || self.yard.crossed[LOU]
            || self.actors[MAX].mind.room != "logistics"
            || !self.units.get(2).is_some_and(|u| u.delivered)
        {
            return;
        }
        if !self.at_receiver(STILETTO) {
            return;
        }
        if self.actors[SAM].job.is_none()
            && self.actors[SAM].path.is_empty()
            && distance(self.actors[SAM].at(), PREP_REVIEW) > 180
        {
            self.move_body(SAM, PREP_REVIEW, false);
            return;
        }
        if self.actors[SAM].job.is_none() && !self.actors[SAM].path.is_empty() {
            return;
        }
        self.call.id = "d2.call.runner".into();
        self.call.caller = Some(STILETTO);
        self.call.stage = "ringing".into();
        self.event("call.ringing",json!({"call_id":self.call.id,"actor_id":"STILETTO","contact":true,
            "pressman":"max","pressman_room":"logistics","runner":"lou","runner_waiting":true,"clean_total":4}));
    }
    pub(super) fn advance_required_speech(&mut self) {
        self.presentation_tick += 1;
        self.expire_captions();
        self.deliver_speech();
    }
    pub(super) fn ring(&mut self, id: &str) {
        self.epoch += 1;
        self.call.id = id.into();
        self.call.stage = "waiting".into();
        self.call.caller = Some(LIMEN);
        self.event(
            "receiver.requested",
            json!({"call_id":id,"actor_id":"LIMEN","room":"conveyor"}),
        );
    }
    pub(super) fn order(
        &mut self,
        id: &str,
        kind: &str,
        post: &str,
        target: Option<usize>,
    ) -> Result<(), &'static str> {
        if !self.at_receiver(LIMEN) || self.conveyor() != Some(LIMEN) {
            return Err("Conveyor receiver contact ended");
        }
        if target.is_some_and(|i| self.actors[i].post == post || !self.yard.crossed[i]) {
            return Err("Worker or destination is no longer available");
        }
        self.epoch += 1;
        self.intervention = Some(Intervention {
            id: id.into(),
            kind: kind.into(),
            post: post.into(),
            target,
            stage: "accepted".into(),
            due: self.factory_tick + 12,
        });
        self.call.stage = "idle".into();
        self.event(
            "order.accepted",
            json!({"order_id":id,"order":kind,"post":post,"actor_id":target.map(name)}),
        );
        Ok(())
    }
    pub(super) fn moving_assignment(&self, i: usize) -> bool {
        self.intervention.as_ref().is_some_and(|o| {
            o.target == Some(i) && matches!(o.stage.as_str(), "safe release" | "reassignment walk")
        })
    }
    fn step_intervention(&mut self) {
        let Some(mut order) = self.intervention.take() else {
            return;
        };
        let i = LIMEN;
        let done = match order.stage.as_str() {
            "accepted" if self.factory_tick >= order.due => {
                if !self.at_receiver(i) {
                    self.event(
                        "order.blocked",
                        json!({"order_id":order.id,"reason":"Conveyor receiver contact ended"}),
                    );
                    true
                } else {
                    let dest = self.inspection_contact(&order.post);
                    if self.move_body(i, dest, false) {
                        self.actors[i].duty = "walking to inspect".into();
                        order.stage = "walking to post".into();
                    }
                    false
                }
            }
            "walking to post" if self.actors[i].path.is_empty() => {
                if distance(self.actors[i].at(), self.inspection_contact(&order.post)) > 250 {
                    true
                } else {
                    order.stage = "inspecting".into();
                    order.due = self.factory_tick + 36;
                    self.actors[i].duty = "inspecting".into();
                    false
                }
            }
            "inspecting" if self.factory_tick >= order.due => {
                self.event(
                    "post.inspected",
                    json!({"actor_id":"LIMEN","post":order.post,"order_id":order.id}),
                );
                if order.target.is_some() {
                    order.stage = "safe release".into();
                    false
                } else {
                    true
                }
            }
            "safe release" => {
                let worker = order.target.unwrap();
                if self.actors[worker].idle()
                    && !self
                        .units
                        .iter()
                        .any(|u| u.holder == Some(worker) || u.reserved == Some(worker))
                {
                    let dest = self.post_contact(&order.post, worker);
                    if self.move_body(worker, dest, false) {
                        self.actors[worker].duty = "walking to reassignment".into();
                        order.stage = "reassignment walk".into();
                        self.event(
                            "reassign.departed",
                            json!({"actor_id":name(worker),"post":order.post,"order_id":order.id}),
                        );
                    }
                }
                false
            }
            "reassignment walk" => {
                let i = order.target.unwrap();
                if self.actors[i].path.is_empty()
                    && distance(self.actors[i].at(), self.post_contact(&order.post, i)) <= 200
                {
                    self.actors[i].post = order.post.clone();
                    self.actors[i].duty = "available".into();
                    self.event(
                        "reassign.arrived",
                        json!({"actor_id":name(i),"post":order.post,"order_id":order.id}),
                    );
                    true
                } else {
                    false
                }
            }
            _ => false,
        };
        if done {
            self.actors[LIMEN].mind.conclude("floor");
            self.leave_receiver(LIMEN);
        } else {
            self.intervention = Some(order);
        }
    }
    fn inspection_contact(&self, post: &str) -> Point {
        match post {
            "intake" => [5950, 2860],
            "wash" => [4130, 11540],
            "drive" => [9840, 15050],
            _ => [10050, 5300],
        }
    }
    fn limen_rounds(&mut self) {
        if self.conveyor() != Some(LIMEN) {
            return;
        }
        if self.intervention.is_some() {
            self.step_intervention();
            return;
        }
        if self.call.stage == "connected" {
            return;
        }
        let sam = &self.actors[SAM];
        if self.yard.crossed[SAM] && !self.aliases.contains_key(ALIAS) {
            if distance(self.actors[LIMEN].at(), sam.at()) <= 2400
                && visible(self.actors[LIMEN].at(), sam.at())
            {
                self.aliases.insert(ALIAS.into(), SAM);
                let receipt =
                    json!({"actor_id":"sam","nickname":ALIAS,"day":self.day,"tick":self.tick});
                self.actors[LIMEN]
                    .mind
                    .believe("alias.sam", receipt, "sam", self.tick as i32);
                self.event(
                    "nickname.confirmed",
                    json!({"actor_id":"sam","nickname":ALIAS,"observer":"LIMEN"}),
                );
            } else if self.shift_tick % 60 == 0 && self.actors[LIMEN].mind.room == "conveyor" {
                let dest = sam.at();
                self.move_body(LIMEN, dest, false);
                self.actors[LIMEN].duty = "learning posts".into();
            }
        }
        if self.call.stage == "waiting" {
            if !self.aliases.contains_key(ALIAS) && self.shift_tick < 1400 {
                return;
            }
            self.approach_receiver(LIMEN);
            if self.at_receiver(LIMEN) {
                self.call.stage = "connected".into();
                self.event(
                    "call.connected",
                    json!({"call_id":self.call.id,"actor_id":"LIMEN","room":"conveyor"}),
                );
            }
            return;
        }
        if !self.autonomous_done
            && self.shift_tick >= 2800
            && self.shift_tick % 220 == 0
            && self.aliases.get(ALIAS) == Some(&SAM)
            && self.yard.crossed[SAM]
            && distance(self.actors[LIMEN].at(), self.inspection_contact("wash")) <= 300
            && (0..10).all(|i| !self.yard.crossed[i] || self.actors[i].post != "wash")
            && self
                .units
                .iter()
                .any(|u| u.miss && u.at == Place::Belt && visible(self.actors[LIMEN].at(), u.p))
        {
            let fact = "wash.vacant";
            let actor = &mut self.actors[LIMEN].mind;
            actor.believe(fact, json!(true), "LIMEN", self.tick as i32);
            let options = [
                Desire {
                    plan: "continue round",
                    goal: "observe the floor",
                    priority: 10,
                    evidence: vec![],
                },
                Desire {
                    plan: "cover wash",
                    goal: "restore the wash contact",
                    priority: 30,
                    evidence: vec![Evidence {
                        fact,
                        expected: json!(true),
                        source: Some("LIMEN"),
                    }],
                },
            ];
            if let Some(plan) = actor.consider("floor", &options) {
                actor.commit("floor", plan, self.tick as i32);
            }
            self.autonomous_done = true;
            let id = format!("d{}.round.reassign", self.day);
            self.intervention = Some(Intervention {
                id: id.clone(),
                kind: "reassign".into(),
                post: "wash".into(),
                target: Some(SAM),
                stage: "safe release".into(),
                due: self.factory_tick,
            });
            self.event("order.accepted",json!({"actor_id":"sam","source":"LIMEN","order":"reassign","post":"wash","order_id":id}));
            return;
        }
        if self.shift_tick % 440 == 0 && self.actors[LIMEN].mind.room == "conveyor" {
            let post = POSTS[(self.shift_tick as usize / 440) % POSTS.len()];
            self.move_body(LIMEN, self.inspection_contact(post), false);
            self.actors[LIMEN].duty = "rounds".into();
        }
    }
    pub(super) fn request_speed(&mut self, speed: &str, id: &str) {
        self.epoch += 1;
        let start = id == "opening-drive";
        self.drive.requested = if speed == "high" {
            Speed::High
        } else {
            Speed::Medium
        };
        self.drive.stage = OrderStage::Pending;
        self.drive.due = if start {
            100
        } else {
            (self.shift_tick / self.tuning.pass_ticks + 1) * self.tuning.pass_ticks
        };
        self.drive.id = id.into();
        self.event(
            "drive.requested",
            json!({"speed":self.drive.requested,"order_id":self.drive.id}),
        );
    }
    fn drive_order(&mut self) {
        let Some(supervisor) = self.conveyor() else {
            return;
        };
        let dest = self.post_contact("drive", 0);
        match self.drive.stage {
            OrderStage::Pending
                if self.shift_tick >= self.drive.due + 3 * self.tuning.pass_ticks =>
            {
                self.drive.stage = OrderStage::Failed;
                self.event(
                    "drive.order_blocked",
                    json!({"order_id":self.drive.id,"reason":"receiver unavailable"}),
                );
            }
            OrderStage::Pending if self.shift_tick >= self.drive.due => {
                if self.call.stage == "connected" && supervisor == LIMEN {
                    // A connected LIMEN can carry the next Medium order after the current contact.
                    self.drive.due = self.shift_tick + 20;
                } else if self.actors[supervisor].mind.room == "conveyor" {
                    self.approach_receiver(supervisor);
                    if self.at_receiver(supervisor) {
                        self.drive.stage = OrderStage::AtReceiver;
                        self.drive.due = self.shift_tick + 28;
                        self.event(
                            "drive.receiver_contact",
                            json!({"actor_id":name(supervisor),"order_id":self.drive.id}),
                        );
                    }
                }
            }
            OrderStage::AtReceiver if self.shift_tick >= self.drive.due => {
                if !self.at_receiver(supervisor)
                    || self.drive.requested == Speed::High && supervisor != STILETTO
                {
                    self.drive.stage = OrderStage::Failed;
                } else {
                    self.drive.stage = OrderStage::Walking;
                    self.drive.due = self.shift_tick + 900;
                    if !(self.day == 2
                        && self.clean == 4
                        && self.call.ruling.is_empty()
                        && supervisor == STILETTO)
                    {
                        self.leave_receiver(supervisor);
                    }
                    self.event(
                        "drive.order_delivered",
                        json!({"actor_id":name(supervisor),"order_id":self.drive.id}),
                    );
                }
            }
            OrderStage::Walking => {
                if self.shift_tick >= self.drive.due {
                    self.drive.stage = OrderStage::Failed;
                    self.event(
                        "drive.order_blocked",
                        json!({"order_id":self.drive.id,"reason":"kit unavailable at drive"}),
                    );
                } else if self.yard.crossed[KIT]
                    && self.actors[KIT].post == "drive"
                    && self.actors[KIT].job.is_none()
                {
                    if self.actors[KIT].idle() && distance(self.actors[KIT].at(), dest) <= 100 {
                        self.drive.stage = OrderStage::Switching;
                        self.drive.due = self.shift_tick + self.tuning.switch_ticks;
                        self.actors[KIT].duty = "switching drive".into();
                        self.event(
                            "drive.switching",
                            json!({"actor_id":"kit","order_id":self.drive.id}),
                        );
                    } else if self.actors[KIT].path.is_empty() {
                        self.move_body(KIT, dest, false);
                    }
                }
            }
            OrderStage::Switching if self.shift_tick >= self.drive.due => {
                if self.yard.crossed[KIT]
                    && self.actors[KIT].post == "drive"
                    && distance(self.actors[KIT].at(), dest) <= 100
                    && self.actors[KIT].path.is_empty()
                {
                    self.drive.actual = self.drive.requested;
                    self.drive.stage = OrderStage::Applied;
                    self.actors[KIT].duty = "at the treadle control".into();
                    self.event("drive.switched",json!({"actor_id":"kit","speed":self.drive.actual,"order_id":self.drive.id}));
                } else {
                    self.drive.stage = OrderStage::Failed;
                }
            }
            _ => {}
        }
    }
    fn reader_and_check(&mut self, morning: bool) {
        let contact = [10100, -5900];
        if self.actors[STILETTO].at() != contact
            || !self.actors[STILETTO].path.is_empty()
            || distance(self.actors[LIMEN].at(), desk("limen")) > 350
            || distance(self.actors[ED].at(), ED_DESK) > 400
            || self.desk.choice != "check_id"
            || !self.yard.retention
            || self.security != Some(LIMEN)
        {
            return;
        }
        let clock = if morning {
            self.shift_tick
        } else {
            self.checkout_tick
        };
        if morning && self.yard.reader_ready.is_none() {
            let actor = &mut self.actors[ED].mind;
            let remembered = actor
                .beliefs
                .get(PRECEDENT)
                .filter(|b| b.value["day"] == self.day - 1);
            let alternatives = [
                Desire {
                    plan: "ordinary desk duties",
                    goal: "keep the queue ordered",
                    priority: 10,
                    evidence: vec![],
                },
                Desire {
                    plan: "prepare reader",
                    goal: "apply witnessed procedure",
                    priority: 50,
                    evidence: vec![Evidence {
                        fact: PRECEDENT,
                        expected: remembered.map_or(Value::Null, |b| b.value.clone()),
                        source: Some("LIMEN"),
                    }],
                },
            ];
            // The memory must be recent and the supervisor must be in front of
            // the retained desk. The legal check is independent of the witness.
            let choices = if remembered.is_some() {
                &alternatives[..]
            } else {
                &alternatives[..1]
            };
            if let Some(intention) = actor.consider("desk", choices) {
                actor.commit("desk", intention, self.tick as i32);
            }
            if clock >= DIRECTION_AT && self.yard.reader_direction.is_none() {
                self.yard.reader_direction = Some(self.tick);
                self.event("reader.directed", json!({"actor_id":"LIMEN"}));
            }
            if self.actors[ED]
                .mind
                .commitments
                .get("desk")
                .is_some_and(|c| c.plan == "prepare reader")
                || self.yard.reader_direction.is_some()
            {
                self.yard.reader_ready = Some(self.tick);
                self.event("reader.ready", json!({"actor_id":"ed","phase":"morning"}));
            } else {
                return;
            }
        } else if !morning && self.desk.stage == 0 {
            self.event("reader.ready", json!({"actor_id":"ed","phase":"checkout"}));
        }
        if morning && self.yard.reader_direction.is_none() && clock >= DIRECTION_AT {
            self.yard.reader_direction = Some(self.tick);
            self.event("reader.directed", json!({"actor_id":"LIMEN"}));
        }
        match self.desk.stage {
            0 if self.desk.holder == STILETTO => {
                self.desk.stage = 1;
                self.desk.due = clock + 16;
                self.desk.holder = LIMEN;
                self.event(
                    "card.transferred",
                    json!({"subject_id":"STILETTO","holder_id":"LIMEN"}),
                );
            }
            1 if clock >= self.desk.due && self.desk.holder == LIMEN => {
                self.desk.checked = true;
                self.desk.stage = 2;
                self.desk.due = clock + 16;
                self.event("card.checked",json!({"subject_id":"STILETTO","checker_id":"LIMEN","phase":if morning {"morning"} else {"checkout"}}));
                if !morning
                    && !self.perception.ed_occluded
                    && visible(self.actors[ED].at(), contact)
                {
                    self.actors[ED].mind.believe(
                        PRECEDENT,
                        json!({"day":self.day,"tick":self.tick,
                        "subject":"STILETTO","perceived":"recognized supervisor presented ID"}),
                        "LIMEN",
                        self.tick as i32,
                    );
                }
            }
            2 if clock >= self.desk.due && self.desk.holder == LIMEN => {
                self.desk.holder = STILETTO;
                self.desk.stage = 3;
                self.event(
                    "card.returned",
                    json!({"subject_id":"STILETTO","holder_id":"STILETTO"}),
                );
                self.actors[ED].mind.conclude("desk");
                if morning {
                    let gate = door("forgeGate");
                    self.actors[STILETTO].path = VecDeque::from([
                        door("inspection"),
                        gate,
                        [gate[0], 1500],
                        mark("supervisor"),
                    ]);
                }
            }
            _ => {}
        }
    }
    fn sam_remembered_check(&mut self) {
        if self.day != 3 || !self.yard.crossed[SAM] || self.actors[SAM].job.is_some() {
            return;
        }
        if let Some(until) = self.sam_check {
            if until == 0 {
                return;
            }
            if self.shift_tick >= until && self.actors[SAM].path.is_empty() {
                self.actors[SAM].mind.conclude("body");
                self.sam_check = Some(0);
                self.event(
                    "crew.checked",
                    json!({"actor_id":"sam","opportunity":"incoming crew"}),
                );
            }
            return;
        }
        if !self.actors[SAM].path.is_empty() {
            return;
        }
        let actor = &mut self.actors[SAM].mind;
        let receipt = actor.beliefs.get(RUNNER).filter(|b| b.value["day"] == 2);
        let desires = [
            Desire {
                plan: "resume prep",
                goal: "prepare a tray",
                priority: 10,
                evidence: vec![],
            },
            Desire {
                plan: "check incoming crew",
                goal: "see who arrived today",
                priority: 30,
                evidence: vec![Evidence {
                    fact: RUNNER,
                    expected: receipt.map_or(Value::Null, |b| b.value.clone()),
                    source: Some("STILETTO"),
                }],
            },
        ];
        let choices = if receipt.is_some() {
            &desires[..]
        } else {
            &desires[..1]
        };
        let choice = actor.consider("body", choices).unwrap();
        actor.commit("body", choice, self.tick as i32);
        if choice.plan == "check incoming crew" && self.move_body(SAM, [8750, 1650], false) {
            self.sam_check = Some(self.shift_tick + 100);
            self.actors[SAM].duty = "checking incoming crew".into();
            self.event("crew.check_started", json!({"actor_id":"sam"}));
        } else {
            self.sam_check = Some(0);
        }
    }
    pub(super) fn step_personnel(&mut self) {
        self.walk_bodies();
        for i in 0..10 {
            if self.yard.crossed[i]
                && self.actors[i].idle()
                && self.actors[i].next_post.is_some()
                && self.shift_tick % 20 == 0
            {
                self.complete_retained_job(i);
            }
        }
        if self.day == 3
            && self.security == Some(LIMEN)
            && self.yard.retention
            && self.desk.choice == "check_id"
        {
            if self.desk.stage < 3 {
                self.reader_and_check(true);
            }
            if self.shift_tick >= DIRECTION_AT
                && self.yard.reader_direction.is_none()
                && distance(self.actors[ED].at(), ED_DESK) <= 400
                && distance(self.actors[LIMEN].at(), desk("limen")) <= 350
            {
                self.yard.reader_direction = Some(self.tick);
                self.event("reader.directed", json!({"actor_id":"LIMEN"}));
            }
        }
        self.release();
        self.sam_remembered_check();
        self.limen_rounds();
        self.drive_order();
        if self.speech.pending() {
            self.deliver_speech();
        }
        if self.day == 2
            && self.security == Some(LIMEN)
            && self.call.id.is_empty()
            && self.clean == 4
        {
            self.approach_receiver(STILETTO);
        }
    }
    pub(super) fn complete_retained_job(&mut self, i: usize) -> bool {
        let Some(next) = self.actors[i].next_post.take() else {
            return false;
        };
        let dest = if next == "security" {
            if i == ED {
                ED_DESK
            } else {
                GUS_DESK
            }
        } else {
            self.post_contact(&next, i)
        };
        if self.move_body(i, dest, false) {
            self.actors[i].post = next;
            self.actors[i].duty = "taking morning post".into();
            self.event(
                "posting.retained_job_complete",
                json!({"actor_id":name(i),"post":self.actors[i].post}),
            );
        } else {
            self.actors[i].next_post = Some(next);
        }
        true
    }
    pub(super) fn step_checkout(&mut self) {
        let time = self.checkout_tick;
        let gate = door("forgeGate");
        let inside = [gate[0], 950];
        let register = [10100, -5900];
        if time == 1 && self.yard.retention {
            let a = self.actors[STILETTO].at();
            if let Some(mut path) = walk(a, inside, false) {
                path.extend([gate, door("inspection"), register]);
                self.actors[STILETTO].path = path.into();
                self.actors[STILETTO].duty = "walking to checkout".into();
            }
        }
        if time == 1 {
            for i in 0..10 {
                if self.actors[i].job.is_none()
                    && !self.actors[i].bed
                    && self.actors[i].mind.room == "conveyor"
                    && self.actors[i].post != "security"
                {
                    let a = self.actors[i].at();
                    if let Some(mut path) = walk(a, inside, false) {
                        path.extend([
                            gate,
                            door("inspection"),
                            [
                                QUEUE[0] - (i % 4) as i32 * 780,
                                QUEUE[1] - (i / 4) as i32 * 720,
                            ],
                        ]);
                        self.actors[i].path = path.into();
                        self.actors[i].duty = "walking out".into();
                    }
                }
            }
        }
        // Only free walk-out hands and the checkout subject can advance. A
        // worker holding a production reservation keeps the original route.
        for i in 0..12 {
            if !matches!(
                self.actors[i].duty.as_str(),
                "walking out" | "walking to checkout"
            ) {
                continue;
            }
            let a = &mut self.actors[i];
            if let Some(&goal) = a.path.front() {
                a.travel(towards(a.at(), goal, 78));
                if a.at() == goal {
                    a.path.pop_front();
                }
            }
        }
        let walkers = (0..10)
            .filter(|&i| self.actors[i].duty == "walking out")
            .collect::<Vec<_>>();
        if walkers.iter().enumerate().any(|(j, &i)| {
            walkers[j + 1..]
                .iter()
                .any(|&other| floor::hearing(self.actors[i].at(), self.actors[other].at(), false))
        }) {
            self.speech.open(speech::Opening::WalkOut, self.tick + 140);
        }
        self.tick_gate(false);
        self.reader_and_check(false);
        if self.yard.retention
            && self.desk.choice == "recognize"
            && self.desk.stage == 0
            && self.actors[STILETTO].at() == register
        {
            self.desk.stage = 3;
            self.event(
                "card.recognized",
                json!({"subject_id":"STILETTO","checker_id":"LIMEN"}),
            );
        }
        let checked_out = !self.yard.retention || self.desk.stage == 3;
        if checked_out && time >= 120 || time >= 900 {
            self.checkout_done = true;
            if !checked_out {
                self.event(
                    "checkout.contact_blocked",
                    json!({"subject_id":"STILETTO","card_holder":name(self.desk.holder)}),
                );
            }
            self.event(
                "checkout.closed",
                json!({"card_holder":name(self.desk.holder),"checked":self.desk.checked}),
            );
        }
    }
}
fn scrambled(seed: u32, day: u8, i: usize) -> &'static str {
    // A keyed rotation preserves capacity while keeping appointment draws independent of orders.
    let draw =
        seed.wrapping_mul(0x9e37_79b9).rotate_left(11) ^ u32::from(day).wrapping_mul(0x85eb_ca6b);
    if i == KIT {
        return "drive";
    }
    let offset = ((draw % 9 + 1) % 9) as usize;
    let slot = (i - usize::from(i > KIT) + offset) % 9;
    [
        "intake", "press", "intake", "wash", "intake", "press", "intake", "wash", "intake",
    ][slot]
}
