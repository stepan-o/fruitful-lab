# Loopforge level-design convergence — working tracker

Goal: ONE canonical factory geometry (correct layout + correct conveyor) that every
surface is generated from. Full convergence; remove legacy/compat geometry. Keep the
overhead rehearsal as a possible alternative rendering. Dialogue update comes AFTER.

Canonical home: `apps/lab/lib/loopforge/spatial/approved-factory.json`.
Plan: `/home/funduck/.qwen/plans/04c65921-5beb-4f0c-ab38-1fb05f8d5710.md`

## Phase 1 — Reconciled canonical geometry (core LEVEL DESIGNER deliverable)
- [ ] Decide Forge scale/placement from other rooms' geometry + contents (research running)
- [ ] Place new compact conveyor into correct layout; align Security/Theatre/Logistics/truck connections
- [ ] Present reconciled layout for owner review BEFORE wiring consumers
- [ ] Extend approved-factory.json to carry conveyor (fixtures + parametric model)
- [ ] Update factory-room-objects.json Forge room to new fixtures/briefs

## Phase 2 — Design surfaces derive
- [ ] Generator approved-factory.json -> level-design-studio plan.json; retire independent plan.json
- [ ] Regenerate proposal (factory_rooms.py), floor-plan/SVG (loopforge-floor-plan.mjs), artist pack (sprite_briefs.py), board (build_board.py + level_design_studio.py)

## Phase 3 — Shift + engine derive
- [ ] model.mjs / day-one-shift + compile-days-one.mjs consume generated plan + reconciled factory; align intercoms.json

## Phase 4 — Runtime painters converge
- [ ] factory-scene.ts / intro/geometry.json / painter.ts / compact-painter.ts onto canonical source

## Phase 5 — Remove legacy (verify no live dependency first)
- [ ] forge-hall.ts, Sim4 floor.ts/envelope.ts, legacy-plan.mjs, old painter, redundant independent sources

## Verification
- [ ] loopforge-floor-plan.mjs --check; regenerate exports; build_board.py + level_design_studio.py
- [ ] level-design-studio/check.mjs (+ browser where Chromium available); compile-days-one.mjs; engine parity; jest/tsc/eslint
- [ ] proposal + Day 1 shift + engine render SAME geometry; grep confirms no stale independent sources

## Geometry export chain (confirmed)
All OLD-design geometry files derive from the canonical `approved-factory.json` (sha 8fd95f795a28, version approved-factory/day-one-3):
- `loopforge-floor-plan.mjs` -> `day-one-geometry.json` (25 keys) + `factory-floor-plan.svg` (+ factory-floor-plan.json meta). Has --check.
- `intro-score.mjs` -> `intro/score.json` (old 46-line score via day-one-sequence.mjs + DAY_ONE_INTRO.md) + `intro/geometry.json` (11-key strict subset of day-one-geometry.json). Has --check.
- `factory_rooms.py` (proposal) reads day-one-geometry.json + factory-room-objects.json + SVG.
- `rehearsal_page.py` (old overhead rehearsal) + `sprite_briefs.py` (artist pack) read day-one-geometry.json / approved-factory.json.
The ONLY independent new-conveyor source is `level-design-studio/plan.json` -> model.mjs/day-one-shift -> compile-days-one.mjs -> engine content.
=> Convergence: reconcile approved-factory.json; add generator approved-factory.json -> plan.json; regenerate all exports; remove legacy.

## Scale determination (researched)
BOTH scales are load-bearing; neither can be scaled/shrunk:
- Conveyor 20x18m is load-bearing for the ENGINE: derive()/truckGeometry() are translation-covariant, but choreography hard-codes the world frame (intercoms.json, day-one-score.mjs, day-one-shift.mjs), speeds are m/s vs fixed holds, and compile-days-one.mjs pins tick-exact content (cues=96, bell=6756, end=7240) that the Rust engine re-asserts (opening.rs, mod.rs DAY1_END=7240, tests.rs). Uniform scale breaks TURN_RADIUS=2/BELT_WIDTH=1.40/validation gaps/router grid cap. Rigid translation = coordinated multi-file rebake.
- Hall 80x56m is load-bearing for the DESIGN: forgeHall (crane 57x18, shops, reserve, roads), F1-F4 kit, Security pen/boom axis x~128, Dispatch D3->receiving->accumulator, Theatre 26.75m screen wall, Logistics G2 wall, all stations/anchors/contact/queue/reviewPaths/view coords. forge volume literally says "Retain the 80x56m repair hall, 50m line, 15m roof." Shrinking invalidates F* + T*/G* kits + Security fixtures.
- Independent of Forge size: Lobby, Weaving, Brewery, Cortex, pipe galleries (but compact plan.json deletes all four).
=> RESOLUTION: keep the 80x56m hall as the Forge room; place the UNCHANGED compact 20x18m conveyor inside it as a positioned sub-layout (local 0..20/0..18 frame kept; ORIGIN offset at render/projection boundary). Pattern already exists: model.mjs ORIGIN=[74.75,138.25], intercoms.json carries BOTH compact + approved-factory/day-one-3 layouts.
- Design challenge to solve in Phase 1: conveyor gate->east span is 10.4m vs hall's 26.75m, so connections (Security gate / Theatre / Logistics / truck) need transfers or repositioning to align; shift choreography absolute waypoints must reconcile with the hall Security pen.
- Independent drift to fix: Theatre volume text matches neither source; compact `fit` berth sits in Forge vs approved G4 commissioning in Logistics; factory_rooms.py renders day-one-geometry.json (must regenerate derived file + SVG, not just edit canonical).

## Tooling applied (owner-approved 2026-12-27)
- H1: ~/.qwen/settings.json tools.todoWrite.enabled=true (needs /exit + relaunch to expose todo_write).
- M1: fastModel=qwen3.8-flash (AUTO classifier Stage 1 fast path).
- M2: +2 permissions.autoMode.hints.allow (regen exports; level-design checks). softDeny/hardDeny intact; secret + 13 models untouched.
- H2: Makefile loopforge-design (regen chain) + loopforge-design-check (aggregate --check). VERIFIED PASSING. Excludes ENGINE-owned compile-days-one.mjs.
- H3: Makefile loopforge-browser-check; host Playwright 1.58.2 already at ~/.local/share/loopforge-host-browser (chromium 1208 cached, headless launch OK). Browser suite RUNS on host.
- BASELINE FINDING (pre-existing on master, NOT from my changes): check.browser.mjs resize() truck-call assertion fails — clock reads "9.00 s" after 8s fast-forward, expected /^8\.00 s/ (line ~138). Published level-design-studio == source (all SAME), so it is a check-vs-behavior drift, not staleness. Needs reconciliation during convergence (or a separate fix); baseline is not fully green.
- These Makefile/settings changes are uncommitted; Makefile goes via host-direct PR (owner merges).

## Open decisions
- Connection alignment approach (transfers vs reposition vs re-cut portals) — to design + present in Phase 1 reconciled layout.
## Status 2026-12-29 (single canonical viewer bundle, PR #250)
Delivered: KVP live profile; TS study sims + duplicate design playback retired; spatial modules generated from canonical with --check; unified playback route with art/overhead/plan/conveyor × rehearsal/playthrough; cross-view step_hash guard in engine browser check; authoring sim in engine/tools/authoring; campaign point rebase generator.
Parked: canonical tech doorway span alignment (owner circulation decision; skipped floor test); compact yard queue/entrance rebaseline + canonical yard apron (blocks cargo test --test game, parity.cjs campaign case, Day-2 bell journey). See ENGINE MASTER Current handoff 29 Dec 2026.

## Status 2026-12-30 (single canonical viewer bundle, PR #250)
Legacy campaign session RETIRED (07ee2570): one days simulation behind KVP; BDI preserved as the Days 2+ admission foundation (bdi.rs + Actor beliefs/commitments; days agents carry mind: Actor). Unattended Day-1 bell now passes via a deterministic opportunity policy (cargo test --test game); days-parity 7247/31659, days-music, socket-test, jest 538/538, tsc clean. Classic canvas overhead presenter ("Classic") landed; Studio SVG presenter ("Studio") in flight. All styles available in the board #floor-layout embed via the unified viewer toggle.
