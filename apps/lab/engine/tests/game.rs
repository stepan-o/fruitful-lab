//! Integration coverage for the single (days) simulation, booted through the
//! commissioned KVP host path. A deterministic policy answers held opportunities
//! so the run reaches the Day-1 bell unattended by a human.
use loopforge_engine::{days, host, run::Game, session::Session};
use serde_json::{json, Value};

const RUN: &str = "11111111-2222-4333-8444-555555555555";

fn boot(seed: u64) -> Session {
    let mut slot = None;
    let pins = json!({
        "run": RUN, "profile": days::PROFILE, "schema_version": days::SCHEMA,
        "preset": days::PRESET, "content": days::CONTENT, "seed": seed,
        "save": null, "legacy": null,
    });
    host::invoke(&mut slot, host::BOOT_DAYS, pins).unwrap();
    slot.unwrap()
}

fn field(action: &str) -> &'static str {
    match action {
        "dispatch" => "load",
        "request_speed" => "speed",
        "appoint" => "security",
        "rule" | "checkout_rule" => "choice",
        "inspect" | "reassign" => "post",
        "next_morning" => "to_day",
        _ => "",
    }
}

fn answer(g: &mut Game) -> bool {
    let project = g.project();
    let opportunities = project["world"]["opportunities"]
        .as_array()
        .unwrap()
        .clone();
    let Some(op) = opportunities
        .iter()
        .find(|o| o["action"] != "reassign")
        .or_else(|| opportunities.first())
    else {
        return false;
    };
    let action = op["action"].as_str().unwrap().to_string();
    let mut cmd = json!({
        "action": action,
        "opportunity_id": op["id"],
        "day": op["day"],
        "room": op["room"],
    });
    let f = field(&action);
    if !f.is_empty() {
        let choices = op["choices"].as_array().cloned().unwrap_or_default();
        cmd[f] = choices.first().cloned().unwrap_or(Value::Null);
    }
    if action == "reassign" {
        cmd["nickname"] = project["world"]["nicknames"][0].clone();
    }
    g.apply(&cmd).is_ok()
}

#[test]
fn day_one_reaches_the_bell_and_projects_quota() {
    let mut session = boot(1);
    let g = &mut session.history.game;
    let mut bell = None;
    for _ in 0..20000 {
        let project = g.project();
        if let Some(b) = project["world"]["bells"]
            .as_array()
            .unwrap()
            .iter()
            .find(|b| b["day"] == 1)
        {
            bell = Some(b.clone());
            break;
        }
        if g.timed() {
            g.step();
        } else if !answer(g) {
            panic!("held with no answerable opportunity");
        }
    }
    let bell = bell.expect("Day 1 bell");
    assert!(bell["clean_daily"].as_u64().unwrap() >= 1);
    let project = g.project();
    assert_eq!(project["world"]["quota"]["target"], json!(60));
    assert_eq!(project["world"]["schema_version"], json!(days::SCHEMA));
    assert!(project["world"]["delivered_total"].as_u64().is_some());
}

#[test]
fn boot_rejects_ordinary_pins_and_replays_deterministically() {
    let mut slot = None;
    let err = host::invoke(
        &mut slot,
        host::BOOT_DAYS,
        json!({"run": RUN, "profile": "ordinary", "schema_version": "loopforge_campaign_1",
               "preset": days::PRESET, "content": days::CONTENT, "seed": 1, "save": null, "legacy": null}),
    )
    .unwrap_err();
    assert_eq!(err, "Unsupported playtest profile pins");
    let a = boot(7);
    let b = boot(7);
    assert_eq!(a.history.game.project(), b.history.game.project());
    let mut s = boot(3);
    let hello = s.receive(&loopforge_engine::session::envelope(
        "VIEWER_HELLO",
        1,
        json!({"viewer_name":"t","viewer_version":"1","supported_schema_versions":[days::SCHEMA],
               "supports":{"diff_stream":true,"full_snapshot":true}}),
    ));
    assert_eq!(hello[0]["msg_type"], "KERNEL_HELLO");
    let joined = s.receive(&loopforge_engine::session::envelope(
        "SUBSCRIBE",
        2,
        json!({"stream":"LIVE","compression":"NONE","snapshot_policy":"ON_JOIN","diff_policy":"DIFF_ONLY",
               "channels":["WORLD","AGENTS","ITEMS","EVENTS"]}),
    ));
    s.applied(0, joined[1]["payload"]["step_hash"].as_str().unwrap());
    s.paused = false;
    let frames = s.pulse(250);
    assert!(!frames.is_empty());
    let offline = s.offline().unwrap();
    assert!(offline.keys().any(|k| k.ends_with("manifest.kvp.json")));
}
