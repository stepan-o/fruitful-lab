# Loopforge campaign engine

ENGINE MASTER owns this crate, its KVP schema, the browser integration and the default [ENGINE Studio brief](https://www.fruitfulab.net/stepanoskin/loopforge/design/studio/engine-master). The ordinary game menu uses the WebAssembly build. The native executable can replay the same Rust implementation, authored opportunities and geometry.

## Ordinary Days 1–3 campaign

Open `/stepanoskin/loopforge/play` and choose **Enter factory**. The live camera opens at the start of LEVEL’s revised yard walk. Both pickups, the four-brain load, the optional truck and the Medium request lead to blackout, both morning postings and the Day 3 bell. **Main menu → Saved shifts and comparisons** holds tab saves and named copies for replay from either morning or an admitted decision.

The browser worker boots the existing Days episode with host op 6. It negotiates `loopforge_days_1_3_1` and verifies the run, seed, preset, content, render specification and build. Rust runs at 20 Hz and owns the clock, opportunities, clearance, receipts, wear, custody and production. The browser projects current public frames through the existing factory camera and sprite bank. The LEVEL authoring compiler produces the Rust score and compact floor specification, plus the registration track for the built-in painter. The track supplies presentation poses and props. The worker still verifies the Rust snapshot or diff for every publicly displayed state.

Journal v3 binds the build, effective morning values, input history and both cursor and head hashes. The game stores independent slot labels and bookmarks in `loopforge.campaign.slots.1` and reads compatible carried Days slots. Earlier layout journals stay at their existing keys. Bookmark replay validates artifact bytes and the expected bookmark hash. The morning tuning control submits the full effective value object and comparison name on the Rust appointment opportunity.

## Focused offline checks

In the guest checkout, source `/etc/loopforge-game/environment` for Node and Playwright.

```sh
node apps/lab/engine/tools/compile-days-one.mjs
/usr/local/bin/loopforge-game-check contract
node apps/lab/engine/days-browser.cjs http://127.0.0.1:3204 1366 /path/to/evidence LIMEN
node apps/lab/engine/days-browser.cjs http://127.0.0.1:3204 390 /path/to/evidence STILETTO
```

Supply the local review host to the candidate-owned browser driver. It uses a single **Enter factory** gesture, the ordinary transport at 1× and visible buttons and selects. Captures and sampled independent hashes go to the requested evidence directory. The installed independent viewport driver still refers to the superseded launcher. SECURITY maintains its update.

From `apps/lab/engine`, the pinned `bash build.sh` rebuilds the native replay binary and the tracked Wasm together when kernel sources or content change. The parity drivers compare those two builds, so never run them against a stale native binary. The dialogue-safe native protocol cases are `negotiation_and_resync`, `idempotent_input_and_artifact_seek` and `evidence_and_priority_change_admission`. Run each by exact case name. Use the individually qualified `days::tests` and `days::speech::tests` cases for private receipts and custody. The focused development parity driver accepts `node days-parity.cjs 314 LIMEN protocol_important` and `node days-parity.cjs 314 STILETTO`. Its optional truck takes also include `none`, `311.45` and `336.7`.

## KVP and replay

Read [KVP-0001](https://github.com/stepan-o/loopforge/blob/master/docs/sim5/SOPs/KVP-0001.md), its semantics and canonicalization companions and the [v0.1 export layout](https://github.com/stepan-o/loopforge/blob/master/docs/kvp_export_layout_v0_1.md) before changing the contract. The shipped schema uses integer millimetres, integer ticks and integer subunits for rates or animation progress. Projected object keys are schema-defined ASCII. The state hash is SHA-256 of canonical UTF-8 JSON over the selected channels. Actor, item and event order and the emitted patch order are deterministic. Private beliefs and camera effects stay outside the hash domain.

LIVE supports WORLD, AGENTS, ITEMS and EVENTS with ON_JOIN, DIFF_ONLY and NONE. After a join or recovery the host waits for the verified baseline receipt. The local adapter acknowledges it through the host binding. The WebSocket viewer can submit a VIEW_CONTROL with the BASELINE_APPLIED hint and the matching tick and step hash. Unknown message kinds, reserved channels and invalid policy values fail closed.

A kernel-hosted seek negotiates ARTIFACTS. Its manifest identifies a keyframe, one record per adjacent tick, the half-open window, anchors, render specification and SHA-256 integrity map. The viewer follows manifest pointers and validates record bytes and the reconstructed state. The local worker resolves content-addressed artifact URLs through a separate read binding. The native host serves the corresponding records over HTTP. Live recovery sends a new snapshot. Replay recovery returns an artifact pointer.

The native host retains the earlier kernel profile for historical fixtures and the migration contract. Use the individually approved commands above for this campaign. The studio’s historical first-turn, sprite and Days 2–4 studies retain their own sources.

For native review, `cargo run --release -- serve 3008` reports the loopback WebSocket and artifact HTTP addresses. `cargo run --release -- export journal.json new-run-directory` exports the supported earlier journal format to an offline manifest and state records. The Days v3 browser and development driver use the pinned host restore and replay services.
