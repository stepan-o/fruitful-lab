# Lattice Forge · Compact Intake and north-side Wash

5 December 2026 · Owner review

Open the design board at `/stepanoskin/loopforge/design#level-design-studio` and choose **Conveyor study**, or open the standalone at `/loopforge-design/level-design-studio/index.html`. The ordinary Week 1 rehearsal starts with a clear gate. **Call truck** starts the clock at 1×. The speed dial sets belt metres per second. Use **Review controls** for checkpoints and **Inspect** for walking paths, brain custody and event traces.

## Floor and routes

The Forge remains north-up and 20 × 18 m. The rollers start at (1.45, 10.25) and keep the 2 m centreline bend. The west sill, truck bed rails, load mark, bridge and downstream route retain their functions. The live floor and editor omit the inactive gate-side control. The older rehearsals still draw and use the legacy plan fields. The public conveyor intake art places open rails beside a distinct working waste fixture. In the desktop and phone camera the shutter and bed keep that relationship, and the editor shows the shelf contacts and clear space below the gate.

| Fixture | Revised footprint | Placement |
| --- | --- | --- |
| Intake | 2.15 × 2.05 m | Centre (2.35, 4.72) beside the 3.50 m west opening. Four footprints of 1.075 × 1.025 m with two independent tiers per footprint. A stack locks for one pickup or deposit until the relevant physical transfer. Tops lift first. |
| Prep A and B | 1.60 × 0.85 m each | Both 0.40 m east of the shelf silhouette. A faces north and B faces south. Each has 0.66 m from the bench edge to the worker's foot mark. |
| Ready rack | 1.80 × 0.82 m | At (5.80, 7.85), near the south bench and the open carry lane to the rollers. |
| Discard | 2.10 × 1.15 m | The lined waste bin above the gate. It has three pile positions and one reserved operating face. A loader processes a specific item after walking to the pile. |
| Wash | 4.40 × 1.65 m | Centre moves 1.30 m south to (3.15, 14.55). Valve and all three bay foot marks are north. The north rim is 2.78 m from the rail, the south edge is 2.53 m from the inside wall, and the east edge is 1.68 m west of the stair envelope. |

Shelf contacts are 0.51 m deep from their loading edge and 1.13 m from the worker stance. Wash contacts are 0.43 m inside the rim and 1.08 m from the bay stance. The wall and fixture route tests use a 0.38 m free radius and a 0.51 m loaded radius. The bridge retains 0.20 m above a loaded tray and a 1.20 m south service aisle. Dirty grip is on the first south rail around (3.25, 10.25). Clean re-entry is farther east at (5.65, 10.25). Both use the south rail, north of Wash.

| Measured leg | Metres | Seconds at strength 1 |
| --- | ---: | ---: |
| Rear truck tray to first shelf | 7.28 | 6.33 loaded |
| Sample shelf to Prep A / Prep B | 2.82 / 1.75 | 2.45 / 1.52 loaded |
| Prep A / Prep B to first ready place | 5.34 / 0.80 | 4.65 / 0.69 loaded |
| First ready place to loading lip | 3.39 | 2.94 loaded |
| Dirty stance to first Wash bay | 1.82 | 1.58 loaded |
| Third Wash bay to clean re-entry | 1.88 | 1.64 loaded |
| Clean stance back to dirty stance | 2.40 | 1.30 empty |
| Bridge recovery approach / return carry | 29.39 / 30.51 | 27.11 empty / 37.87 loaded |
| Rack to Logistics / to Theatre | 11.92 / 3.46 | 10.37 / 3.01 loaded |
| Cradle through south door to Logistics | 24.87 | 21.62 loaded |

Actual walks vary with assigned seat, stance and strength. The ordinary trace records all eight boardings and all eight unload trips stepping off the bed before each corresponding departure. Brain 03 went to waste at 69.45 s. Jo walked 7.38 m in 4.00 s and processed it over 2.55 s. Brain 06 went to waste at 115.55 s. Mae walked 2.38 m in 1.30 s and processed it over 2.35 s. The trace retains the rejection reason and physical ID after the pile clears.

**Edit floor** shows the active shelf, bench, bay and discard contacts and their metre fields. Edits and imports remain a draft until **Save floor**. Undo and JSON export work on the open draft. The exact previous stock conveyor proposal opens the new proposal. Personal older geometry opens in the editor. If the draft cannot run, **Inspect your floor** opens that draft while the rehearsal uses the reviewed proposal. The reviewed-floor URL opens the new stock geometry. Previous storage keys remain available for recovery.

## Moving pickup

Eligibility means Bob starts empty-handed and free at the dirty stance, at least one Wash bay is free and the dirty tray crosses physical reach on a 20 Hz tick. For each fixed speed the test places twenty independent trays 0.15–1.385 m short of centre, 0.065 m apart, across four starting pulse offsets. The parent budgets the full lift against passage and checks the moving tray again at lift completion. The revised ordinary station transfers custody at an in-reach grip, with a subsequent 1.05 s measured lift for Bob before the loaded walk. The captured ID leaves the rollers at grip. Other trays keep the selected speed.

| Belt (m/s) | Parent caught / eligible | Revised caught / eligible | Grip after arrival setup | Lift completed after setup |
| ---: | ---: | ---: | ---: | ---: |
| 0.44 | 20 / 20 | 20 / 20 | 0.05–1.25 s | 1.10–2.30 s |
| 0.65 | 17 / 20 | 20 / 20 | 0.05–0.90 s | 1.10–1.95 s |
| 0.85 | 13 / 20 | 20 / 20 | 0.05–0.70 s | 1.10–1.75 s |
| 1.15 | 0 / 20 | 20 / 20 | 0.05–0.55 s | 1.10–1.60 s |
| 1.45 | 0 / 20 | 20 / 20 | 0.05–0.45 s | 1.10–1.50 s |
| 1.80 | 0 / 20 | 20 / 20 | 0.05–0.35 s | 1.10–1.40 s |

The late arrival, committed clean carry, full Wash and already past reach controls each passed the dirty tray under the bridge at 1.80 m/s with zero Bob grips. The ordinary browser checkpoint loads from the ready rack and supplies a longer visual lead-in. At 1.80 m/s Jo loads Brain 01 at 5.25 s. Bob grips it at 5.50 s and completes the lift at 6.55 s. He walks 1.82 m loaded in 1.60 s, seats it at 9.05 s and the 17 s wash finishes at 26.05 s. From the ordinary clear-gate entry at 1.80 m/s, the first truck's Brain 04 grips at 49.65 s and completes its lift at 50.70 s.

## 1× markers

Append `?floor=reviewed&fixture=<id>` to the standalone URL. Press **Play at 1×**, or **Call truck** on the ordinary rehearsal. Use **Reset checkpoint** to return to the same floor and roster at 0 s.

| Change | Fixture and time | What to watch |
| --- | --- | --- |
| Compact Intake | `intake`, 0–5 s | Three double stacks and one single at the gate, then physical top lifts. The four stack counts update separately. |
| Gate | `intake`, 0 s and 28–32 s | Truck sill and rails, working waste bin above the shutter, open floor below the gate and the last unloader clearing the truck. Edit floor shows the corresponding contacts. |
| North Wash | `fast-pickup`, 7–10 s and 28–33 s | Bob walks along the north apron, faces the bay, seats Brain 01 and later returns it east along the rail. |
| Fast grip | `fast-pickup`, 5.25–8.15 s | Jo loads, Bob grips while the tray is moving, lifts and starts the loaded walk at the displayed 1.80 m/s. |
| Idle and waste | `intake`, 19.85–22.25 and 31–37 s | A rejected brain seats in the bin, the working pose and sparks play and the pile empties. Other loaders patrol or pause. Mae is recalled at 36 s. In the ordinary run at 69.45–76 s, Jo walks to the deposited rejection before processing it. |

The comparison fixtures use identical initial state within each pair except for the selected parameter. In `dirty-slow` at 0.44 m/s the committed Bob misses the upstream tray, Kit lifts it downstream at 20.60 s and it reaches Logistics at 128.95 s. In `dirty-fast` at 1.80 m/s the same tray passes the bridge and damages the press at 9.35 s. In `rack-early` the first slot clears at 2.50 s and the fourth cortex seats at 8.95 s. In `rack-late` the fourth cortex is lost at 8.95 s and the first slot clears at 11.50 s. The retrieval order is audible at 3.75 s in `order`. In `blades` the cut occurs at 4.70 s and Kit carries the same ID back. The drive stop/restart, breakdown and Theatre checkpoints are also available.

## Observed rates

Week 1 uses sam, ben, mae and jo for Intake, Bob for Wash, Kit at the drive, Max at the press, Lou shipping, Ed receiving and STILETTO observing. The following runs use 0.85 m/s. The ordinary two-truck run calls at 0 and the first gate clear at 24.15 s. Truck 2 clears at 53.10 s. The first and last receipts come at 137.45 and 233.50 s. The warm run calls at every gate clear and measures from second 120 to 600 inclusive.

| Count | Two trucks at 275 s | Warm at 120 s | Warm at 600 s |
| --- | ---: | ---: | ---: |
| Admitted | 8 | 20 | 60 |
| Finished / ever racked | 6 / 6 | 0 / 0 | 25 / 25 |
| Currently on rack | 0 | 0 | 0 |
| Delivered | 6 | 0 | 24 |
| Discarded | 2 | 2 | 11 |
| Loose waste / processed | 0 / 2 | 0 / 2 | 1 / 10 |
| Bad arrival / botched prep | 1 / 1 | 1 / 1 | 3 / 8 |
| Dirty press / rack-full loss | 0 / 0 | 0 / 0 | 0 / 0 |
| In flight | 0 | 18 | 25 |

The eight-minute window yields **3.125 finished/min and 3.000 delivered/min**. In-flight stock grows by seven. The two-truck report includes all admitted IDs and both losses, including those already removed from the waste bin.

## Reproduce

From the checkout root:

```sh
export PATH=/opt/loopforge-game/bin:$PATH
export PLAYWRIGHT_BROWSERS_PATH=/opt/loopforge-game/browsers
python3 docs/loopforge/game-design/level_design_studio.py
node docs/loopforge/game-design/level-design-studio/check.mjs
LOOPFORGE_MEASUREMENTS=/tmp/lattice-forge-measurements.json \
  node docs/loopforge/game-design/level-design-studio/check-truck-run.mjs
node docs/loopforge/game-design/level-design-studio/check.browser.mjs
LOOPFORGE_CAPTURES=/tmp/lattice-forge-1x \
  node docs/loopforge/game-design/level-design-studio/check.browser.mjs --markers
```

The browser suite serves the generated pages at their ordinary routes in Chromium. It verifies the standalone and board iframe at 1366, 390 and 320 CSS px, using the editor, storage, real controls and the rendered playback. The default suite advances the live browser clock for repeatability. The marker recorder captures desktop and phone playback with the real clock. `--record` plays complete runs in real time. Use `LOOPFORGE_CASES` for selected runs. Keep recordings and traces in the temporary evidence directories.

This candidate resumes the reviewed conveyor revision `63b43985394caca45e87f45659c7b83fdfc66a9b` on issued base `6b3f1206fc84837863a2b419a7839dbc88f86298`. Fixture clearance is checked against static geometry and the loaded carrier envelope. Workers can share narrow travel paths in this rehearsal.

## Day 1 · Hold on the truck, then follow sam

6 December 2026 · Local owner review. This revision resumes room-intercom candidate `d719a73349b1bb07b75bf7afaf2ba56598351bbb` on issued base `b8cd6a54181f67112c2f6d76c6014242ffa12cc2`.

Open the [Level design studio](/stepanoskin/loopforge/design#level-design-studio) or the [reviewed Compact floor](/loopforge-design/level-design-studio/index.html?mode=day-one&floor=reviewed). Press **Play at 1×**. The first shot holds the empty rollers and open west shutter. STILETTO walks 10.679 m to the wall box and calls from (6.80, 0.86), facing north. The shot holds indefinitely. Use **Operator respond / dispatch** for the single reply. **Test leaving without reply** breaks contact and returns to the opening, ready for a fresh attempt. **Reverse audio** opts into the beeper. **Pause** and **Reset** are available during playback.

| Stock marker | Seconds after dispatch | Shot |
| --- | ---: | --- |
| Dispatch | 0.000 | The lamp goes out. STILETTO turns toward the shutter with her feet planted beside the panel. |
| Reverse begins | 0.650 | Track the truck’s bed as it backs toward the sill. Keep STILETTO and the wall box in the same frame. |
| Dock | 4.050 | The truck settles with four raw brains. Hold this shot for 1.800 s. |
| Cut to Security | 5.850 | sam steps up to LIMEN. The ID changes hands, is stamped and returns to sam as he turns. The five speaker captions hold for 2.2, 2.9, 9.0, 1.4 and 5.9 s. |
| Desk clearance | 24.411 | LIMEN’s final line starts. The inspection arm opens and sam has his stamped ID. |
| Conveyor threshold | 33.730 | sam crosses (9.60, 0.00) in the actual door, 9.319 s after clearance. Camera cuts back to follow him. |
| In-person order | 35.899 | 2.169 s after the threshold. STILETTO turns toward sam at (7.95, 1.90), 1.551 m away at the line’s onset. He walks throughout the 3.184 s delivery. |
| Intake shelf | 42.157 | The last shot shows sam by the empty Intake shelf and the same docked truck. |

STILETTO’s visor-height sightline starts at (6.80, 0.86, 1.53). At the dock it reaches the visible part of the truck bed at (−0.252, 5.363, 1.62), through the west opening. The stock ray stays clear across the 6.20 m reverse. The order leg stays unobstructed, with a closest separation of 1.301 m and a maximum of 2.094 m against a 2.35 m range. Feet, truck state, shot and subject are inspectable during playback. **Wide shot** includes bob at (4.558, 13.075) on the north Wash apron. Jo holds in the Security queue.

**WRITER working copy** applies to “First tray off the truck, sam. Onto the Intake shelf.” The Security exchange uses the approved lines and timing holds for readability. SYSTEMS can use the presence, reply and passing measurements. SCENE DIRECTOR can use the resolved marks, shots and event sequence. This is a LEVEL blocking rehearsal for local review.

### Edit and share

**Room intercoms** opens the approved factory plate. Choose Compact Intake for Forge-local metres. **Room detail** shows the wall, case, approach and body envelope. **Walk to panel** previews the selected approach at 1.25 m/s. Locked factory doors retain their initial access and their walks preview placement after clearance. Slide a device along its wall, then use **Save floor** to retain the draft. The live floor resolves the desk, boom, Conveyor door, panel, pass, truck and Wash mark. A floor that blocks the scene shows the measured conflict and offers the reviewed-floor link.

**Download handoff JSON** includes the two resolved plates, editable floor, cue and shot score, measured pass and sightline, current physical state and observed rehearsal marks. Import it through **Conveyor study → Edit floor → Import JSON** to recover the draft.

### Reproduce the Day 1 review

```sh
export PATH=/opt/loopforge-game/bin:$PATH
export PLAYWRIGHT_BROWSERS_PATH=/opt/loopforge-game/browsers
python3 docs/loopforge/game-design/level_design_studio.py
node docs/loopforge/game-design/level-design-studio/check-intercoms.mjs
node docs/loopforge/game-design/level-design-studio/check.browser.mjs --intercoms
LOOPFORGE_CAPTURES=/tmp/loopforge-day-one-review \
  node docs/loopforge/game-design/level-design-studio/check.browser.mjs --intercom-markers
```

The marker command uses the browser’s real clock on desktop and touch-emulated phone. It saves ordinary camera frames and measured event traces to the supplied private directory. Set `LOOPFORGE_PREVIEW_URL` to use a running local board.

The local audit played the reviewed marks at 1× in Chromium at 1366 px and on a 390 px touch-emulated phone. Both waited unanswered for 15 seconds and matched the relative times above on one dispatch. The two `*-day-one.json` traces record the threshold and pass. The `*-intercom-nearby-order.png` and `*-intercom-truck-docked.png` frames show the pass and dock at ordinary camera size. The browser replay suite exercised the editor, withdrawal, pause and reset at dock and during the desk exchange, saved floors, and the separate Conveyor controls.
