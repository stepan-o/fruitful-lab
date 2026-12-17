use super::*;

fn order(episode: &mut Episode, action: &str, extra: Value) {
    let choice = episode
        .opportunities()
        .into_iter()
        .find(|o| o["action"] == action)
        .unwrap_or_else(|| {
            panic!(
                "Missing {action} at {}: {:?}",
                episode.tick,
                episode.opportunities()
            )
        });
    let mut payload = json!({"action":action,"day":choice["day"],"room":choice["room"],"opportunity_id":choice["id"]});
    payload
        .as_object_mut()
        .unwrap()
        .extend(extra.as_object().unwrap().clone());
    episode.apply(&payload).unwrap();
}
fn step_until(episode: &mut Episode, limit: u32, condition: impl Fn(&Episode) -> bool) {
    for _ in 0..limit {
        if condition(episode) {
            return;
        }
        assert!(
            episode.timed(),
            "Held at tick {}: {:?}",
            episode.tick,
            episode.opportunities()
        );
        episode.step();
    }
    panic!(
        "Timed out. World: {}. Crew: {:?}. Units: {:?}",
        episode.project()["world"],
        episode
            .actors
            .iter()
            .map(|a| (
                a.at(),
                a.post.clone(),
                a.duty.clone(),
                a.path.back().copied()
            ))
            .collect::<Vec<_>>(),
        episode.project()["items"]
    );
}
fn offered(episode: &Episode, action: &str) -> bool {
    episode
        .opportunities()
        .iter()
        .any(|o| o["action"] == action)
}
fn opening(extra: Option<u32>) -> Episode {
    let mut d = Episode::new(1);
    while d.phase == Phase::Intro {
        if d.opening_hold() == Some("request_speed") {
            order(&mut d, "request_speed", json!({"speed":"medium"}));
        } else if d.opening_hold() == Some("pickup") {
            order(&mut d, "pickup", json!({}));
        } else if d.opening_hold() == Some("dispatch")
            || extra == Some(d.presentation_tick) && d.truck_count == 1
        {
            order(&mut d, "dispatch", json!({"load":4}));
        } else {
            d.step();
        }
    }
    d
}
fn post(d: &mut Episode, day: u8, security: &str) {
    order(d, "next_morning", json!({"to_day":day}));
    order(d, "ack_quota", json!({}));
    order(d, "appoint", json!({"security":security}));
}
fn to_call() -> Episode {
    let mut d = opening(Some(6280));
    post(&mut d, 2, "LIMEN");
    step_until(&mut d, 5400, |e| offered(e, "pickup"));
    assert_eq!(d.clean, 4);
    assert_eq!(d.actors[MAX].mind.room, "logistics");
    assert!(!d.yard.crossed[LOU]);
    d
}
fn to_checkout(mut d: Episode, rule: &str) -> Episode {
    order(&mut d, "pickup", json!({}));
    step_until(&mut d, 200, |e| offered(e, "rule"));
    order(&mut d, "rule", json!({"choice":rule}));
    step_until(&mut d, 6001, |e| e.phase == Phase::Checkout);
    d
}
#[test]
fn opening_custody_and_gate_at_four_dispatches() {
    for (at, aboard, gate) in [
        (None, 0, None),
        (Some(6229), 0, None),
        (Some(6280), 1, Some(Gate::Docked)),
        (Some(6734), 4, Some(Gate::Docked)),
    ] {
        let d = opening(at);
        assert_eq!(d.opening_cues, 96);
        assert_eq!(d.presentation_tick, 7240);
        assert_eq!(d.bells[0].clean_total, 3);
        assert_eq!(
            d.units.iter().filter(|u| u.at == Place::Truck).count(),
            aboard
        );
        assert_eq!(d.truck.as_ref().map(|t| t.phase), gate);
        assert!(d.units[0..2].iter().all(|u| u.delivered));
        assert!(d.units[2].credited && d.units[2].at == Place::Output);
        for (i, a) in d.actors.iter().enumerate().take(10) {
            assert_eq!(a.card_holder, i);
        }
    }
}
#[test]
fn limen_call_and_checkout_witnesses() {
    let at_call = to_call();
    let mut heard = at_call.clone();
    let mut missed = at_call;
    missed.perception.sam_masked = true;
    for d in [&mut heard, &mut missed] {
        order(d, "pickup", json!({}));
        step_until(d, 200, |e| offered(e, "rule"));
    }
    assert!(heard.actors[SAM].mind.beliefs.contains_key(RUNNER));
    assert!(!missed.actors[SAM].mind.beliefs.contains_key(RUNNER));
    assert!(!heard.actors[2].mind.beliefs.contains_key(RUNNER));
    assert_eq!(
        heard.project(),
        missed.project(),
        "private perception is outside projection"
    );

    order(&mut heard, "rule", json!({"choice":"protocol_important"}));
    step_until(&mut heard, 6001, |e| e.phase == Phase::Checkout);
    assert!(heard.yard.crossed[LOU] && !heard.yard.crossed[ED] && !heard.yard.crossed[GUS]);
    assert_ne!(heard.units[7].at, Place::Truck);
    let mut occluded = heard.clone();
    occluded.perception.ed_occluded = true;
    for d in [&mut heard, &mut occluded] {
        order(d, "checkout_rule", json!({"choice":"check_id"}));
        step_until(d, 901, |e| e.checkout_done);
        assert!(d.desk.checked);
        assert_eq!(d.desk.holder, STILETTO);
        assert!(!d.actors[GUS].mind.beliefs.contains_key(PRECEDENT));
    }
    assert!(heard.actors[ED].mind.beliefs.contains_key(PRECEDENT));
    assert!(!occluded.actors[ED].mind.beliefs.contains_key(PRECEDENT));
    assert_eq!(heard.project(), occluded.project());
    for d in [&mut heard, &mut occluded] {
        post(d, 3, "LIMEN");
        step_until(d, 1200, |e| e.yard.first_cross.is_some());
        assert!(d.desk.checked);
    }
    assert!(heard.yard.reader_ready < occluded.yard.reader_ready);
    assert!(heard.yard.first_cross < occluded.yard.first_cross);
}
#[test]
fn three_rulings_preserve_the_same_first_stroke() {
    let call = to_call();
    let mut crossings = Vec::new();
    for choice in RULES {
        let d = to_checkout(call.clone(), choice);
        assert_eq!(d.yard.crossed[ED], choice == "lift_bar");
        assert_eq!(d.yard.crossed[GUS], choice == "lift_bar");
        assert!(d.yard.crossed[LOU] && d.units[2].delivered && d.units[3].credited);
        crossings.push(d.yard.last_cross);
    }
    assert!(crossings[1] < crossings[2]);
}

#[test]
fn limen_inspects_then_moves_a_locally_known_worker() {
    let mut d = opening(Some(6280));
    post(&mut d, 2, "STILETTO");
    order(&mut d, "ring", json!({}));
    step_until(&mut d, 2200, |e| offered(e, "inspect"));
    assert_eq!(d.aliases.get("Tortoise"), Some(&SAM));
    order(&mut d, "inspect", json!({"post":"wash"}));
    step_until(&mut d, 1200, |e| offered(e, "ring"));
    order(&mut d, "ring", json!({}));
    step_until(&mut d, 1200, |e| offered(e, "reassign"));
    let initial = d.actors[SAM].post.clone();
    order(
        &mut d,
        "reassign",
        json!({"nickname":"Tortoise","post":"wash"}),
    );
    assert_eq!(d.actors[SAM].post, initial);
    step_until(&mut d, 2000, |e| e.actors[SAM].post == "wash");
    assert_eq!(d.actors[SAM].at(), contact("wash", 0));
    assert!(d.yard.crossed.iter().all(|&x| x));
    assert!(d.yard.last_cross < 1200);
    assert_ne!(d.drive.actual, Speed::High);
}

#[test]
fn reader_and_hearing_change_their_own_next_action() {
    let mut heard = to_call();
    let mut missed = heard.clone();
    missed.perception.sam_masked = true;
    for d in [&mut heard, &mut missed] {
        *d = to_checkout(d.clone(), "protocol_important");
        // An identical raw tray in the morning fixture gives Prep an
        // opportunity in both recordings.
        d.units.push(Unit::new(d.units.len() + 1, 2, 0));
        let raw = d.units.last_mut().unwrap();
        raw.place(Place::Intake, Some(0), seat("intake", 0));
        order(d, "checkout_rule", json!({"choice":"recognize"}));
        step_until(d, 901, |e| e.checkout_done);
        post(d, 3, "LIMEN");
        for worker in [2, 7, 8] {
            d.yard.release[worker] = Some(2500);
        }
        step_until(d, 2400, |e| {
            e.events.iter().any(|event| {
                event["kind"] == "prep.started" && event["actor_id"] == "sam" && event["day"] == 3
            })
        });
    }
    let start = |e: &Episode| {
        e.events
            .iter()
            .find(|event| {
                event["kind"] == "prep.started" && event["actor_id"] == "sam" && event["day"] == 3
            })
            .unwrap()["tick"]
            .as_u64()
            .unwrap()
    };
    assert!(heard.events.iter().any(|e| e["kind"] == "crew.checked"));
    assert!(!missed.events.iter().any(|e| e["kind"] == "crew.checked"));
    assert!(start(&heard) > start(&missed));
}

#[test]
fn output_credit_and_loss_survive_the_bell_without_double_counting() {
    let mut d = opening(Some(6280));
    post(&mut d, 2, "STILETTO");
    d.yard.crossed[MAX] = true;
    d.actors[MAX].path.clear();
    d.actors[MAX].post = "press".into();
    d.actors[MAX].place(contact("press", 0));
    d.truck = None;
    for i in 3..7 {
        d.units[i].place(Place::Scrap, None, fixture("discard"));
    }
    d.units[7].place(Place::Press, None, belt_position(belt_mark("press")));
    d.units[7].clean = true;
    d.units[7].progress = d.tuning.stroke_ticks - 1;
    d.shift_tick = d.tuning.shift_ticks - 1;
    let mut full = d.clone();
    for (i, slot) in [(3, 1), (4, 2)] {
        full.units[i].place(Place::Output, Some(slot), seat("output", slot));
    }
    step_until(&mut d, 3, |e| e.phase == Phase::Checkout);
    assert_eq!(d.units[7].at, Place::Output);
    assert!(d.units[7].credited);
    let credited = d.clean;
    assert!(d.bells[1].unfinished_by_location["output"].contains(&8));
    step_until(&mut full, 3, |e| e.phase == Phase::Checkout);
    assert_eq!(full.units[7].at, Place::Scrap);
    assert!(full.units[7].credited);
    assert_eq!(full.units[7].loss.as_deref(), Some("output-full"));
    assert_eq!(full.clean, credited);
    for run in [&mut d, &mut full] {
        step_until(run, 901, |e| e.checkout_done);
        order(run, "next_morning", json!({"to_day":3}));
        assert_eq!(run.clean, credited);
    }
    assert_eq!(d.units[7].at, Place::Output);
    assert_eq!(full.units[7].at, Place::Scrap);
    order(&mut d, "ack_quota", json!({}));
    order(&mut d, "appoint", json!({"security":"LIMEN"}));
    order(&mut d, "rule", json!({"choice":"protocol_important"}));
    step_until(&mut d, 2600, |e| e.units[7].delivered);
    assert_eq!(d.clean, credited);
    assert_eq!(d.units[7].at, Place::Logistics);
}

#[test]
fn a_dirty_strike_depends_on_the_wash_contact() {
    let mut caught = Episode::new(1);
    caught.day = 2;
    caught.phase = Phase::Working;
    caught.security = Some(STILETTO);
    caught.drive.actual = Speed::Medium;
    caught.yard.crossed[0] = true;
    caught.actors[0].post = "wash".into();
    caught.actors[0].place(contact("wash", 0));
    caught.yard.crossed[MAX] = true;
    caught.actors[MAX].post = "press".into();
    caught.actors[MAX].place(contact("press", 0));
    let mut tray = Unit::new(8, 2, 3);
    tray.belt_mm = belt_mark("dirty") - 300;
    tray.place(Place::Belt, None, belt_position(tray.belt_mm));
    caught.units.push(tray);
    let mut missed = caught.clone();
    missed.actors[0].place([8250, 1950]);
    step_until(&mut caught, 1600, |e| e.units[0].credited);
    step_until(&mut missed, 1600, |e| e.units[0].loss.is_some());
    assert_eq!(caught.wear, 0);
    assert_eq!(caught.units[0].at, Place::Output);
    assert_eq!(missed.units[0].loss.as_deref(), Some("dirty-strike"));
    assert_eq!(missed.wear, 1);
    assert_eq!(missed.dirty, 1);
    assert!(!missed.units[0].credited);
}

#[test]
fn room_preferences_use_yesterdays_production_threshold() {
    for new_clean in [8, 9] {
        let mut d = opening(None);
        post(&mut d, 2, "STILETTO");
        d.clean += new_clean;
        d.record_bell();
        d.phase = Phase::Checkout;
        d.checkout_done = true;
        order(&mut d, "next_morning", json!({"to_day":3}));
        let pref = d.project()["world"]["preferences"].clone();
        assert_eq!(pref["clean_daily"], new_clean);
        assert_eq!(pref["threshold"], 9);
        let preference = if new_clean == 9 {
            "security"
        } else {
            "conveyor"
        };
        assert_eq!(pref["STILETTO"], preference);
        assert_eq!(pref["LIMEN"], preference);
    }
}

#[test]
fn a_blocked_receiver_or_absent_kit_cannot_change_speed() {
    let baseline = opening(Some(6280));
    for block_panel in [false, true] {
        let mut d = baseline.clone();
        post(&mut d, 2, "LIMEN");
        if block_panel {
            d.actors[2].place(panel());
            d.actors[2].path.clear();
            d.yard.release[2] = None;
        } else {
            d.yard.release[KIT] = None;
        }
        step_until(&mut d, 4200, |e| e.drive.stage == OrderStage::Failed);
        assert_eq!(d.drive.actual, Speed::Stopped);
        assert!(d.events.iter().any(|e| e["kind"] == "drive.order_blocked"));
    }
}
