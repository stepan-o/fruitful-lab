use super::*;
use crate::world::{distance, towards};

#[derive(Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub(super) enum Task {
    Unload,
    OpeningUnload,
    Prep,
    Feed,
    WashGrip,
    WashReturn,
    Ship,
}
#[derive(Clone, Serialize, Deserialize)]
pub(super) struct Job {
    task: Task,
    unit: usize,
    slot: usize,
    stage: u8,
    due: u32,
    pub(super) destination: Point,
}
impl Job {
    fn new(task: Task, unit: usize, slot: usize, destination: Point) -> Self {
        Self {
            task,
            unit,
            slot,
            stage: 0,
            due: 0,
            destination,
        }
    }
}
const TRAY_GAP: i32 = 1020;

impl Episode {
    pub(super) fn dispatch(&mut self, opening: bool) {
        self.truck_count += 1;
        let id = self.truck_count;
        let clock = self.factory_tick;
        for slot in 0..4 {
            let mut unit = Unit::new(self.units.len() + 1, id, slot);
            if !opening {
                let key = self.seed
                    ^ (self.day as u32).wrapping_mul(0x9e37_79b9)
                    ^ self.shift_tick.rotate_left(13)
                    ^ (slot as u32).wrapping_mul(0x85eb_ca6b);
                let keyed = key.wrapping_mul(0x27d4_eb2d);
                unit.raw_fault = (keyed ^ (keyed >> 17)) % 17 == 0;
            }
            self.units.push(unit);
        }
        self.truck = Some(Truck {
            id,
            phase: Gate::Approaching,
            started: clock,
            due: clock + 47,
            offset: -9050,
        });
        self.event(
            "truck.dispatched",
            json!({"truck_id":format!("truck-{id}"),"load":4,"opening":opening}),
        );
    }
    pub(super) fn tick_gate(&mut self, opening: bool) {
        let Some(truck) = self.truck.as_mut() else {
            return;
        };
        let now = self.factory_tick;
        let id = truck.id;
        let duration = truck.due.saturating_sub(truck.started).max(1) as i32;
        let elapsed = (now.saturating_sub(truck.started) as i32).min(duration);
        match truck.phase {
            Gate::Approaching if now >= truck.due => {
                truck.phase = Gate::Docked;
                truck.offset = 0;
                self.event("truck.docked",json!({"truck_id":format!("truck-{id}"),"presentation_tick":self.presentation_tick}));
            }
            Gate::Approaching => truck.offset = -9050 * (duration - elapsed) / duration,
            Gate::Departing if now >= truck.due => {
                self.truck = None;
                self.event(
                    "truck.gate_clear",
                    json!({"truck_id":format!("truck-{id}")}),
                );
            }
            Gate::Departing => truck.offset = -9050 * elapsed / duration,
            Gate::Docked
                if self.units.iter().all(|u| u.at != Place::Truck)
                    && self.actors.iter().all(|a| {
                        !a.bed
                            && !a.job.as_ref().is_some_and(|j| {
                                matches!(j.task, Task::Unload | Task::OpeningUnload)
                            })
                    }) =>
            {
                truck.phase = Gate::Departing;
                truck.started = now;
                truck.due = now + 64;
                self.event("truck.departed",json!({"truck_id":format!("truck-{id}"),"checkout":self.phase==Phase::Checkout,"opening":opening}));
            }
            _ => {}
        }
    }
    fn slot_taken(&self, at: Place, slot: usize) -> bool {
        self.units
            .iter()
            .any(|u| u.at == at && u.slot == Some(slot))
    }
    fn job_slot_taken(&self, task: Task, slot: usize) -> bool {
        self.actors.iter().any(|p| {
            p.job
                .as_ref()
                .is_some_and(|j| j.task == task && j.slot == slot)
        })
    }
    fn spare_shelf(&self) -> Option<usize> {
        // Prefer a free bottom before stacking a second tray. A bottom that is
        // reserved for pickup cannot receive a top tray.
        [0, 2, 4, 6, 1, 3, 5, 7].into_iter().find(|&i| {
            let booked =
                self.job_slot_taken(Task::Unload, i) || self.job_slot_taken(Task::OpeningUnload, i);
            !self.slot_taken(Place::Intake, i)
                && !booked
                && (i % 2 == 0
                    || self.units.iter().any(|u| {
                        u.at == Place::Intake && u.slot == Some(i - 1) && u.reserved.is_none()
                    }))
        })
    }
    fn spare_wash(&self) -> Option<usize> {
        (0..3)
            .find(|&i| !self.slot_taken(Place::Wash, i) && !self.job_slot_taken(Task::WashGrip, i))
    }
    fn spare_ready(&self) -> Option<usize> {
        (0..2).find(|&i| !self.slot_taken(Place::Ready, i))
    }
    fn spare_output(&self) -> Option<usize> {
        (0..3).find(|&i| !self.slot_taken(Place::Output, i))
    }
    fn carry(&mut self, worker: usize, unit: usize) {
        let at = self.actors[worker].at();
        self.units[unit].grip(worker, at);
        self.event(
            "item.gripped",
            json!({"actor_id":name(worker),"item_id":self.units[unit].id}),
        );
    }
    fn set_down(&mut self, worker: usize, unit: usize, place: Place, slot: usize, p: Point) {
        self.units[unit].place(place, Some(slot), p);
        self.units[unit].reserved = None;
        self.event("item.placed",json!({"actor_id":name(worker),"item_id":self.units[unit].id,"location":place,"slot":slot}));
    }
    fn top_stock(&self) -> Option<usize> {
        self.units.iter().position(|u| {
            u.at == Place::Intake
                && u.reserved.is_none()
                && u.slot.is_some_and(|i| {
                    i % 2 == 1
                        || !self.slot_taken(Place::Intake, i + 1)
                            && !self.job_slot_taken(Task::Unload, i + 1)
                })
        })
    }
    fn next_aboard(&self) -> Option<usize> {
        self.units
            .iter()
            .position(|u| u.at == Place::Truck && u.reserved.is_none())
    }
    pub(super) fn move_body(&mut self, i: usize, dest: Point, loaded: bool) -> bool {
        let p = self.actors[i].at();
        if p == dest {
            return true;
        }
        let Some(path) = walk(p, dest, loaded) else {
            return false;
        };
        self.actors[i].path = path.into();
        true
    }
    pub(super) fn walk_bodies(&mut self) {
        for (i, actor) in self.actors.iter_mut().enumerate() {
            let Some(&goal) = actor.path.front() else {
                continue;
            };
            let loaded = self.units.iter().any(|u| u.holder == Some(i));
            let stride = if loaded { 62 } else { 78 };
            actor.travel(towards(actor.at(), goal, stride));
            if actor.at() == goal {
                actor.path.pop_front();
            }
        }
    }
    fn begin(&mut self, i: usize, job: Job) -> bool {
        if !self.move_body(i, job.destination, false) {
            return false;
        }
        self.units[job.unit].reserved = Some(i);
        self.actors[i].duty = match job.task {
            Task::Unload | Task::OpeningUnload => "unloading",
            Task::Prep => "preparing",
            Task::Feed => "feeding the lip",
            Task::WashGrip => "catching a dirty tray",
            Task::WashReturn => "returning a clean tray",
            Task::Ship => "carrying to Logistics",
        }
        .into();
        self.actors[i].job = Some(job);
        true
    }
    pub(super) fn reserve_opening_unload(&mut self, i: usize) {
        let (Some(unit), Some(slot)) = (self.next_aboard(), self.spare_shelf()) else {
            return;
        };
        let mut job = Job::new(Task::OpeningUnload, unit, slot, contact("clearTruck", 0));
        let now = self.factory_tick;
        job.due = now + if i == 2 { 126 } else { 156 };
        self.actors[i].job = Some(job);
        self.actors[i].duty = "unloading".into();
        self.units[unit].reserved = Some(i);
        self.event(
            "unload.reserved",
            json!({"actor_id":name(i),"item_id":self.units[unit].id,"slot":slot}),
        );
    }
    pub(super) fn advance_unloads(&mut self, opening: bool) {
        if !opening {
            return;
        }
        for i in [8, SAM, 2] {
            let Some(mut j) = self.actors[i].job.take() else {
                continue;
            };
            if j.task != Task::OpeningUnload {
                self.actors[i].job = Some(j);
                continue;
            }
            let now = self.factory_tick;
            let bed = contact(
                "bed",
                self.units[j.unit]
                    .slot
                    .unwrap_or((self.units[j.unit].id - 1) % 4),
            );
            match j.stage {
                0 if now >= j.due => {
                    self.actors[i].place(bed);
                    self.actors[i].bed = true;
                    self.carry(i, j.unit);
                    j.stage = 1;
                    j.due = now + if i == 2 { 162 } else { 145 };
                }
                0 => {
                    let goal = if j.due - now > 45 {
                        contact("clearTruck", 0)
                    } else {
                        bed
                    };
                    let p = self.actors[i].at();
                    self.actors[i].travel(towards(p, goal, 100));
                }
                1 if now >= j.due => {
                    let shelf = seat("intake", j.slot);
                    self.actors[i].place([shelf[0], shelf[1] - 850]);
                    self.actors[i].bed = false;
                    self.set_down(i, j.unit, Place::Intake, j.slot, shelf);
                    continue;
                }
                1 => {
                    let shelf = seat("intake", j.slot);
                    let p = self.actors[i].at();
                    let goal = if p[0] < 500 {
                        [550, 3667]
                    } else {
                        [shelf[0], shelf[1] - 850]
                    };
                    self.actors[i].travel(towards(p, goal, 62));
                    if self.actors[i].bed && self.actors[i].at()[0] > 500 {
                        self.actors[i].bed = false;
                        self.event("truck.egress", json!({"actor_id":name(i)}));
                    }
                }
                _ => {}
            }
            self.actors[i].job = Some(j);
        }
    }
    fn staffed(&self, post: &str) -> impl Iterator<Item = usize> + '_ {
        let post = post.to_owned();
        (0..10).filter(move |&i| self.yard.crossed[i] && self.actors[i].post == post)
    }
    fn working_hands(&self, post: &str) -> Vec<usize> {
        self.staffed(post)
            .filter(|&i| {
                self.actors[i].idle()
                    && !self.moving_assignment(i)
                    && self.actors[i].next_post.is_none()
                    && !(i == SAM && self.sam_check.is_some_and(|t| t > 0))
            })
            .collect()
    }
    pub(super) fn post_contact(&self, post: &str, index: usize) -> Point {
        match post {
            "wash" => contact("wash", 0),
            "drive" => contact("drive", 0),
            "press" => contact("press", 0),
            _ => contact("prep", index % 2),
        }
    }
    fn prepare_intake(&mut self) {
        let lead_opening =
            self.day == 2 && self.security == Some(LIMEN) && self.call.ruling.is_empty();
        for i in self.working_hands("intake") {
            if lead_opening && self.clean >= 4 {
                continue;
            }
            if lead_opening
                && self
                    .units
                    .get(3)
                    .is_some_and(|u| u.at == Place::Intake && u.reserved.is_none())
            {
                self.try_prep(i, 3);
                continue;
            }
            let unloaders = self
                .actors
                .iter()
                .filter(|a| a.job.as_ref().is_some_and(|j| j.task == Task::Unload))
                .count();
            if unloaders < 2 && self.truck.as_ref().is_some_and(|t| t.phase == Gate::Docked) {
                if let (Some(unit), Some(slot)) = (self.next_aboard(), self.spare_shelf()) {
                    if self.begin(
                        i,
                        Job::new(Task::Unload, unit, slot, contact("clearTruck", 0)),
                    ) {
                        self.event(
                            "unload.reserved",
                            json!({"actor_id":name(i),"item_id":self.units[unit].id,"slot":slot}),
                        );
                        continue;
                    }
                }
            }
            if !self
                .actors
                .iter()
                .any(|a| a.job.as_ref().is_some_and(|j| j.task == Task::Feed))
            {
                if let Some(unit) = self.units.iter().position(|u| {
                    u.at == Place::Ready && u.reserved.is_none() && (!lead_opening || u.id == 4)
                }) {
                    let slot = self.units[unit].slot.unwrap();
                    if self.begin(i, Job::new(Task::Feed, unit, slot, contact("ready", slot))) {
                        continue;
                    }
                }
            }
            if !lead_opening {
                if let Some(unit) = self.top_stock() {
                    self.try_prep(i, unit);
                }
            }
        }
    }
    fn try_prep(&mut self, i: usize, unit: usize) {
        let Some(shelf) = self.units[unit].slot else {
            return;
        };
        if shelf % 2 == 0 && self.slot_taken(Place::Intake, shelf + 1) {
            return;
        }
        if let Some(slot) = (0..2)
            .find(|&s| !self.slot_taken(Place::Prep, s) && !self.job_slot_taken(Task::Prep, s))
        {
            let dest = shelf_foot(shelf);
            self.begin(i, Job::new(Task::Prep, unit, slot, dest));
        }
    }
    fn prepare_wash(&mut self) {
        for i in self.working_hands("wash") {
            let wet = self
                .units
                .iter()
                .position(|u| u.at == Place::Wash && u.clean && u.reserved.is_none());
            let dirty = self.units.iter().position(|u| {
                u.at == Place::Belt
                    && !u.clean
                    && !u.miss
                    && u.reserved.is_none()
                    && (belt_mark("dirty") - 1200..=belt_mark("dirtyLast")).contains(&u.belt_mm)
            });
            // A tray in reach competes with a completed bath. A dry return waits
            // if the outgoing rollers are still occupied.
            if let (Some(unit), Some(slot)) = (dirty, self.spare_wash()) {
                if self.begin(i, Job::new(Task::WashGrip, unit, slot, contact("wash", 0))) {
                    continue;
                }
            }
            if let Some(unit) = wet {
                let slot = self.units[unit].slot.unwrap();
                self.begin(
                    i,
                    Job::new(Task::WashReturn, unit, slot, contact("washBays", slot)),
                );
            }
        }
    }
    fn prepare_shipping(&mut self) {
        if self.day == 2 && self.security == Some(LIMEN) && self.call.ruling.is_empty() {
            if self.clean == 4 && self.actors[MAX].idle() && self.yard.crossed[MAX] {
                if let Some(i) = self
                    .units
                    .iter()
                    .position(|u| u.id == 3 && u.at == Place::Output && u.reserved.is_none())
                {
                    let slot = self.units[i].slot.unwrap();
                    self.begin(MAX, Job::new(Task::Ship, i, slot, contact("output", slot)));
                }
            }
            return;
        }
        for i in self.working_hands("press") {
            if self.units.iter().any(|u| u.at == Place::Press)
                && self.staffed("press").count() == 1
                && self.spare_output().is_some()
            {
                continue;
            }
            let Some(unit) = self
                .units
                .iter()
                .position(|u| u.at == Place::Output && !u.delivered && u.reserved.is_none())
            else {
                break;
            };
            let slot = self.units[unit].slot.unwrap();
            self.begin(i, Job::new(Task::Ship, unit, slot, contact("output", slot)));
        }
    }
    fn belt_open(&self, at: i32) -> bool {
        self.units
            .iter()
            .all(|u| u.at != Place::Belt || (u.belt_mm - at).abs() >= TRAY_GAP)
    }
    fn feed(&mut self, i: usize, j: &Job, at: i32) {
        self.set_down(i, j.unit, Place::Belt, 0, belt_position(at));
        let u = &mut self.units[j.unit];
        u.slot = None;
        u.belt_mm = at;
        u.miss = false;
        let evidence = json!({"item_id":u.id,"actor_id":name(i),"clean":u.clean});
        self.event("belt.loaded", evidence);
    }
    fn job_next(&mut self, i: usize, j: &mut Job, dest: Point, loaded: bool) -> bool {
        let authored = match (j.task, j.stage) {
            (Task::Prep, 0) => Some(if j.slot == 0 {
                "waiting to Prep A"
            } else {
                "waiting to Prep B"
            }),
            (Task::Prep, 2) => Some(if self.units[j.unit].slot == Some(0) {
                "Prep A to ready"
            } else {
                "Prep B to ready"
            }),
            (Task::Feed, 0) => Some("ready to rollers"),
            (Task::WashGrip, 0) => Some("dirty pickup to Wash"),
            (Task::WashReturn, 0) => Some("Wash to clean re-entry"),
            _ => None,
        };
        let along = authored.and_then(|key| {
            let path = route(key);
            let first = *path.first()?;
            let last = *path.last()?;
            let from = self.actors[i].at();
            if distance(from, first) > 1800 || distance(last, dest) > 1800 {
                return None;
            }
            let mut approach = walk(from, first, loaded)?;
            let exit = walk(last, dest, loaded)?;
            approach.extend(path.into_iter().skip(1));
            if last != dest {
                approach.extend(exit);
            }
            Some(approach)
        });
        if let Some(path) = along {
            self.actors[i].path = path.into();
        } else if !self.move_body(i, dest, loaded) {
            return false;
        }
        j.destination = dest;
        j.stage += 1;
        true
    }
    fn finish_jobs(&mut self) {
        for i in 0..10 {
            if !self.yard.crossed[i] || !self.actors[i].path.is_empty() {
                continue;
            }
            let Some(mut j) = self.actors[i].job.take() else {
                continue;
            };
            if self.actors[i].at() != j.destination {
                self.move_body(i, j.destination, self.units[j.unit].holder == Some(i));
                self.actors[i].job = Some(j);
                continue;
            }
            let keep = match j.task {
                Task::Unload => self.unload_step(i, &mut j),
                Task::Prep => self.prep_step(i, &mut j),
                Task::Feed => self.feed_step(i, &mut j),
                Task::WashGrip | Task::WashReturn => self.wash_step(i, &mut j),
                Task::Ship => self.ship_step(i, &mut j),
                Task::OpeningUnload => false,
            };
            if keep {
                self.actors[i].job = Some(j);
            } else {
                self.units[j.unit].reserved = None;
                self.actors[i].duty = "available".into();
                if self.complete_retained_job(i) {
                    continue;
                }
                let post = self.actors[i].post.clone();
                if post == "press"
                    && !(self.day == 2
                        && self.call.ruling.is_empty()
                        && self.clean == 4
                        && i == MAX)
                {
                    self.move_body(i, self.post_contact("press", 0), false);
                }
            }
        }
    }
    fn unload_step(&mut self, i: usize, j: &mut Job) -> bool {
        match j.stage {
            0 => {
                if !self.truck.as_ref().is_some_and(|t| t.phase == Gate::Docked)
                    || self.units[j.unit].at != Place::Truck
                {
                    return false;
                }
                let bed = contact("bed", self.units[j.unit].slot.unwrap());
                self.actors[i].path = VecDeque::from([bed]);
                j.destination = bed;
                j.stage = 1;
                true
            }
            1 if j.due == 0 => {
                self.actors[i].bed = true;
                j.due = self.factory_tick + 24;
                self.event(
                    "truck.boarded",
                    json!({"actor_id":name(i),"item_id":self.units[j.unit].id}),
                );
                true
            }
            1 if self.factory_tick >= j.due => {
                if self.units[j.unit].at != Place::Truck
                    || !self.truck.as_ref().is_some_and(|t| t.phase == Gate::Docked)
                {
                    return false;
                }
                self.carry(i, j.unit);
                let egress = contact("clearTruck", 0);
                self.actors[i].path = VecDeque::from([egress]);
                j.destination = egress;
                j.stage = 2;
                true
            }
            2 => {
                self.actors[i].bed = false;
                self.event(
                    "truck.egress",
                    json!({"actor_id":name(i),"item_id":self.units[j.unit].id}),
                );
                self.job_next(i, j, shelf_foot(j.slot), true);
                true
            }
            3 if !self.slot_taken(Place::Intake, j.slot)
                && self.units[j.unit].holder == Some(i) =>
            {
                self.set_down(i, j.unit, Place::Intake, j.slot, seat("intake", j.slot));
                false
            }
            _ => true,
        }
    }
    fn prep_step(&mut self, i: usize, j: &mut Job) -> bool {
        match j.stage {
            0 => {
                if self.units[j.unit].at != Place::Intake {
                    return false;
                }
                if self.job_next(i, j, contact("prep", j.slot), true) {
                    self.carry(i, j.unit);
                }
                true
            }
            1 if self.units[j.unit].holder == Some(i) => {
                self.set_down(i, j.unit, Place::Prep, j.slot, seat("prep", j.slot));
                self.units[j.unit].progress = 0;
                self.event(
                    "prep.started",
                    json!({"actor_id":name(i),"item_id":self.units[j.unit].id,"slot":j.slot}),
                );
                j.stage = 2;
                true
            }
            2 => {
                self.units[j.unit].progress =
                    (self.units[j.unit].progress + 1).min(self.tuning.prep_ticks);
                if self.units[j.unit].progress == self.tuning.prep_ticks {
                    if self.units[j.unit].raw_fault {
                        self.scrap_unit(j.unit, "intake-fault");
                        return false;
                    }
                    if let Some(slot) = self.spare_ready() {
                        if self.job_next(i, j, contact("readyPut", slot), true) {
                            self.carry(i, j.unit);
                            j.slot = slot;
                        }
                    }
                }
                true
            }
            3 if !self.slot_taken(Place::Ready, j.slot) => {
                self.set_down(i, j.unit, Place::Ready, j.slot, seat("ready", j.slot));
                false
            }
            3 if self.spare_ready().is_some() => {
                let slot = self.spare_ready().unwrap();
                if self.move_body(i, contact("readyPut", slot), true) {
                    j.destination = contact("readyPut", slot);
                    j.slot = slot;
                }
                true
            }
            _ => true,
        }
    }
    fn feed_step(&mut self, i: usize, j: &mut Job) -> bool {
        match j.stage {
            0 => {
                if self.units[j.unit].at != Place::Ready {
                    return false;
                }
                if self.job_next(i, j, contact("feed", 0), true) {
                    self.carry(i, j.unit);
                }
                true
            }
            1 if self.belt_open(belt_mark("feed")) => {
                self.feed(i, j, belt_mark("feed"));
                false
            }
            _ => true,
        }
    }
    fn wash_step(&mut self, i: usize, j: &mut Job) -> bool {
        if j.task == Task::WashGrip {
            match j.stage {
                0 => {
                    let u = &self.units[j.unit];
                    if u.at != Place::Belt
                        || u.belt_mm > belt_mark("dirtyLast")
                        || u.clean
                        || u.miss
                    {
                        return false;
                    }
                    if u.belt_mm < belt_mark("dirty") {
                        return true;
                    }
                    if distance(self.actors[i].at(), u.p) > 1740 {
                        return true;
                    }
                    if self.job_next(i, j, contact("washBays", j.slot), true) {
                        self.carry(i, j.unit);
                    }
                    true
                }
                1 => {
                    self.units[j.unit].progress = 0;
                    self.set_down(i, j.unit, Place::Wash, j.slot, seat("wash", j.slot));
                    self.event(
                        "wash.started",
                        json!({"actor_id":name(i),"item_id":self.units[j.unit].id,"slot":j.slot}),
                    );
                    false
                }
                _ => false,
            }
        } else {
            match j.stage {
                0 => {
                    if self.units[j.unit].at != Place::Wash || !self.units[j.unit].clean {
                        return false;
                    }
                    if self.job_next(i, j, contact("return", 0), true) {
                        self.carry(i, j.unit);
                    }
                    true
                }
                1 if self.belt_open(belt_mark("return")) => {
                    self.feed(i, j, belt_mark("return"));
                    false
                }
                _ => true,
            }
        }
    }
    fn ship_step(&mut self, i: usize, j: &mut Job) -> bool {
        match j.stage {
            0 => {
                if self.units[j.unit].at != Place::Output || self.units[j.unit].slot != Some(j.slot)
                {
                    return false;
                }
                let mut path = route("rack to Logistics");
                let dest = contact("logistics", 0);
                if let Some(first) = path.first().copied() {
                    let mut approach = walk(self.actors[i].at(), first, true).unwrap_or_default();
                    approach.append(&mut path);
                    self.actors[i].path = approach.into();
                }
                j.destination = dest;
                j.stage = 1;
                self.carry(i, j.unit);
                true
            }
            1 if self.units[j.unit].holder == Some(i) => {
                let u = &mut self.units[j.unit];
                u.place(Place::Logistics, None, mark("logistics"));
                u.delivered = true;
                self.delivered += 1;
                self.event("logistics.received",json!({"actor_id":name(i),"item_id":self.units[j.unit].id,"clean_total":self.clean}));
                false
            }
            _ => false,
        }
    }
    fn stroke(&mut self) {
        let lock = self.day == 2
            && self.security == Some(LIMEN)
            && self.clean >= 4
            && self.call.ruling.is_empty();
        let press = self.staffed("press").find(|&i| {
            self.actors[i].idle() && distance(self.actors[i].at(), contact("press", 0)) <= 350
        });
        let Some(i) = press else {
            return;
        };
        if lock {
            return;
        }
        let selected = self.units.iter().position(|u| u.at == Place::Press);
        let Some(unit) = selected else {
            return;
        };
        self.units[unit].progress += 1;
        if self.units[unit].progress < self.tuning.stroke_ticks {
            return;
        }
        let clean = self.units[unit].clean;
        if clean && !self.units[unit].credited {
            self.units[unit].credited = true;
            self.clean += 1;
        }
        self.event("press.stroke",json!({"actor_id":name(i),"item_id":self.units[unit].id,"clean":clean,"clean_total":self.clean}));
        if !clean {
            self.dirty += 1;
            self.wear += self.tuning.dirty_wear;
            self.scrap_unit(unit, "dirty-strike");
        } else if let Some(slot) = self.spare_output() {
            self.set_down(i, unit, Place::Output, slot, seat("output", slot));
        } else {
            self.scrap_unit(unit, "output-full");
        }
    }
    fn scrap_unit(&mut self, index: usize, cause: &str) {
        let u = &mut self.units[index];
        u.place(Place::Scrap, None, fixture("discard"));
        u.loss = Some(cause.into());
        *self.scrap.entry(cause.into()).or_default() += 1;
        let item = u.id;
        self.event("item.scrapped", json!({"item_id":item,"cause":cause}));
    }
    fn rollers(&mut self) {
        let speed = match self.drive.actual {
            Speed::Stopped => return,
            Speed::Medium => self.tuning.medium_mm_s,
            Speed::High => self.tuning.high_mm_s,
        } as i32;
        let mut belt: Vec<_> = self
            .units
            .iter()
            .enumerate()
            .filter(|(_, u)| u.at == Place::Belt)
            .map(|(i, u)| (u.belt_mm, i))
            .collect();
        belt.sort_unstable_by(|a, b| b.cmp(a));
        let mut front = if self.units.iter().any(|u| u.at == Place::Press) {
            belt_mark("press")
        } else {
            belt_mark("press") + TRAY_GAP
        };
        for (before, i) in belt {
            let position =
                (before + speed / 20 + (self.factory_tick as i32 % 20 < speed % 20) as i32)
                    .min(front - TRAY_GAP)
                    .max(before);
            let u = &mut self.units[i];
            u.belt_mm = position;
            u.p = belt_position(position);
            front = position;
            if position >= belt_mark("press") {
                u.place(Place::Press, None, u.p);
                u.progress = 0;
                self.event(
                    "press.arrival",
                    json!({"item_id":self.units[i].id,"clean":self.units[i].clean}),
                );
            } else if before <= belt_mark("dirtyLast")
                && position > belt_mark("dirtyLast")
                && !u.clean
            {
                u.miss = true;
                self.speech.pause_opening(self.tick);
                self.event(
                    "wash.missed",
                    json!({"item_id":self.units[i].id,"speed":self.drive.actual}),
                );
            }
        }
    }
    fn baths(&mut self) {
        if self.staffed("wash").next().is_none() {
            return;
        }
        for u in self
            .units
            .iter_mut()
            .filter(|u| u.at == Place::Wash && !u.clean)
        {
            u.progress += 1;
            if u.progress >= self.tuning.wash_ticks {
                u.clean = true;
            }
        }
    }
    pub(super) fn step_production(&mut self) {
        self.tick_gate(false);
        self.finish_jobs();
        self.baths();
        self.stroke();
        self.prepare_shipping();
        self.prepare_wash();
        self.prepare_intake();
        self.rollers();
    }
}

fn shelf_foot(slot: usize) -> Point {
    seat("shelves", slot)
}
