use loopforge_engine::{campaign::Game, line::members};
use serde_json::{json, Value};
fn start(lead: &str) -> Game {
    let mut g = Game::default();
    for c in [
        json!({"action":"skip"}),
        json!({"action":"answer"}),
        json!({"action":"topic","target":"1"}),
        json!({"action":"acknowledge"}),
        json!({"action":"appoint","room":"security","target":lead,"incident":"morning"}),
    ] {
        g.apply(&c).unwrap()
    }
    g
}
fn run(lead: &str, outcome: &str) -> Game {
    let mut g = start(lead);
    let mut seen = std::collections::BTreeSet::new();
    let mut manual = 0;
    for _ in 0..9500 {
        seen.insert(g.shift.lesson.clone());
        if g.shift.closed {
            break;
        }
        if g.shift.held() {
            let pair = g.shift.lesson == "pairs";
            let ids = if pair {
                ["sam", "sam", "max", "max"]
            } else {
                ["sam", "max", "jo", "kit"]
            };
            for (station, id) in ["intake", "wash", "belt", "forge"].into_iter().zip(ids) {
                g.apply(&json!({"action":"post","room":"conveyor","target":station,"incident":id}))
                    .unwrap()
            }
            continue;
        }
        if g.shift.case == "open" && outcome != "timeout" {
            g.apply(
                &json!({"action":outcome,"room":"security","target":"bob","incident":"D2-bob-id"}),
            )
            .unwrap()
        }
        if lead == "STILETTO" && g.shift.lesson == "live" {
            for i in 0..4 {
                if let Some(load) = &g.shift.line.cells[i] {
                    let team = members(&g.world, i);
                    if !team.is_empty() {
                        let c = json!({"room":"conveyor","action":"clear","target":loopforge_engine::world::STATIONS[i],"incident":format!("{}/{}",load.id,team[0])});
                        if g.apply(&c).is_ok() {
                            manual += 1;
                            break;
                        }
                    }
                }
            }
        }
        g.step();
    }
    assert!(
        g.shift.closed,
        "{:?} {} {}",
        seen, g.shift.lesson, g.shift.t
    );
    assert!(
        seen.contains("live"),
        "stalled at {} with cue {} positions {:?}, stations {:?}",
        g.shift.lesson,
        g.shift.cue,
        g.world
            .agents
            .iter()
            .map(|(k, a)| (k, a.p, a.target.clone()))
            .collect::<Vec<_>>(),
        g.shift
            .line
            .cells
            .iter()
            .map(|c| c.as_ref().map(|j| (&j.id, j.work, j.permit)))
            .collect::<Vec<_>>()
    );
    if lead == "STILETTO" {
        assert!(manual > 0)
    } else {
        assert_eq!(
            g.shift.case,
            if outcome == "issue-pass" {
                "pass"
            } else {
                "detention"
            }
        );
        assert!(seen.contains("singles"));
        assert_eq!(
            g.shift.entered.contains(&"bob".to_owned()),
            outcome == "issue-pass"
        )
    }
    assert!(g.world.rack.len() > g.shift.initial + 1);
    g
}
#[test]
fn both_supervisors_produce_and_close() {
    run("STILETTO", "timeout");
    run("LIMEN", "issue-pass");
}
#[test]
fn reject_and_expiry_have_custody_consequences() {
    run("LIMEN", "reject-pass");
    run("LIMEN", "timeout");
}

#[test]
fn the_original_card_is_private_evidence() {
    let mut game = start("STILETTO");
    assert_eq!(game.world.agents["ed"].beliefs["bob:id"].source, "ed");
    assert!(game.world.agents["LIMEN"].beliefs.get("bob:id").is_none());
    let original = game.world.props["bob:id"].clone();
    assert!(game
        .apply(
            &json!({"action":"issue-pass","target":"bob","room":"security","incident":"D2-bob-id"})
        )
        .is_err());
    assert_eq!(game.world.props["bob:id"], original);
}

#[test]
fn missing_id_projects_only_the_delivered_desk_exchange_after_opening() {
    use loopforge_engine::history::{History, Journal};

    let fixtures: Value =
        serde_json::from_str(include_str!("fixtures/missing-id-journals-v1.json")).unwrap();
    let open: Journal = serde_json::from_value(fixtures["open"].clone()).unwrap();
    let open_tick = open.cursor;
    let mut history = History::restore(open).unwrap();
    let expected = [
        ("LIMEN", "I recognize the leg. Have you got the card?"),
        ("bob", "No, sir."),
        ("LIMEN", "No ID. Hold both desks."),
    ];
    let mut delivered = Vec::new();
    history.seek(open_tick - 150).unwrap();
    while history.cursor < open_tick {
        let game = &history.game;
        let events = game.project()["events"].as_array().unwrap().clone();
        for event in events {
            assert_eq!(event["kind"], "speech.delivered");
            assert!(event["until"].as_i64().unwrap() > i64::from(game.shift.t));
            if event["tick"] == game.shift.t
                && expected
                    .iter()
                    .any(|(speaker, text)| event["speaker"] == *speaker && event["text"] == *text)
            {
                delivered.push(event);
            }
        }
        assert!(history.step());
    }
    assert_eq!(
        delivered
            .iter()
            .map(|e| (e["speaker"].as_str().unwrap(), e["text"].as_str().unwrap()))
            .collect::<Vec<_>>(),
        expected
    );
    assert_eq!(delivered[2]["until"], history.game.shift.t);
    assert!(history.game.world.events.is_empty());
    let opened = history.game.project();
    assert_eq!(opened["events"], json!(delivered));
    assert!(opened["world"]["floor"].get("caseTranscript").is_none());

    let active = history.past(open_tick - 1).unwrap().project();
    assert_eq!(active["events"], json!([delivered[2]]));
    let mut legacy_active = fixtures["open"].clone();
    legacy_active["cursor"] = json!(open_tick - 1);
    legacy_active["head"] = json!(open_tick - 1);
    legacy_active["step_hash"] =
        json!("698c3c1ee4d8a8be6fd3585a1bf573f95e1edd64663f9837ab1857a4bd1e4646");
    let reloaded_active = History::restore(serde_json::from_value(legacy_active).unwrap()).unwrap();
    assert_eq!(reloaded_active.game.project(), active);

    let run = fixtures["open"]["run_id"].as_str().unwrap();
    let journal = history.save(run);
    assert_eq!(journal["version"], 2);
    for (action, status) in [
        ("issue-pass", "pass"),
        ("reject-pass", "detention"),
        ("", "detention"),
    ] {
        let mut restored =
            History::restore(serde_json::from_value(journal.clone()).unwrap()).unwrap();
        assert_eq!(restored.game.project(), opened);
        if action.is_empty() {
            let deadline = restored.game.shift.deadline;
            while restored.game.shift.t < deadline {
                assert_eq!(restored.game.shift.case, "open");
                assert!(restored.step());
            }
        } else {
            restored
                .input(
                    "resolve-case",
                    json!({"action":action,"room":"security","target":"bob","incident":"D2-bob-id"}),
                )
                .unwrap();
        }
        assert_eq!(restored.game.shift.case, status);
        assert_eq!(
            restored.game.world.agents["bob"].duty == "detained",
            status == "detention"
        );
        let resolved_tick = restored.cursor;
        let resolved = restored.game.project();
        let expired: Vec<_> = resolved["events"]
            .as_array()
            .unwrap()
            .iter()
            .filter(|e| e["until"].as_i64().unwrap() <= i64::from(restored.game.shift.t))
            .cloned()
            .collect();
        assert_eq!(expired, delivered);
        restored.seek(open_tick).unwrap();
        assert_eq!(restored.game.project(), opened);
        restored.seek(resolved_tick).unwrap();
        assert_eq!(restored.game.project(), resolved);

        while restored.game.shift.lesson != "singles" && restored.cursor < resolved_tick + 2500 {
            assert!(restored.step());
        }
        assert_eq!(restored.game.shift.lesson, "singles");
        assert_eq!(
            restored.game.shift.crew.iter().any(|id| id == "bob"),
            status == "pass"
        );
    }
}
