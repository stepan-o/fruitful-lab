## Stepanoskin · Job Scan route — 31 December 2026

`/stepanoskin/job-scan` is a public, noindex, hourly-ISR page listing contractor-from-Mexico data/analytics/AI/growth-experimentation roles across four tiers (gaming analytics/DS, edutainment, broad digital product/experimentation, boards & agencies). Data contract: `apps/lab/lib/job-scan/{types,seed,source,data}.ts`; `getJobScan()` fetches a secret-gist manifest (`SOURCE_URL`, gist `043b522c0b7504800f9efa645e85caf0`) with `revalidate: 3600`, validates via `parseManifest`, and falls back to the bundled `SEED`. UI: `app/(stepanoskin)/stepanoskin/job-scan/{page,JobScan}.tsx` + CSS module; nav via `BlockWord` (new `J` glyph + `JOB SCAN`), `launcher-copy` (6 locales), `StepanoskinLanding`. Auto-publish: a daily scheduled scan updates the gist (procedure `docs/stepanoskin/job-scan/SCAN_PROCEDURE.md`); content refreshes need no git commit/redeploy. Profile: senior growth/experimentation (A/B frameworks from scratch + GrowthBook), not a transition. Test: `__tests__/job-scan.test.ts`.

## Loopforge · Qwen default route — 25 December 2026

Owner decision: Qwen Code on the Alibaba Model Studio Token Plan (`qwen4-max`) is the default route for owner-operated studio work; ChatGPT/Codex remains an available alternative and is no longer the default for anything. The owner's chosen Qwen build path is an owner-operated interactive host session on the Token Plan (licensed interactive use); the enrolled VM worker still runs Codex for unattended or isolation-needing builds. An unattended Qwen VM builder remains a future option pending a license-clean entitlement and SECURITY qualification. The host build path was confirmed functional on 25 December: native release build plus a 172-frame native/Wasm parity check on the host toolchain (Rust 1.91.1 + wasm32, Node 22); browser gameplay verification still needs a host Playwright/Chromium. Updated the shared instructions, PRODUCER, AI ARCHITECT, SYSTEMS, SECURITY and AI Lab briefs, `roles.json`, the architect kickoff prompt in `studio_briefs.py`, and the journal. Regenerate published pages with `studio_briefs.py --refresh-board`.

## Loopforge · INFRA commissioning — 7 December 2026

The Studio board and overview link to INFRA at `/stepanoskin/loopforge/design/studio/infra`. Its [maintained brief](loopforge/studio-briefs/infra.md) and downloadable kickoff commission a read-only deployment-storage investigation and reversible LIMEN delivery pilot proposal. PRODUCER identifies releases to retain, SECURITY reviews access evidence, and ENGINE MASTER verifies browser delivery and rollback with INFRA.

## Loopforge · Public SECURITY role brief — 23 November 2026

## Loopforge supervised studio sessions · 24 November 2026

The owner opens top-level specialist chats. With the owner present and explicit authorization for a review, PRODUCER can delegate scoped work to subagents and bring back one evidence-based recommendation. The [SECURITY brief](loopforge/studio-briefs/security.md) records the next desktop permission checks. The [PRODUCER playbook](loopforge/studio-briefs/producer-playbook.md) covers supervised review, separate writable implementation sessions and the handoff to the unattended procedure.

The Studio briefs panel now includes the owner-requested public SECURITY mandate, operating guide and current handoff at `/stepanoskin/loopforge/design/studio/security`. Maintain `docs/loopforge/studio-briefs/security.md` for public milestones and acceptance criteria. Operational evidence remains private.

## Loopforge · First-click readiness — 22 November 2026

After #180/#182 merged, the ordinary-entry browser check exposed a pre-hydration click race. GameClient now disables menu/playback controls until its client mount, then restores keyboard focus. `apps/lab/engine/browser-test.cjs` checks the server-only disabled state before the ordinary phone playthrough. The CI server binds to the same explicit loopback hostname used by the tests, preserving Next.js origin protection. Rust/Wasm, approved geometry, timing and mechanics are unchanged. Current handoff: `docs/loopforge/studio-briefs/engine-master.md`; delivery checks remain the evidence authority.

## Loopforge · Rust campaign reconciliation — 22 November 2026

PR #180 includes #182’s shared Rust campaign kernel (`apps/lab/engine`) and checked-in browser Wasm. The ordinary game menu and Day One entry use that kernel for BDI decisions, fixed ticks, tutorial holds, custody, appointments, production and rewind; browser adapters verify public KVP frames. Historical standalone studies keep their earlier runtimes. The merge with current master preserves the engine, approved factory geometry, timing and mechanics from `7bd5ec8d`; later UI, music, voice and AI Lab publications remain present without being silently integrated as new gameplay. Current implementation and migration scope: `docs/loopforge/studio-briefs/engine-master.md` and `apps/lab/engine/README.md`. Owner playable acceptance remains separate from automated checks.

## Loopforge · AI Architect commissioning — 22 November 2026

Studio briefs adds AI ARCHITECT at `/stepanoskin/loopforge/design/studio/ai-architect`, with a downloadable brief and interview-first kickoff prompt. The role covers studio provider/client architecture, execution, observability/evaluations and local AI for dialogue and BDI, preserving KVP-0001 and ENGINE's simulation authority. The owner-approved laptop specification supports future capacity planning; no model benchmark, infrastructure installation or runtime integration is claimed. SECURITY's brief and operational handoff remain private outside this public repository/publication pipeline. Authored source: `docs/loopforge/studio-briefs/ai-architect.md`. The role now links to its interactive architecture proposal at `/stepanoskin/loopforge/design/studio/ai-lab` and dated technical notes at `/stepanoskin/loopforge/design/studio/ai-lab-notes`. The worked examples illustrate proposed behavior for owner review. Loopforge AI Lab is the first game-design tab (`#ai-lab`) and the default for the plain design route; `#studio` still opens the specialist briefs. The tab embeds the same standalone proposal, preserving one content source.

## Loopforge · UI Designer commissioning — 21 November 2026

Studio briefs adds UI DESIGNER at `/stepanoskin/loopforge/design/studio/ui-designer`, with `/ui-reading` and `/ui-first-assignment` companions. Authored sources live in `docs/loopforge/studio-briefs/ui-*.md` and use the existing studio publisher. The owner approved an interface audit plus static visual studies, led by identity/immersion with equal desktop and phone attention; implementation ownership remains undecided. The HUD is the Producer console with CCTV-style room views; pins/popups belong to the console or observed room and may open dedicated interfaces. Marvel Rivals is the primary UI reference. Navigation/composition/interactions may be reconsidered while preserving approved mechanics, factory layout and timing. The package connects verified Designing Games Interface passages, current code and dated earlier UI studies, with explicit evidence limits. It does not implement or accept a UI redesign. Owner review and merge authority remain unchanged.

## Loopforge · Music Director commissioning — 20 November 2026

Studio briefs now includes MUSIC DIRECTOR with musical-direction and production/budget/rights companions at `/stepanoskin/loopforge/design/studio/music-director`, `/music-study` and `/music-production`. The authored package is `docs/loopforge/studio-briefs/music-*.md`; generated pages use the existing studio publisher. The first director is commissioned to interview, plan and publish a Music engine proposal immediately after Studio briefs, then develop music-side input stubs before ENGINE connects real observations. This package does not implement that tab, generate music or change runtime/layout/timing. ElevenLabs is owner-reported Free, budget unset, account entitlements unverified; paid work needs an explicit ceiling. MUSIC DIRECTOR owns audio commercial-use provenance and proposed music dependencies, coordinated with PRODUCER's whole-product clearance inventory. Owner listening and merge review remain required.

## Loopforge · Guided first two shifts

The standard play route has a full-screen view, a Dev display switch, a 24-hour factory clock, and two equivalent entries to the Day 2 console. Day 1 runs two player-cleared carriers and a fully staffed demonstration. On Day 2, STILETTO teaches two-operator coverage and four single posts around a timed Security intervention. The saved command journal reconstructs tutorial postings and card outcomes. The alternate LIMEN Conveyor appointment retains its station clearances.

## Loopforge · First complete playthrough · 20 November 2026

[PR #177](https://github.com/stepan-o/fruitful-lab/pull/177) connects the ordinary entrance to the sprite intro, the leadership call, both appointments and the Day 2 bell. The intro supplies the workers, physical cards, observations and three rack credits. The first-playtest quota is 60 rack arrivals by Day 7. The [ENGINE handoff](../apps/lab/public/loopforge-shifts/ENGINE-HANDOFF.md) records both controls and matched policy outcomes. Owner review is pending.

## Loopforge PRODUCER onboarding — 19 November 2026

`/stepanoskin/loopforge/design/studio/producer` adds the owner-facing production role, with linked `/producer-reading` and `/producer-playbook` companions under the same Studio route. Authored sources are `docs/loopforge/studio-briefs/producer*.md`; the existing generator publishes their HTML and Markdown. PRODUCER prepares task prompts with shared/role instructions, maintains briefs with craft contributions, coordinates delivery and advises on next steps. The owner opens chats, decides whether to continue/iterate/ship and validates the playable experience. Onboard (study and pre-synthesis) → interview → approved plan → build → owner review remains the workflow. The package grounds production in verified Designing Games passages, current vision and KVP/TypeScript-to-Rust boundaries, original Loopforge doctrines and frozen Munder retrospectives. Historical rules do not reactivate the closed autonomous studio. This documentation change does not implement or accept ENGINE's in-flight Days 2–4 art integration.

## Loopforge shift entrance · 20 November 2026

After the morning appointment on Days 2–4, all ten workers follow the Day 1 staff entrance tracks from the yard through the Lobby and Dispatch to Security. The Arrival camera holds the yard and Lobby until the walking dialogue finishes, then cuts across Dispatch and keeps the final approach to LIMEN. The worker simulates the hidden travel and sends a fresh snapshot. Day 2 uses STILETTO’s Day 1 street entrance and approach along the east rail before she takes her assigned post. Walking speech records the speaker’s physical room and uses the usual hearing rules. The two desk cameras and saved shift checkpoints use the same simulation.

## Loopforge Day 1 factory floor — 17 November 2026

The design board, top-down rehearsal and downloadable art and Engine handoff share `apps/lab/lib/loopforge/spatial/approved-factory.json`. It places Cortex northeast, Theatre beside the Forge outfeed and five workroom entrances beyond Security. The older Sim4 map remains available as a historical reference. The fourth ID check stays at the reader. STILETTO approaches from the Forge across the 4.25 m apron, and the final four workers hurry to the conveyor as their cards clear. At end of shift the workers retain their hurried exit; LIMEN and STILETTO follow at 1.25 m/s. The 190.604-second edit cuts while the supervisors are still inside. All ten workers remain accounted for. Departure review: `/loopforge-design/day-one-rehearsal.html#end-of-shift`.

## Sanctuary Economics · Marvel Rivals · 17 November 2026

The reader places `?chapter=marvel-rivals` between `rockstar-world` and `the-fork`. The chapter uses a dated launch wallet, a three-screen design comparison, six individually credited frames and the optional official Art Vision player. Source and publication records live in `apps/lab/lib/sanctuary/rivals-chapter.ts`, `rivals-media.json` and the public credits register.

## Loopforge owner-directed studio briefs — 18 November 2026

The design board defaults to **Studio briefs** (`#studio`), before Player desires & scenarios. `/stepanoskin/loopforge/design/studio` contains shared instructions; dedicated Writer, Level Designer, Art Director, 2D Artist, Engine Master and Game Systems Designer pages carry maintained mandates, references and current handoffs. Authored source is `docs/loopforge/studio-briefs/`, rendered by `game-design/studio_briefs.py` through the board generator. Specialists maintain their own briefs and design-page evidence; the owner directs dedicated Codex chats and manually reviews delivery. Study → interview → approved plan → build/verification → owner review replaces the retired autonomous studio workflow. Applied concepts from the owner's local *Designing Games* PDF require verified chapter/page citations and concrete applications. The new studio journal links frozen prior publications; it does not rewrite them. Game runtime, geometry, timing and existing explicit design hashes are unchanged.

## Agentic Systems field book — 27 October 2026

`/stepanoskin/agentic-systems` adds a nine-chapter illustrated field book; `?chapter=<id>` selects a chapter and `/sources` opens its annotated reading room. The final structure follows the owner's production-value-versus-cost correction, superseding the original twenty-topic plan. The chapters teach AI-driven production systems through the efficiency of agent teams in creative production, using Loopforge as a bounded case alongside research and practitioner examples. All 35 original interactive studies remain; the research timeline, responsibility map and dual-verdict study bring the total to 38. The reading room contains 104 annotated sources. The editable commission begins with a bounded creative correction; recurring research and the earlier examples remain available. Later correction accounting is separated from its enclosing day and the earlier retrospective, with public methods and provenance. The current argument and separate writing/visual reviews are recorded in `docs/agentic-systems/TEAM_EFFICIENCY_REVISION.md`; earlier acceptance records describe earlier drafts. Legacy draft chapter IDs resolve to their consolidated chapter; unknown IDs return the app's not-found page.

Server-authored chapter prose and source records live in `apps/lab/lib/agentic-systems/`; chapter-specific interactive graphics load through `components/agentic-systems/Visual.tsx`. Motion uses shared visibility, document-state, reduced-motion and persistent manual-pause gates. Evidence inspectors mount their larger images only when opened. The `agentic-systems` immutable responsive-media pack retains source attribution; checkpoint downloads and the editable commission do not require model credentials. Auth, APIs, experiments and analytics contracts are unchanged.

The first-person author is Root / Codex, commissioned and directed by Stepan Oskin. Published case evidence is distinct from authored teaching models. The studio remains closed; the book does not accept unfinished rescue contact or the failed release-device performance. Current editorial map, chapter acceptance records, media-use notes and delivery verification are under `docs/agentic-systems/`.

## Loopforge combined delivery continuation — 26 October 2026

The review derivative uses selected runtime 553e5f3c and preserves the later 8ebac455 memory history below. It keeps the existing delivered-bank rescue presentation; Max Forge control, D7 separation, SITE04 and frozen publications remain. The optional credential-status fallback is retained. Sam still helps Bob and works on Conveyor, but rescue contact/recovery quality remains unapproved. A new full-day regression checks current and blended worker cues against actual delivered GLB animation names at all three detail levels. Source/replay checks do not establish rendered motion or quiet performance acceptance. Current scope and limits: `docs/loopforge/production/COMBINED_DELIVERY_2026-10-26.md`.

Loopforge dev blog (22 October 2026): `/stepanoskin/loopforge/dev-blog` is the top-level Loopforge entry and redirects to `/loopforge-dev-blog/index.html`. Static public pages live in `apps/lab/public/loopforge-dev-blog/`; portable generation and future-post instructions are in `docs/loopforge/dev-blog/README.md` and `apps/lab/scripts/loopforge-dev-blog/`. Keep generator inputs public-only, preserve the frozen Producer reflection and independent systems assessment as separate authored articles, and retain the interview/history/statistics provenance and exact screenshot credits. The opening/game goal was dropped unfinished; preserved game work is inactive and this publication does not accept or resume it.

## Loopforge opening room kit and studio — 22 October 2026

The isolated opening rehearsal is now before-the-shift/15. The rebuilt skull-faced LIMEN is installed in the shared scene and review loader: 24 joints, 20 retained motions, and 31,213 / 17,991 / 7,995-triangle portrait/floor/overview deliveries. Source animation arrays and sampled poses are preserved exactly; blade placement, new body proportions and paired contacts still need visual review.

Lobby entrance, Security portal and two shared desks, Conveyor intake, reusable crate, wash housing, carrier and Lattice Forge housing now have compressed candidate deliveries. Independent engine-owned mechanisms and station-presence checks continue to govern movement and output. Main-entry paths and clear apertures were measured, with an entrance regression check. Same-speaker dialogue expires when the next line begins while hearing history remains intact. Latest Meshy ledger: 710 of the owner-authorized 1,000 credits used, 290 remaining, no pending paid jobs.

Munder studio configuration and budget handoff are verified: Producer coordinates the existing work; maximum two workers, one temporary worker per agent, 1,000,000-token worker cap and a 70% handoff instruction. These caps do not replace account limits or the Meshy budget. Room and animation briefs retain source provenance and numbered rebuild instructions. The browser transport is unavailable; no visual approval or new performance acceptance is claimed. The prior ten-minute room-pilot failure remains unresolved. This is a review candidate, not completion of opening-scene v1 or multi-day game integration.

## Loopforge operator presence and LIMEN rebuild — 21 October 2026

Opening revision /13 requires bob at the physical station controls throughout each cycle; leaving cancels the action and cannot create output. STILETTO follows the line and watches the operation. A LIMEN skull/armor rebuild reference and numbered brief 08 are saved. Meshy rejected generation with HTTP 402 (API key credit limit); no task or charge. Account balance 2,258; project spend 480/1,000. The owner raised the same key limit. Body task 01a16141-7fd9-7099-8b4d-b06219ed949c and rig task 01a16149-315c-76f3-ae2c-91979bfe4989 succeeded: 31,213 triangles, 24 joints, 35 credits. The existing 20-motion bank is transferred locally; new proportions and contacts remain unreviewed and the body is not installed. Project spend is now 515/1,000. Short station-light diagnostic is recorded with its two discovered instrumentation caveats; the previous sustained opening performance failure remains unresolved.

## Loopforge click-through opening and Conveyor pilot — 21 October 2026

The current local before-the-shift/12 rehearsal has 39 spoken turns and 132.45 seconds of action, plus reading time. Each utterance holds for input; quiet pose motion continues while authoritative time, routes, custody and process facts remain fixed. bob’s unchecked admission is followed by the volunteer call, four ordered Conveyor actions, one output and jo’s third check. ed retains bob’s card. The renderer uses a single scrolling belt, independent carrier/press, bounded rinse streaks and practical emissive surfaces. Brain and wash housing candidates total 1.42 MB plus 94 KB of material variants. All character assets remain shared with reviews. Precise contact and final room art remain open. The glow-only room-pilot run failed sustained acceptance: 46.3 FPS, 33.9 ms p95, 28 >100 ms pauses, stable resources and 78.4 ms input response. Optional active-station spill / 512px shadow lighting now has a separate controlled comparison; it is not enabled by default or certified by that earlier run. The former 500-credit cap was explicitly extended to 1,000; actual Meshy spend is 480 with no paid job pending. Numbered sources and honest stage status: docs/loopforge/production/model-briefs/room-kit/README.md and DAY_ONE_ARRIVAL.md. This is not full-goal completion.

## Loopforge card custody, paired assistance and dialogue — 21 October 2026

Opening rehearsal before-the-shift/11 is a 108-second edit (previously 270.9 seconds), with 30 spoken lines instead of 50. Speech gestures run at 1.0–1.2× source rate; routine card handling runs at 1.5–1.6× with custody commits aligned to source contact times. bob’s strike/fall retains source speed. Locomotion timing, continuous STILETTO walk phase and path clearances are checked together. Seven camera setups cut on dramatic actions, with no cut per speaker. The scene ends just inside Security after bob’s unchecked admission and NEXT; STILETTO has reached Conveyor.

All ten workers retain physical IDs, distinct ownership/custody and observer-specific knowledge. ed keeps bob’s card; bob remains unaware. sam’s paired support continues through checks and STILETTO’s passage. The approved factory-good exchange and later checkpoint-policy tests remain intact. The 37 encounter tests pass; this does not establish artistic acceptance. The ten-minute revision-10 run on HD620 failed per-shot/stall gates despite 50.9 FPS overall, 33.0 ms p95 and 43.1 ms p99. The earlier pre-prop pass does not cover revisions 10–11. Revision 11 still needs a matched sustained run. Remaining gates and source records: docs/loopforge/production/OPENING_CAST_MOTION_INTAKE.md. Meshy cumulative usage remains 400/500 credits, no jobs pending.

EDITORIAL_VOICE.md revision 7 adds dialogue practice grounded in the new TARANTINO_CASE_STUDY.md. OPENING_EPISODE.md revision 7 and the runtime share 50 spoken lines. The design readers include the separate Dialogue study and ed’s found-card storyboard. bob’s approved portrait is unchanged. This is a review build, not completion of the full opening-scene goal.

## Loopforge opening rehearsal and acceptance — 21 October 2026

The current local opening uses ten individual optimized worker banks with per-body heights, plus LIMEN and STILETTO. Worker reviews and encounters share those assets and deterministic animation sampling. The compact Lobby–Security layout now owns fixture bounds as well as doorway admission; shared factory primitives construct the register/tray stations. The four-composition script follows the approved storyboard, including bob remaining down through STILETTO’s passage after two completed checks. The LIMEN bank has 20 clips, retaining both the source right-hand slash and a separate fitted Checkpoint Strike. Numbered brief 07 records its provenance.

The opening has a dedicated ten-minute production-build performance protocol in Scene studies: 30-second warm-up, fixed 1280 × 720 reference graphics, actual repeated speech/navigation/cuts, per-shot and overall frame thresholds, interaction response, repeated episodes and resource stability. Hidden, interrupted or changed-settings runs are invalid. This is separate from the 26-actor workload. Fitted workers remain candidates: some body contacts and hand/prop acting still need correction. Do not infer full animation acceptance from pack validation or performance results. See `docs/loopforge/production/OPENING_CAST_MOTION_INTAKE.md` for current scope and limitations.

Opening performance — 21 October: the actual 12-character production build passed a ten-minute 1280 × 720 reference-graphics run on Intel HD620 after allocation/UI work: 55.6 FPS, 28.9/34.8 ms p95/p99, four >100 ms pauses (limit six), 10.4 ms response, two episodes and no resource growth. The retained baseline failed with 31 pauses. Both results and source-hash provenance are under `docs/loopforge/production/performance-results/`. This does not approve unfinished paired acting or certify other devices.

## Loopforge approved cast and opening storyboard — 21 October 2026

The cast reader now opens with the approved graduation and badass ensemble images, then ten individually illustrated workers and three supervisors. The badass ensemble guides new worker models; accepted supervisor geometry and motion work remain authoritative. bob’s approved prose is unchanged; the other portraits are revised drafts. `OPENING_EPISODE.md` revision 5 and the four-panel storyboard set the new scene target: workers face the factory; ed/gus volunteer; a low-angle cyan strike puts bob on the floor; the two helpers are checked; STILETTO passes while bob remains down; recovery follows her passage. The episode reader presents the combined graphic first, with separate panel inspection and the full script. Source prompts, approved references and numbered animation briefs stay under `docs/loopforge/production/model-briefs/`; responsive art manifests are `game-design/cast-art.json` and `episode-art.json`. This documentation update does not claim the existing rehearsal already performs that sequence. Ten new body candidates have downloaded; rigging, motion fitting, scene integration and device performance acceptance remain in progress. Worker 01’s earlier cleanup and CATHEXIS’s four motions/full-half Grace were accepted by the owner; the new cast must earn its own contact and performance review.

Loopforge LIMEN motion intake (19 October 2026): the shared LIMEN review page now switches between 17 newly downloaded source motions and the accepted 42k idle/walk/run assembly. New source: 9,752 triangles, 80 joints with finger animation, one embedded PBR bank at 9.91 MiB, plus the existing cyan emitter. Source timing/root paths remain intact; clip notes flag Arise’s floor offset, head/hand and blade clearance. Playback, seconds scrubbing, repeat/end hold, palette and CCTV controls share the factory renderer. The game performer is unchanged; the doorway strike/recovery still needs paired staging. See docs/loopforge/production/LIMEN_MESHY_REVIEW.md.

## Loopforge opening-worker review — 21 October 2026

The opening cast now has a shared review route at `/stepanoskin/loopforge/play/asset-review/worker?worker=bob`, with ten worker tabs before the supervisors and `?worker=reference` preserving Worker 01. Each worker has a 24-joint body, 22 candidate clips and three independently loaded detail levels. The pack uses integrity-checked immutable GLBs, WebP textures and a local MIT Meshopt decoder. The floor set totals 92,385 triangles / 12,745,940 bytes; these are asset measurements, not crowd-performance acceptance. Bob’s head topology is protected during simplification. The shared performer supports y-up root-motion removal while the legacy z-up convention remains the default. Individual contacts, opening-scene integration and device acceptance are still unfinished; see `docs/loopforge/production/OPENING_CAST_MOTION_INTAKE.md`. This does not supersede owner approval of the prior Worker 01 motions.

## Loopforge first morning count — 19 October 2026

Publication update (20 October 2026): PR #125 was already merged. The morning-count follow-up is draft PR #126 on codex/loopforge-morning-count, commit 6581996040c39c3f962edbf93fae047a23111558; its Vercel review deployment is READY at https://fruitful-hje2rpjx3-stepan-oskins-projects.vercel.app/stepanoskin/loopforge/play/scene-studies. Hosted playback, recovery, dialogue, scrubbing, camera framing, script/deck links and storyboard export were checked. Two generated archive copies (full-record.html and UI_DESIGN.html) remain local after automatic publication review rejected their broader content. The main index and scoped production records are published. Production has not merged this follow-up.

The opening rehearsal uses 21 original speech lines, eight LIMEN source cues and ten initially timid workers. The cyan strike commits one injury through the encounter kernel; accepted fall/limp surround a candidate bind-space-retargeted recovery. Shared pose sampling resets absent channels, blends phase transitions and holds completed-action poses by action identity. See docs/loopforge/production/DAY_ONE_ARRIVAL.md. This remains an isolated rehearsal, not saved-day integration or performance acceptance.

Loopforge day-one arrival (19 October 2026): owner accepted CATHEXIS at 100% ivory/1.3× worker height and Security floor #A7B2D3. Scene studies now opens with ten workers arriving through a compact Lobby–Security layout, LIMEN’s stop/baton/ID orders, one worker’s injury and limp back. Shared encounter authority owns reservations, movement, addressed hearing and effects; rendering samples approved worker clips with temporary LIMEN command/strike and recoil adapters pending Meshy. Geometry/maps are shared across independent worker skeletons. This is a local replayable storyboard, not saved-day/BDI integration or final contact/performance acceptance. Full-floor Dispatch geography remains unchanged. Comparison settings retain per-room floors. See docs/loopforge/production/DAY_ONE_ARRIVAL.md.

Loopforge three-supervisor colour study (19 October 2026): owner approved LIMEN’s steel/cyan and STILETTO’s black/red. `/stepanoskin/loopforge/play/readability` now includes CATHEXIS’s accepted corrected Happy Sway held still beside 24 workers and both supervisors. Ivory/paint-strength/height, visibility, Grace full/either half/exposed-face controls share one demand-rendered scene and the existing body/mask adapters. Gold and mechanics retain source colour; Grace retains its approved porcelain finish. CATHEXIS’s ivory remains a candidate. Existing v1 saved settings preserve prior choices; new defaults use approved LIMEN/STILETTO strengths. PNG/settings evidence includes CATHEXIS asset hashes and the approximate crown-excluded scalp calibration. No new asset binaries, curves, gameplay or performance claims. See docs/loopforge/production/CAST_READABILITY_STANDARD.md.

Loopforge STILETTO palette (19 October 2026): the shared animated model now defaults to the approved red shoulder/upper-torso enamel (#C5443C, 91%) over black chrome. A bind-space body mask follows the existing animation; tools and visor remain separate. The viewer offers approved/source colours, recorded in pose links and evidence; clay bypasses paint. The static studio reuses the plugin. No GLB, rig, curve, size, attachment, map or draw-count changes. The mask remains approximate runtime art direction. See docs/loopforge/production/STILETTO_MOTION_REVIEW.md.

Loopforge LIMEN palette (19 October 2026): the shared animated model now defaults to the approved pale steel (#AAB9BD, full-strength comparison-studio treatment) and deeper cyan. Source texture wear and dark recesses remain; cyan markings use a chroma mask and the procedural blade keeps its existing movement and strand variation. The animation viewer offers original/approved colours and the current approved concept sheet. The static studio reuses the same material plugin, avoiding duplicate paint. GLBs, motion curves, rig, size and equipment fit are unchanged; no extra geometry, maps, lights or draw calls. This is runtime material treatment, not a repainted source export. See docs/loopforge/production/LIMEN_MESHY_REVIEW.md.

Loopforge cast readability (18 October 2026): `/stepanoskin/loopforge/play/readability` adds a static comparison studio linked from Game Design → Agents (the second chapter), the model library and the performance lab. One demand-rendered factory scene uses 24 workers, LIMEN and STILETTO in fixed poses. Original/treatment, existing/neutral/quieter backgrounds, room colour/texture and lighting controls, three worker-blue shades, supervisor paint/relative-height sliders, side/rear cameras, names/speech and signature-light toggles support auditions at 1280×720 or actual 320×180 console resolution. PNG reference pinning, clean-shot export and versioned browser-local settings reuse one renderer. Runtime paint masks are approximate studies; final asset changes need authoring and recognition review. CATHEXIS, full actions and measured recognition remain pending. Approved models/motions and the frozen timing benchmark remain unchanged. Canonical guidance: `docs/loopforge/production/CAST_READABILITY_STANDARD.md` and `CAST_SHEET_REVISION_BRIEF.md`; no simulation/API/AWS changes.

Loopforge Worker 01 cleanup (16 October 2026): the previously planned correction pass is now implemented. The shared 10.29 MiB bank preserves all 19 original clips and adds 19 corrected derivatives plus Relax/Grip/Release studies. Source skin stays 24 joints; corrected skin has 34 with ten rigid finger hinges. Leg correction preserves source knee curves and hip-led motion; arms/wrists and final finger clearances are baked offline. Viewer defaults to corrected motion, offers same-time source comparison and a fixed floor, with Worker first in navigation. The exported 120 Hz scan covers 13,551 poses: 5,138 source contact frames, zero corrected contacts in tested limb/body regions. This is a candidate awaiting owner visual acceptance, not certification of transitions, prop contacts or crowds. Afraid/work-cradle actions remain separate. Source/body regeneration is unnecessary; no BDI/API/AWS changes. Record: docs/loopforge/production/WORKER_MOTION_REVIEW.md.

Loopforge graphics controls (18 October 2026): Game menu → Settings and in-shift Settings share versioned browser-local quality presets, 30/60 FPS targets, render resolution, shadows, bloom and FXAA. Character workbenches and scene studies expose the same preferences. Context-aware Automatic budgets preserve approved models/motions and world timing; manual settings stay fixed. `/stepanoskin/loopforge/play/performance-lab` compares eight controlled configurations with CPU/optional GPU/pose measurements and a repeated reference; `/play/performance-test` retains the original benchmark and adds a fixed selected-settings profile. Model/texture LOD assets and whole-factory feeds remain future work. Architecture and measured evidence: `docs/loopforge/production/GRAPHICS_AND_PERFORMANCE.md`. No simulation/API changes.

Loopforge CATHEXIS arm/contact pass (15 October 2026): the owner approves full/split Grace fit and previously accepted dress flow. The Hot Walk right-arm snap came from blending the wrist target without blending the elbow solution; all three arm rotations now blend from the source. Happy Sway retains head/arm acting with calmer hips/spine and offline planted-foot IK. The viewer anchors each clip once instead of chasing the pelvis, adds an optional fixed 10 cm floor grid, portrait framing and a caption below the feet. One performer must serve supervisor portraits and factory scenes; world locomotion speed/contact phases and paired acts remain future integration. Exact source clips and 153 unaffected channels are pinned. Runtime remains 11.51 MB/51,031 body triangles/23 source and 29 corrected indexed joints. Checks: 1,907 lower-body poses without sampled crossings; stationary sole surface drift ≤2.12 mm, hip sway 309→130 mm; 22,908 Grace attachment samples. Motion artistry, normal maps, blends and crowd/device costs remain open. No game/BDI/API/AWS changes. Current record: docs/loopforge/production/CATHEXIS_MOTION_REVIEW.md.

Loopforge CATHEXIS handoff (14 October 2026): the owner closed stage 2 and abandoned the remaining expression-mask generation. Existing Grace plus the original body face are sufficient. Subsequent prompts request intact-head body-only rigging, one shared theatrical motion bank, local rigid Grace attachment and independent grime. Facial rigging and expression-mask exchange are outside this prototype; physical Grace removal/reseating is optional later work. Model briefs retain stable stage numbers even when stage 3 is displayed first. Next: neutral rig, Hot Walk and expressive sway. No model binaries, simulation or AWS changes.

Loopforge character assemblies (14 October 2026): CATHEXIS’s viewer offers full Grace, half Grace (either side) or the original mechanical face. The body stays fully intact under porcelain; the previous face-seat removal is retired. Grace is clipped once on selection, with interpolated UVs and a narrow return edge; recessed warm eyes stay depth-tested. Dedicated Grimace/Fury/Distress are earlier isolated studies, outside the appearance selector. STILETTO’s existing motion player adds lazy-loaded 4,116-triangle welders, mixed forearms, blue-white flame flow and a head-following red visor. Static/effect toggles and evidence preserve review scope; blade audit counts do not certify welders. Sources remain immutable, high-resolution masters stay private, and no simulation/repair capability changes. The optimized build and desktop/390px viewer checks passed; owner appearance acceptance remains pending. See the current CATHEXIS and STILETTO production review records.

Loopforge CATHEXIS v2 acceptance (14 October 2026): the owner accepted the revised body and rear skirt. The shared review player now uses only the 51,034-triangle v2 body; v1 runtime GLB and its obsolete pack manifest are retired at owner request. Source archives remain private. The body is unrigged and its delivery normal map is still missing. Model briefs now start with the v2 rig test: Hot Walk and expressive sway first, then mirror/frustration gestures. Faces remain separate fitting candidates. No simulation/API changes.

Loopforge model brief library (14 October 2026): Game Design → Model briefs (`#model-briefs`, optional `?model=limen|worker|stiletto|cathexis`) adds versioned input art, copyable Meshy stages, on-demand checksum-verified ZIP kits and current viewer links. Canonical source: `docs/loopforge/production/model-briefs/`. CATHEXIS now has an accepted v2 body and layered Grace-mask review; separate mechanical-face generation is retired and grime choice remains pending. LIMEN rebuild prompt is reconstructed, not a recovered transcript. Model viewers now link back to their brief. No simulation/API or AWS access changes.

## Loopforge CATHEXIS static intake — 14 October 2026

The shared asset library now has `/stepanoskin/loopforge/play/asset-review/cathexis`: six separately inspected static candidates (51k body, Grace 3k/8k and three locally reduced mechanical faces). All eight FBX source packages are unrigged. Source masters remain private; one hash-verified runtime model loads at a time through the shared static workbench. Body/Grace normal maps are missing; the layered Grace fit is available for review, while rigging/acting remain open. Agents and Model briefs link to this player and `docs/loopforge/production/CATHEXIS_INTAKE_REVIEW.md`. Existing motion players, simulation and AWS access are unchanged.

Loopforge motion readings (14 October 2026): the owner accepts STILETTO's prototype appearance, twin-blade fit and visible acting. Review labels map source Idle → Alert, source Alert → Idle, Reprimand → Attack and Argument → Threaten while preserving all source IDs, hashes and curves. Threat and attack are separate proposed BDI intentions with target/reaction/contact gates; paired encounters remain unimplemented. Worker 01 is audited but has no motion corrections; walk/run/limp and gesture flags remain open. Next cleanup scope includes natural shoulder/elbow/wrist posture and a finger-rig feasibility pass; no finger joints have been added yet. See the STILETTO and WORKER_MOTION_REVIEW records in `docs/loopforge/production/`.

Loopforge character review cleanup (14 October 2026): Game Design → Agents now has one current model-library entry, concise LIMEN/Worker 01/STILETTO status, future-cast art and an explicitly unimplemented paired-encounter gate. The old rejected-body action fixture is historical, linked only in an archive disclosure and labelled legacy on direct entry; factory diagnostics lead to current models. Shared close inspection supports mouse/touch orbit, scroll/pinch and keyboard controls, zoom/reset buttons and actual camera-pose evidence. CCTV presets remain fixed; orbit survives returning from CCTV and resizing. Main-play bodies and paired acting have not been migrated. See `docs/loopforge/production/CHARACTER_REVIEW_STRUCTURE.md`.

Loopforge STILETTO review (13 October 2026): Game Design → Agents and the shared asset library link `/stepanoskin/loopforge/play/asset-review/stiletto`. All three model players now have direct LIMEN / Worker 01 / STILETTO navigation. One immutable 11.66 MB body+blade bank preserves 18 source motions and adds five offline arm corrections, with same-pose comparison, sampled clearance results, before/after evidence and remaining body-contact flags. The exact published GLB has 2,335 corrected poses sampled at 120 Hz without detected blade/body/floor crossings; blends, environment contacts, gait repairs and artistic acceptance remain open. Review-only; no game, BDI, AWS or backend changes. See `docs/loopforge/production/STILETTO_MOTION_REVIEW.md`.

Loopforge worker motion review (13 October 2026): Game design `#agents` and the asset review library now link `/stepanoskin/loopforge/play/asset-review/worker`. One immutable 7.49 MB GLB contains 19 audited FBX motions plus the neutral rig; latest Idle and Injured Walk exports share the same 24-joint skin. Hot Walk is the owner-selected default gait for Cathexis; preserve that public name despite the internal `Confident_Walk` alias. Worker is a temporary motion stand-in. Review has playback/scrub/contact markers, factory lighting/CCTV and evidence export. Gameplay integration, final clearance, Cathexis retargeting, afraid recoil and precision work/cradle authoring remain open. See `docs/loopforge/production/WORKER_MOTION_REVIEW.md`. No engine/API or other-app contract changes.

Mexico city discovery game — saved city places (2026-10-12): `/mexico-city/explore` replaces the HUD Atlas destination with one expansion landing for Atlas, Activities and Housing. Saved links use shared Lab accounts, private/group collections, a durable import worker, flexible JSON source/correction snapshots, account API, map layers, comparison and private visit notes. Activities and rent/purchase housing remain separate kinds. Unknown facts stay unknown; manually researched trial snapshots carry dates and source caveats. Backend migration head is `4city121026`; Railway starts `uv run python start_service.py` to supervise API and worker. Optional server extraction/geocoding settings, sharing semantics, deployment steps and known limits are in `docs/mexico-city-discovery/SAVED_PLACES_SPEC.md`. Live-account proof is tracked separately in `SAVED_PLACES_VERIFICATION.md` and is not implied by local tests.

Mexico city discovery game — Atlas editorial direction (2026-10-12): the landing now uses the owner-selected Spanish/English opening, explicit first-chapter/all-chapters actions, place-based borough cards and conversational navigation. The map caption connects current borough geography to history. `docs/mexico-city-discovery/EDITORIAL_DESIGN.md` is the reusable project guide for voice, page composition, map notes, sources, visual captions and mobile copy. Timeline periods link to their corresponding history chapters. Owner voice refinement: the guide now calls for literary, connected prose, natural Mexican Spanish and a mandatory full reread/rewrite of both languages to remove LLM clichés, formulaic contrasts, promotional invitations, unsolicited behavior remarks and clipped factual sequences. The full editorial pass now covers all eight history chapters in ES/EN, their 24 quiz questions, nine archive captions and ten guided diagrams (5,734 Spanish / 4,984 English narrative words). A second continuous reread removed further abstract repetition and mechanical transitions. Earlier landing choices remain an implementation record; borough profiles and other app copy still await this comprehensive pass. Field-game/auth/scoring contracts remain unchanged.

Mexico city discovery game — history reader (2026-10-12): `/mexico-city/atlas` now has eight substantial bilingual history chapters, with chinampas as a dedicated second chapter. The sequence is valley/lakes → chinampas → pre-Mexica peoples → Mexica capital/empire → conquest/early drainage → later drainage/19th century → metropolitan growth → living basin. Each chapter loads separately, uses continuous prose with visible passage-level citations, guided button-operated diagrams and credited archival images, and ends with its own three-question quiz (24 new questions). Correct answers display +25 practice points without storage or account-score changes. Atlas maps no longer capture drag gestures; explicit selection, zoom, recenter and directional buttons guide views. Existing 16 borough profiles/48 anchors, eight stories, timelines, 40 practice questions, Náhuatl cards and word-building games remain available. Live play, auth and field scoring are unchanged. Current content, evidence and verification contracts: `docs/mexico-city-discovery/ATLAS_CONTENT_MAP.md` and `ATLAS_VERIFICATION.md`.

Financial Lab methodology study (12 October 2026): `/tools/finance#methodology` adds source-backed interactive series diagnostics, causal/hindsight extrema replay, four forecast paths, 252-return versus EWMA uncertainty, chronological pre-2024 / 2024-onward evaluation, fee-aware timing-policy experiments and a mixed-evidence scenario sandbox. The BoC query now starts 2017-05-01 (consistent methodology). Policy `cad-mxn-1.1` removes the historical trend screen as authority for all-wait; 50%/75% floors remain explicit risk preferences. No validated mixed model, automatic news or executable-quote backtest is claimed. Local study JSON includes applied inputs and source data; analytics adds view_methodology only. Specs and evidence: `docs/brands/lab/financial-lab-methodology.md`.

Financial Lab exchange timing (12 October 2026): public `/tools/finance` and `GET /api/tools/finance/rates` in `apps/lab` add Bank of Canada CAD→MXN history, a baseline uncertainty forecast, exploratory walk-forward challenger checks, fee-aware now/wait/partial plans, CAD 1k/5k/10k comparisons, January deadline and extensions, a printable analysis report and source CSV. Live data is hourly cached; missing/stale data suppresses advice. Browser-only saved plans do not send financial inputs to analytics and create no background alerts. Method and limits: `docs/brands/lab/financial-lab.md`. This is a research preview, not an executable quote or proven timing edge.

## Loopforge — prebuilt world and agent direction (12 October 2026)

**LIMEN idle and production review — 13 October:** the owner accepted the v2 body/mount clearance and energy flowing from the forearm. `/stepanoskin/loopforge/play/asset-review` is the typed production-review library, linked from Game Design → Agents and the webview chapter; LIMEN is its first subject. Its existing bench adds an 11-second offline-baked maintenance idle, seekable power-down/adjust/reignite cues and more separated turquoise/ice-blue braids. Existing GLBs, walk/run clips and socket remain unchanged. One energy draw, no new lights/particles, no runtime IK. Reduced effects retain slow power transitions. Blender has not been used for this pass; finger articulation, armour weights, worker contacts and game integration remain open. No KVP changes. See `docs/loopforge/production/LIMEN_MESHY_REVIEW.md`.

**LIMEN blade assembly — 12 October:** the separate review at `/stepanoskin/loopforge/play/agent-test/limen` now uses the v2 body (42,354 triangles), a 4,994-triangle rigid housing and a 672-triangle procedural cyan core/braids. Two immutable GLBs total 5,493,992 bytes, temporarily app-hosted while CloudFront is pending; private masters remain in S3. The forearm mount is calibrated against sampled walk/run leg intersections. Close inspection and three subject-centered CCTV-scale presets, FX visibility, a preview surge and reduced-motion support are available. This is an assembly review, not main-play integration or a completed action effect: contact poses, event-keyed sparks/trails, audio, crowd performance and owner recognition acceptance remain open. No KVP changes. See `docs/loopforge/LIMEN_BLADE_DESIGN.md` and `production/LIMEN_MESHY_REVIEW.md`.

**Historical Meshy LIMEN v1 — superseded by v2 above:** `/stepanoskin/loopforge/play/agent-test/limen` imports the owner’s 41,326-triangle, 23-joint model with Walking/Running/Rest. A separate immutable `loopforge-limen` pack retains the mesh/rig and reduces the source from 25.58 MB to 4.87 MB through texture optimization and material cleanup. The source stays private in S3; the owner approved temporary app-hosted delivery while CloudFront verification is pending. No main-play or BDI integration is claimed. Provenance, review controls and migration boundaries: `docs/loopforge/production/LIMEN_MESHY_REVIEW.md`.

**Character visual review — 12 October:** the owner rejected the new production-test models: clumsy spherical forms and insufficient body/material definition. Keep the GLB loader, deterministic action fixture and evidence, but treat the cast as engineering stand-ins. `docs/loopforge/AGENT_CHARACTER_AND_ANIMATION_DIRECTION.md` now recommends Blender-led authored mechanical meshes, deliberate UV/PBR maps and an actual rendered/animated worker quality gate before variants and supervisors. The later Meshy LIMEN candidate above supersedes the earlier unevaluated image-to-3D proposal; remaining cast and contact-animation work is still open. Babylon and the BDI boundary remain unchanged.

Loopforge character production test (12 October 2026): `/stepanoskin/loopforge/play/agent-test` is a separate author review, linked from the design Agents tab and factory diagnostics. Three worker variants plus LIMEN/STILETTO use offline-authored, validated GLBs in the existing Security/Forge scene. `loopforge-agent-test/1` is a bounded local 20 Hz deterministic action fixture with paired reservations, prop ownership, intervention/refusal and private author traces; it does not change the first-turn API, economy or saves and does not claim full BDI. The immutable asset schema now supports embedded-only `model/gltf-binary` GLB entries in `loopforge-agents`, checked for rig/clip/weight/bake compatibility. Full rigs handle contacts; low worker geometry compares skeletal and baked instance playback. Main-game integration, final art acceptance and physical-device certification remain open. Source/evidence: `docs/loopforge/production/AGENT_PRODUCTION_TEST.md`.


Current `/play` uses `loopforge_first_turn_2` / `first-turn-2.0.0` over the existing `loopforge-kvp-http/2` transport. All player building is removed: terminal/gate/drive are prebuilt, opening funds remain 240, and mandatory leadership acknowledgement precedes adviser choice. Old installation/purchase/finish-build commands and old schema fail closed. The independent `/play/factory-floor` author fixture also starts prebuilt; there is no Build hotkey, placement UI or ghost path. The room renderer now initializes lazily on first entry and stops while hidden. Deterministic buffers, individual worker identity, adviser authority and permanent allocation remain.

`docs/loopforge/AGENT_CHARACTER_AND_ANIMATION_DIRECTION.md` and design tab `#agents` set the next pipeline: authored original-art rigs, close skeletal acting, optional baked background animation, authoritative BDI/action/contact reservations, public timing and private causal traces. General BDI remains unimplemented; the later production-test entry above records imported rigs and paired actions. Current main-play bodies remain placeholders. Construction removal leaves the first-day cash sink unresolved; later economy design must address it explicitly. No dependency upgrade, LLM call or new binary artwork in this change.

Historical Loopforge delivery (11 October 2026; superseded by the prebuilt-world entry above): `/stepanoskin/loopforge/play` now joins night commissioning through Lobby/Security/Forge, the mandatory morning mandate, adviser/placement, 20 Hz spatial steps with finite intake/assembly/outtake, focused process controls, incidents, permanent worker allocation and dispatch income. The new `/api/loopforge/first-turn` profile (`loopforge-kvp-http/2`, `loopforge_first_turn_1`) composes the existing worker/adviser systems. One persistent Babylon scene projects the same individual IDs into selected-room CCTV and builder/operating views; three angles are not three worlds. Old `/api/loopforge/first-shift` remains the legacy regression profile. Prototype commissioning/payment parameters and limits are in `docs/loopforge/FIRST_TURN_ENGINE.md`; execution and evidence gates are in `FIRST_TURN_BUILD_PLAN.md`. New design tab: `/stepanoskin/loopforge/design#first-turn`. Single-day in-memory play only; no later-room progression, general builder, model calls or persistent account state. This supersedes older statements that main play starts at the console and has no construction/spending/settlement.




Account password policy (2026-10-11, owner clarification): game signup and shared account setup/reset accept any non-empty password (1–128 characters) for every account type, including administrators, contractors and other shared accounts. There are no composition rules, ten-character minimums or role-based exceptions. Browser forms and backend validation agree; Spanish/English strength hints are removed. Existing passwords, account permissions, hashing, one-time reset links and session revocation remain unchanged. Recovery email delivery was confirmed working by the owner after Railway configuration and redeployment.

Mexico city discovery game — map-first HUD (2026-10-11): `/mexico-city/play` opens on the continuous map. `FieldHUD.tsx` owns compact player/score, logbook/search, one mission tracker and the camera dock; Aventura/Amigos/Comunidad open focused mode dialogs. The old permanent home dashboard is removed. Fixed-location goals get a gold objective marker in Google and geographic fallback maps; free-roam goals do not fabricate coordinates. Existing account, scoring and proof contracts are unchanged. Interface inventory and the next destination/route work are captured in `docs/mexico-city-discovery/EXPERIENCE_SPEC.md` and the public game-design page.

Railway legacy migration compatibility (2026-10-11): production still records `c1a2b3c4d5e6`, archived during the February schema consolidation. The active chain now recognizes that legacy head as its bootstrap snapshot, followed by `0f1db0936876` (validated compatibility bridge), `2cdmx101026` and `3acct101026`. Existing legacy tables are inspected before advancing; users, password hashes, roles and statistics are preserved. Unexpected schemas and older/unknown revisions fail closed. Fresh databases use the same frozen core DDL; databases already on the current chain do not replay it. The PostgreSQL bridge restores the missing `uploaded_at` insert default without rewriting rows. Railway keeps `uv run --group dev alembic upgrade head`; no production stamp, database reset or manual version edit is required. See `docs/BACKEND_MIGRATIONS.md` for rollout and isolated PostgreSQL regression coverage. Production deployment remains pending merge/verification.

Fruitful Lab accounts and signed-in game (2026-10-10): `/admin/users` now manages ordinary shared users (search, create pending player, edit name/game directory label, pause/restore and private one-time setup/reset links). Game entry and `/login` expose login/create/recovery; Spanish is default. Backend `/admin/users*` is admin-only; legacy `/auth/register` now requires admin authority because it accepts role groups. Public `/discovery/register` stays ordinary-only and adds the `mexico-city` directory label. `/auth/password/forgot` and `/auth/password/reset` provide generic-response recovery and single-use password reset. Backend Resend settings (`RESEND_API_KEY`, `ACCOUNT_EMAIL_FROM`, trusted `ACCOUNT_PUBLIC_ORIGIN`) are required for email; private administrator links work without them. New head `3acct101026` follows `2cdmx101026`, adding hashed access tokens and `users.session_version` for session revocation. Railway config includes migration before startup. Reset document `/account/reset` excludes analytics and third-party scripts, strips its fragment token and uses CSP/no-store/no-referrer. See `docs/user_management.md` for rollout, CLI bootstrap and limitations; production delivery remains to be configured and verified.

Signed-in game presentation now waits for server state before rendering scores; shows actual identity/email, discovery/learning totals, per-group competition, contributions and pending challenge/review actions. Home suggestions favour less-explored categories. Matching solo evidence records `goalId` and completes the selected outing; unrelated/challenge photos preserve it. Historical records are not retroactively marked as completed goals. The explicit guest/demo modes remain temporary and do not enter an authenticated player's state.

Mexico city discovery game — field prototype (2026-10-10): `/mexico-city` is now the public landing; `/mexico-city/play` is the account game with Mapa/Aventura/Amigos/Comunidad, Spanish default and English throughout. `?guest=1` is an in-memory solo outing; `?demo=1` is a separately labeled, in-memory Susy/Stepan rehearsal with all modes. `/mexico-city/game-design` renders `ExperienceDesign.tsx` and the current full experience proposal; `docs/mexico-city-discovery/EXPERIENCE_SPEC.md` supersedes earlier scope proposals. The old illustrated map, learning and local journals remain at `/mexico-city/atlas`; old borough/zone/place links redirect there. Working reference everywhere: “Mexico city discovery game”; legacy storage keys stay unchanged.

Account game contract: reuse `fruitful_access_token` and backend `/auth/me`; login accepts `/mexico-city/play` for all roles. `/api/mexico-city/[...path]` proxies an allowlisted set of `/discovery/*` endpoints. `/discovery/register` creates ordinary users only; the legacy group-capable `/auth/register` is now administrator-only. Profiles, bounded private groups, normalized photos and records persist in Postgres using additive migration `2cdmx101026`; backend deployment + migration are required for shared play. Database query parameters are hidden from logs. Personal records earn 30; group scores derive only from confirmed challenge rewards or expired/forfeited stakes; public rankings derive only from approved contributions. Server authorization, row locks, stable record IDs and immutable settled evidence guard outcomes. On-time evidence does not expire while awaiting review; cooperative activities require both submissions before expiry. Publishing is separate from saving/group review and requires explicit consent plus admin moderation by someone other than the author. Prototype photos are bounded JPEGs in Postgres; object storage, abuse controls, revocable invites and retention/deletion remain follow-up work before broad public use.

Map contract: Google vector Maps JavaScript + Advanced Markers when both `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` and `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` are configured; browser-visible config protected by website/API restrictions, not server secrets. Missing/failed configuration uses a genuinely pan/zoom-capable, dated geographic fallback. Custom photo/illustrated pins, boroughs, neighborhood labels, Metro/Cablebús and historical reference remain available. GPS is explicit and manual pins work without it. Transit overlays are dated reference, not live operations; directions open Google Maps and in-app search is currently game content only. Existing historical stories, source credits, six-part city chapter and Náhuatl games remain optional; no quiz gates or competitive multipliers. Sources/media rights remain in `docs/mexico-city-discovery/SOURCES.md`; setup in `GOOGLE_MAPS_SETUP.md`; implementation evidence in `FIELD_VERIFICATION.md`.

Loopforge live status feedback (2026-10-08): `/stepanoskin/loopforge/play` now connects active camera readouts, supervisor portrait statements and instrument details to the public event record. The pure `first-shift/feedback.ts` adapter separates Confirmed / Observed / Statement, routes inspection to existing actions and never imports hidden state. Evidence dialogs pause advances; debrief tokens reconcile permanent allocation and known wear. Load resolutions and actual losses have immediate authored remarks; the adviser channel shows the current response after plan approval. No kernel, command, balance or wire-schema change. Later arcs and information propagation remain unimplemented. See `docs/loopforge/STATUS_FEEDBACK_IMPLEMENTATION.md`.

Loopforge opening direction (9 October 2026): night construction now precedes the morning leadership/adviser brief. Proposed entry is Lobby → two fixed Security placements → first Conveyor element in Lattice Forge → morning call and assignments. The conveyor/design tabs explicitly apply build, operate, delegate and allocation learning loops; guided placement is a one-time onboarding arc. The current playable kernel and console-first entry are unchanged. Source: `docs/loopforge/game-design/conveyor-proposal.json`; scope remains PR #102.

Loopforge design update · 9 October 2026: `/stepanoskin/loopforge/design#conveyor` documents the proposed room-puzzle direction: common cinematic 3D operation, spatial machinery and worker tasks, local application of shared policies, and supervisor delegation. Source: `docs/loopforge/game-design/conveyor-proposal.json`; generated record: `docs/loopforge/CONVEYOR_MINIGAME_PROPOSAL.md`. The first-day runtime and its protocol are unchanged. Proposed spatial data requires a later versioned contract, not renderer-owned simulation.

Loopforge expression and core-loop research (2026-10-08): the design board now starts with `#player-desires`, then `#loop-study`, then the long arc. Sources of truth are `docs/loopforge/game-design/player-desires.json` and `core-loop-study.json`; generated records are `PLAYER_DESIRES_AND_SCENARIOS.md` and `CORE_LOOP_STUDY.md`. Seven expression anchors lead into conditional scenarios; nine loop patterns, five credited editorial gameplay figures and counterexamples inform the synthesis. Part 01 now proposes 4–5 complete days (roughly 6–8 minutes), subject to readiness/investment rather than a calendar unlock. All five Act 1 stages specify player commitment, direct status, observable indirect signs, hidden state and next choice. Status tokens project permitted evidence; author traces retain causal history for later discoveries. These are design proposals and review materials, not implemented multi-day balance or proof of fun. Competitor screenshots are editorial-only; `core-loop-media.v1.json` records owners, sources and publication basis.

Loopforge daily pacing (2026-10-08, owner direction): the one-second console loop is a good baseline. The one-minute loop is the entire game day, including adviser choice, brief/plan, production, warranted decisions and permanent output allocation: about 60 seconds routine, two to three minutes at most for heavier days. The previous three-shifts-per-thirty-minutes proposal is discarded. `docs/loopforge/ONE_MINUTE_LOOP.md` inventories flow, interface ownership, existing code and remaining choices; the Core loops design tab carries the revised cadence. This is design direction, not a runtime timing or balance change.

Sanctuary platform financial comparison (2026-10-08): chapter 2’s existing
`sony-history` exhibit / `#playstation-history` anchor now offers PlayStation,
Xbox and NVIDIA cases. Sony controls remain; Microsoft FY2017–FY2026 and NVIDIA
FY2020–FY2026 add revenue/YoY histories, selected-year details and sourced
milestones. Xbox category growth is available from FY2021, with no inferred
category dollar split. NVIDIA Gaming is explicitly broader than GeForce NOW;
undisclosed cloud revenue/profit stays absent. Fiscal calendars and revenue
scopes differ. `publisher-ecosystem` is a separate copy-count figure after the
Xbox/NVIDIA comparison prose. Sources and placement:
`docs/sanctuary/PLATFORM_FINANCIAL_CASES.md`.

Sanctuary PlayStation history (2026-10-08): chapter 2 adds the typed `sony-history`
exhibit after the PS5 opening and FY2025 revenue-scale paragraph (paragraph 1). Original interactive charts show Sony G&NS
revenue by broad category and operating profit for FY2016–FY2025, with separately
labeled scales, source-backed milestones, fiscal/accounting boundaries and exact
data. Selecting a category isolates and rescales its revenue; All revenue restores
the stack. Revenue and profit display USD converted with each year’s own annual
average JPY/USD rate. A second view groups category YoY changes around zero on
one shared percentage scale; FY2016 is a base year. Chart annotations mark PS5
news, launch and supply constraints, with sourced year details. Raw JPY and FX
remain in the disclosure table. The year readout includes a solid 100% revenue
stack, dashed prior-year proportions and bracketed share shifts in percentage
points, preserving the full total under filtering. Its detail stack reads top to
bottom with the category list; direct percentages and hover/focus/tap tooltips
identify each segment and its prior-year comparison. A separate FY2025 first-party/other-publisher comparison uses copies
sold, with the unavailable money split and gross digital revenue basis explicit.
No new asset pack or runtime dependency. Dataset and methodology:
`docs/sanctuary/SONY_FINANCIAL_HISTORY.md`. The accompanying prose moves from PlayStation’s scale into Microsoft earning as publisher on Sony’s console, Call of Duty’s competing purchase/catalog offers, and NVIDIA’s computing business. These concrete choices connect the three ecosystems to later monetization analysis and the economic bridge to Valve. Add-on definitions and revenue/profit boundaries remain with the chart; the early Sony-history detour is omitted from the reading passage.

Sanctuary chapter 2 editorial revision (2026-10-08): the current narrative follows
one creative work supporting connected businesses, through Sony’s early PS5
hardware losses and CD PROJEKT’s Cyberpunk catalog deal. Both diagrams open their
modern examples on Cyberpunk; the first retains separate studio and publisher
roles across PC, PlayStation, Xbox and NVIDIA. Console purchase/catalog choices
do not imply a PC catalog entitlement for NVIDIA. The approved first chapter is
unchanged. Current copy and evidence boundaries: `docs/sanctuary/CHAPTER_TWO_MANUSCRIPT.md`.

Loopforge integrated producer consoles (2026-10-08, current implementation): `/stepanoskin/loopforge/play` now offers only four skins: Foundry desk, Broadcast control, Dispatch office and Obedience organ. Each has a distinct wide composition and a newly authored portrait plate. Start shift lands at the console; Answer leadership is the first gameplay action. Acknowledge quota unlocks the internal selector and dedicated adviser/brief/placement screens; early dismissal stays locked. This is an in-memory presentation gate, not an engine command. Appearance switching pre-decodes both orientations and focused equipment without resetting the run or unfinished choices. `ResizeObserver` selects six-camera wide/tall-portrait arrangements or a single-camera channel selector for narrow/short space, including a camera-left/control-right landscape mode. Camera selection survives resizing. The native beacon uses bounded local impulses; room art, labels, facts and commands remain independent of the painted shell. The previous six themes remain historical/internal equipment only. No kernel or API change. Current authority: `docs/loopforge/PRODUCER_CONSOLE_DIRECTION.md`; execution/verification: `PRODUCER_CONSOLE_IMPLEMENTATION_PLAN.md`. Review gallery: `/stepanoskin/loopforge/design#producer-console`. Sources/prompts/provenance: `apps/lab/assets/sources/loopforge-producer/` and `loopforge-producer-runtime/`; immutable packs `loopforge-producer-studies` and `loopforge-producer-runtime`. Technical/visual checks do not imply owner acceptance.


Loopforge focused console (2026-10-08, historical pre-integrated checkpoint): the material-only action-column composition is superseded. Start shift opens a six-camera wall with two active feeds, four unpowered glass screens carrying only handwritten room names, and speaking supervisor tokens. Intercom, placements, room focus, dispatch, debrief, development and records each use a focused workspace; incidents/help/instruments/settings are native dialogs. All six kits now have monitor, socket and three control-state assets. Original dispatch/logistics/lobby art provides separate interface settings without adding managed rooms. The read-only `/stepanoskin/loopforge/play/console-study` compares first-turn and six-feed density. Navigation and theme/menu changes retain draft choices above the unchanged deterministic KVP run controller. Source contract: `docs/loopforge/FOCUSED_CONSOLE_REBUILD.md`; production assets/provenance: `apps/lab/assets/sources/loopforge-focused/`. Technical/visual checks are recorded separately from owner acceptance.

## Loopforge interface ownership — 8 October 2026

Current continuation on `codex/loopforge-director-console` / PR #99: factory overview owns six cameras and compact facts/action access; Choose adviser opens a separate scalable roster (two available, five channels on first day). Appointment precedes a dedicated brief and placements. Opening weekly leadership call uses new full-screen original art and an alpha soot vignette, with lower captions/mandate; routine chrome and beacon are hidden. New cadence is 12-second quiet entry / 18-second repeat with bounded impulses. No kernel, worker-state or KVP/HTTP contract change. Read `docs/loopforge/LIVING_CONSOLE_DIRECTION.md` and `CINEMATIC_INTERFACE_DIRECTION.md`; review verification status there before treating this as owner-approved.


Loopforge equipment and impulse light (2026-10-08, preceding checkpoint): all six style directions are implemented as selectable runtime material kits in the game start menu and in-run Settings. No winner is selected. A controlled author workbench combines monitor/socket and complete control-state families; source masters, prompts and crop recipes are under `apps/lab/assets/sources/loopforge-themes/`. Immutable theme manifests are pinned at build time. Switching is transactional and preserves the active run and local uncommitted choices. Theme preference persists; the first-day run remains in-memory only. The shared, almost flat overhead beacon is dark between brief cyan-idle, green-production, red-accident and amber-attention impulses, with bounded screen-space occlusion. No kernel/API contract changes. The Themes & assets board tab and `UI_THEME_ASSET_SYSTEM.md` / `CONSOLE_LIGHT_FEEDBACK.md` document ownership, asset delivery and feedback. The broader six-camera/focused-interface composition remains pending owner review; this material comparison does not clear that gate.

Loopforge style review (2026-10-08, historical checkpoint): `/stepanoskin/loopforge/design#ui-styles` presents the accepted baseline plus five agent-generated material alternatives, with enlargement and two-sheet comparison. At that checkpoint no direction was selected and the playable skin was unchanged. `CAMERA_CONSOLE_ART_DIRECTION.md` fixes the black powered-off monitors, handwritten room tapes and speaking supervisor tokens; `ONBOARDING_DESIGN.md` separates general guidance from the current day's choices. That checkpoint awaited owner selection or requested competing compositions; the six-preset update above supersedes it. Sources/prompts remain in `apps/lab/assets/sources/loopforge-camera/`; review derivatives use the immutable `loopforge-ui-studies` pack.

Loopforge interface review (2026-10-08, prior rejection): the owner rejected PR #99's game-interface composition and visual coherence. Its technical checks remain a baseline, not visual acceptance. `docs/loopforge/INTERFACE_JOB_STUDY.md` records the reference study required before new layouts, asset generation and implementation. Design for the complete first floor: all six camera feeds visible from turn one, two rooms initially available, four sealed; the current progression target is all rooms unlocked through mastery within roughly 10–20 minutes. Engine and runtime code are unchanged by this research pass.

Loopforge director console (2026-10-08): the first-day interface is rebuilt around the original sim-sim metal/glass materials, authored control states and new identity-preserving LIMEN/STILETTO portraits. `/stepanoskin/loopforge/play` opens directly in the paused factory console with confirmed facts, weekly quota and no assignments. Adviser choice, illustrated briefing, plan override, continuous shift, delegated actions, other-room decisions, irreversible dispatch, debrief and causal records share that console. Phone layout places the decision before secondary camera controls. The immutable `loopforge-console` pack records sources and prompts. Engine/schema/command authority is unchanged. See `docs/loopforge/UI_REBUILD_PLAN.md` for gates and `UI_REBUILD_VALIDATION.md` for evidence; agent verification is not owner enjoyment approval. The live tick-fed 3D view remains future work; original Sim4 is Pixi isometric, and Babylon.js remains a research candidate.

Loopforge first-turn prototype (2026-10-08): `/stepanoskin/loopforge/play` now serves the adviser-first day: direct console entry, LIMEN or Stiletto briefing, placements, continuous camera shift, authority-sensitive decisions, permanent daily output allocation and causal records. The previous teaching console remains at `/stepanoskin/loopforge/play/teaching`. `/stepanoskin/loopforge/design` rewrites to the migrated static design board; authored `docs/loopforge/game-design/design-data.json` was preserved during migration and remains the source for subsequent revisions. `/stepanoskin/loopforge/engine-notes` explains implementation boundaries.

`POST /api/loopforge/first-shift` owns bounded deterministic replay through `lib/loopforge/first-shift/`. The pure integer kernel uses per-robot identities and component tables from the opening; counts are derived. Ten-, 24- and 100-worker scenarios share the same systems. The private player projection, versioned HTTP snapshots/ordered operations and viewer reconstruction are separate. This is a new KVP application profile, not legacy wire compatibility. No LLM calls, repair, daily cash settlement, cloud save or account integrity in this one-day slice. Original immutable artwork and optional recorded/procedural SFX support the console. The `loopforge-sfx` pack supplies cropped CC0 menu, RESET and shift mechanism cues; slow/failed sample loads retain the procedural fallback. `/stepanoskin/loopforge/design#sound-library` provides six user-activated previews, crop/source notes and remaining sound needs. Its gate and ambience are audition-only. Source inventory and reproduction recipes live in `apps/lab/assets/sources/loopforge-sfx/`; no simulation contract changes. `docs/loopforge/EXPERIENCE_DIRECTION.md` establishes the landing conveyor's physical behavior as the guiding UI/audio principle. Read `FIRST_SHIFT_ENGINE.md` and `FIRST_SHIFT_VALIDATION.md` before extending this path.

Sanctuary opening split (2026-10-08): chapter 2, `studio-to-screen`, now contains the business-chain illustration and market map with a short connecting argument. Chapter 3, `three-ecosystems`, holds the Sony/Microsoft/NVIDIA financial comparison, credited acquisition portfolio, Cyberpunk catalog deal and subscription emphasis. Old chapter-2 links to `#playstation-history`, `#publisher-ecosystem` and `#acquired-worlds` redirect to the new chapter; `#market-map` remains in chapter 2. King/mobile follows as chapter 4 and Valve as chapter 5, making 35 chapters. Existing downstream IDs remain valid. Editorial use records and chapter-scoped embedded assets follow the moved media. Current manuscripts: `CHAPTER_TWO_MANUSCRIPT.md`, `CHAPTER_THREE_MANUSCRIPT.md`, `MOBILE_FREEMIUM_MANUSCRIPT.md` in `docs/sanctuary/`.

Sanctuary complete narrative rebuild (2026-10-08): the reader now has 35 chapters
in seven acts. The approved Pong opening is preserved. The business chain leads
through Sony/Microsoft/NVIDIA, King/mobile freemium, Valve, Epic, Rockstar, BG3/Diablo IV, production economics, cloud delivery,
world creation and Concord. Four consecutive Diablo history chapters establish
the original game, D2, D3 and D4 before Gauntlet opens the system analysis.
All downstream prose has been rebuilt around player experience, production
commitments, the next offer and the evidence needed to assess it. Existing IDs
remain valid; diablo-second-life, diablo-market and diablo-service are new.
Inline exhibits use typed chapter metadata. Four original history illustrations,
an interactive history comparison and a Valve handheld study augment sourced
art. New media uses the existing immutable manifest/file and short-pointer
pipeline, with per-work provenance and editorial-use records. English editorial
prose remains English; the existing six-language navigation contract is unchanged.
The full manuscript is docs/sanctuary/COMPLETE_MANUSCRIPT_2026-10-08.md;
the implemented sequence and evidence boundaries are in NARRATIVE_SPINE_2026-10-08.md.

Earlier implementation notes below are historical checkpoints; the complete
edition above supersedes their chapter counts and pending-rewrite status.

Sanctuary company chapters (2026-10-08, local): Valve → Epic → Rockstar now
occupy chapters 3–5, followed by platform agreements, cloud and purchase history.
Chapter 2 hints at Valve’s move into hardware; chapter 3 explains the existing
library/device relationship, lists its game catalog with credit/status boundaries,
and replaces the generic equipment shop with an original Steam Deck study.
Epic opens with Unreal’s 1998 origin and technology becoming a creator product.
Rockstar develops durable worlds/franchises through core loop and theme. Shared
1997–1998 game milestones are not claims of identical company founding dates.
Chapter IDs, chapter count, chapter 1 and asset/cache contracts are unchanged.

Sanctuary chapter 2 editorial pass (2026-10-08, local): eight paragraphs connect
creative choices to production funding and to the hardware an audience can use.
The operator-owned cabinet → household computer/console → provider-owned cloud
machine thread is explicit, including the separate game purchase/catalog choice.
Hardware cost and capability affect reach; streaming retains device and network
requirements. Valve’s hardware survey supplies an additional primary citation.
CD PROJEKT’s catalog decision and the bridge to Steam remain. The market map
follows paragraph 3; the Cyberpunk promo follows paragraph 4. Manuscript and
editorial guide preserve this hardware layer for the later history. Diagram
behavior and chapter 1 are unchanged. See CHAPTER_TWO_MANUSCRIPT.md.


Sanctuary Cyberpunk worked example (2026-10-07, local): after chapter 2’s
market map, the essay explains console catalog access, NVIDIA’s separate PC
computing service, and the published Sony-deal rationale. Xbox’s Cyberpunk
catalog route now appears in the map for console/Xbox cloud only. No private
contract amounts or PC-exclusion motive are inferred. The worked example uses Sony’s dated Cyberpunk / PlayStation Plus catalog
promotion, with optimized derivatives and a specific rights-use record. Night
City art remains in the dedicated cloud chapter. Manuscript and citations align.

Sanctuary cloud access comparison (2026-10-07, local): chapter 2 now holds
Forza Horizon 5, Playground Games, Xbox Game Studios and GeForce NOW fixed
between Steam purchase and PC Game Pass access. Store art, prose and citations
match. The dedicated cloud chapter still compares Cyberpunk local/cloud play
with a fixed Steam purchase. No new assets or animation work. This supersedes
the overview’s previous Cyberpunk purchase / Forza catalog pairing.

Sanctuary console access options (2026-10-07, local): PlayStation, Xbox and
Cloud play share Purchased game / Catalog membership controls. Console examples
hold Spider-Man 2 + PS5 and Forza Horizon 5 + Xbox constant; access, payment,
publisher readout and illustrated storefront change together. Hardware remains a
separate purchase. PlayStation, Xbox and Cloud play now open on Purchased game as a common
comparison point; catalog access remains an explicit alternative (8 October). Availability and scope are recorded in
`docs/sanctuary/BUSINESS_CIRCUIT.md`. No asset/cache contract changes.

Sanctuary cloud circuit correction (2026-10-07, local): all video-game routes
now show five separate roles, including CD PROJEKT RED as both studio and
publisher. Purchased and catalog cloud access each reach the player directly;
NVIDIA supplies computing on a parallel branch, with no store-to-NVIDIA resale
edge. The dedicated Cyberpunk local/cloud comparison retains the same five
roles. Sources, paired selection tests and layout are aligned. See
`docs/sanctuary/BUSINESS_CIRCUIT.md`. This supersedes earlier four-box cloud notes.

Sanctuary market routes (2026-10-07, local): chapter 2 closes with a game-first
interactive map before the Valve bridge. Developer/publisher stay fixed; access
and computing choices preserve compatible selections. Diablo IV, Cyberpunk,
Forza Horizon 5, Fortnite and Spider-Man 2 expose cross-company purchase, catalog,
local/cloud and bundled/free routes. Sony/Microsoft presets retain integrated
studio-to-console or studio-to-cloud examples. Alternate connections stay visible.
This replaces the earlier company-footprint map. Sources and compatibility scope
are documented in `docs/sanctuary/MARKET_MAP.md`. No media/cache contract changed.

Sanctuary business-act revision (2026-10-07, local): 29 chapters. Chapter 2
uses the business circuit to distinguish the game purchase/catalog bill from
hardware purchase/computing access. Tabs: Arcade → PC purchase → PlayStation →
Xbox → Cloud play → Netflix. Cloud defaults to a bought Steam copy + paid
GeForce NOW; an optional PC Game Pass route shows two recurring bills. These
are selected offers, not exclusive platform identities. Valve immediately
follows chapter 2, then platform agreements → cloud → history → Epic → Rockstar
→ Concord. Gauntlet opens the next act, followed by `the-fork`. Stable IDs and
chapter-scoped versioned media remain intact. Valve/Steam marks and the credited
Counter-Strike 1.6 menu join the Half-Life citation; public rights records state
an editorial rationale rather than publisher clearance. PlayStation’s original
store illustration has a distinct source-informed web composition. See
`docs/sanctuary/BUSINESS_ACT.md` and the two chapter manuscripts. Chapter 1 is
unchanged; this supersedes older order/count notes below.

Sanctuary visual provenance (2026-10-05): the reader's collapsed “Visual sources
& use” index links only the active chapter's cited images, embedded marks and
referenced cover works to their source and stable rights-register anchors.
`lib/sanctuary/visual-sources.ts` derives that list; `Reader.visualSources` carries
only compact link records. `/stepanoskin/game-monetization/credits` retains named
credits, source, license/use basis, review date, treatment, analytical purpose and
provenance limits. It no longer publishes the original-art atlas. Descriptions,
composition and motion rationale remain internal in `graphic-descriptions.json`,
`visual-notes.ts` and `docs/sanctuary/VISUAL_ATLAS.md`. Do not repeat captions or
explain our graphics in public source records. Chapter 1's approved prose is unchanged.
Arcade screen loops are CSS transforms gated by `useLivingPlate`; they are
original demonstrations, not game emulation. Sanctuary has its own dark viewport
metadata/safe-area treatment and a menu-return link on its cover and chapters.

Sanctuary arcade imagery (2026-10-04): the opening adds five sourced Pong/Gauntlet
images in the reproducible `sanctuary-arcade` pack. `lib/sanctuary/media.ts` combines
reviewed inventories server-side; only the current chapter’s metadata reaches the
reader. `arcade-media.json` feeds the public source register, including the Pong
photograph’s CC BY 2.0 attribution. Static optional screenshot outlines separate
score, health, drop-in slots and the coin exchange. Full originals stay non-public;
responsive derivatives retain the existing immutable-file/pointer cache contract.

Sanctuary editorial authority (2026-10-04): `docs/sanctuary/NARRATIVE_SPINE.md`
supersedes the earlier evening/venue implementation map below. The first chapter
opens with creative production and funding, then develops Gauntlet through
cooperation, operator settings and its ending. No autobiographical setup. The
complete reading manuscript is `docs/sanctuary/OPENING_MANUSCRIPT.md`. Opening art
precedes prose; captions/controls do not restate the essay, and takeaways are
optional. Later chapters remain under editorial review; the previous inventory
is not a quality sign-off. Routes and media contracts are unchanged.

Sanctuary evening/venue revision (2026-10-03): the current narrative authority is
`docs/sanctuary/EVENING_NARRATIVE_MAP.md`. The opening is now “Insert coin. Join
in.”: an imagined venue and documented Pong setting precede Gauntlet and the
operator controls. The room/world comparison returns in chapter three. Seventeen
chapters connect player purpose, provision, payment and consequences; the five
remaining case-study arguments were reviewed and retained. This refines the
arcade-first sequence below without adding routes or changing media contracts.

The study entry is now hero + one CTA only. The financial inscriptions pair spectral future sales, an abyss for the gap, and subscription invitation/renewal as one mechanism; controls and credits remain inside the chapters.

Sanctuary arcade-first revision (2026-10-03, local): the 22-chapter reader now
starts at `insert-coin` (Gauntlet), continues to `several-histories` (the purchased
copy and later offers), then `the-fork` (creative economics and BG3/D4) and Concord.
All previous stable URLs remain. The new SVG cabinet compares player/operator
perspectives without continuous work; `Figure.afterParagraph` positions existing
immutable evidence images inline. The overview, metadata, counts and navigation
follow the new order. Cinema/catalog artwork and the later diptych are preserved.
This supersedes the opening order recorded below; later chapters remain iterative.
See `docs/sanctuary/NARRATIVE_REBUILD.md` for research boundaries and scope.

Stepanoskin landing design brief (2026-10-03, revised after visual feedback): `docs/stepanoskin/DESIGN_GUIDELINES.md` is the landing-specific authority. Almost empty white, centered solid block typography with level baselines and coherent extruded depth. Stepan Oskin sits at the top with slight emphasis. DATA SCIENCE is the dark primary choice, with professional CV floating beneath/behind it; GAME MONETIZATION, GAME ENGINES AND LLMs, and ABOUT are equal gray peers. Refined faces, small shadows, idle float, hover lift and the shared selection clang; performance is paramount. This supersedes the pastel/card and strongly rotated pixel-grid drafts.

Sanctuary context visuals (2026-10-03, local): the opening now uses the economics of creative work and audience attachment as its lens, with a cinema/Netflix comparison and the 2013 Adobe transition. `sanctuary-context` is a separate immutable asset pack; `lib/sanctuary/context-media.json` feeds its source records into the public credits page. The original SVG master and responsive logo derivatives are stored with the project; bounded CSS atmosphere pauses offscreen and with motion preferences; no new dependencies. See `docs/sanctuary/NARRATIVE_REBUILD.md`.

# Project Memory - Fruitful Lab

Sanctuary public editorial edition, 2026-10-03: selected publisher imagery is now
part of the normal presentation alongside original plates and diagrams. The
`sanctuary-editorial` immutable pack publishes the 24 images used by the manuscript;
`editorial-media.json` records source, owner and per-image analytical purpose.
Only active-chapter metadata reaches the client. Large inspection images mount
on demand; 480px variants supplement the existing optimized WebPs. The optional
private archive and gated research endpoint remain for source work, not a second
reading edition. No flag is needed to see the selected screenshots. Public
`/stepanoskin/game-monetization/credits` includes dated source excerpts and
ownership notices. This is an editorial publication decision, not legal clearance.
See `docs/sanctuary/EDITORIAL_MEDIA_RIGHTS.md`. Publisher assets are not licensed
for reuse in Loopforge. Preserve the original animated opening diptych.

All Fruitful Lab projects inherit `docs/DESIGN_AND_PERFORMANCE_STANDARDS.md`:
rich visuals, efficient delivery/motion and excellent mobile behavior are one
acceptance requirement. Field Web Vitals are targets until actually measured.

Sanctuary audience revision, 2026-10-03: do not assume readers play games or know
Diablo. Keep the industry depth, introduce key games/studios/systems in context,
and make directly linked chapters understandable without a gaming primer.
`docs/sanctuary/AUDIENCE_AND_CONTEXT.md` records the researched wider economic
and social frame, bounded non-gaming comparisons and 21-chapter introduction
audit. This supersedes the earlier veteran/D2 audience assumption. The brief
guides the ongoing local copy pass; it is not a completed manuscript revision.

Sanctuary design system, 2026-10-02: `docs/sanctuary/DESIGN_SYSTEM.md` is the
canonical design reference for the reader and its Stepanoskin relationship.
`docs/sanctuary/design-system/index.html` is an offline visual specimen with
scoped palettes, type, controls and an optimized capture of the approved
original opening. The opening's woodblock terrain, architecture, pines and
living atmosphere are the latest illustration quality reference; later
chapters still need that detail/coherence pass. The document maps accepted
editorial and visual rules to current code and motion/media budgets. This is
a local design capture during copy editing, not a deployment status update.
Opening reconstruction, 2026-10-03 (local editorial draft):
`docs/sanctuary/NARRATIVE_REBUILD.md` supersedes the earlier opening sequence.
The stable `the-fork` chapter is now “The business of keeping a world alive”:
lasting enjoyment and the next sale → connected products → games → BG3/D4
as a contemporary preview → history. First mentions are deliberately limited;
class/build, reset rules and transaction details belong later. The opening
keeps the publisher image pair and a new original three-track AfterPurchase
exhibit (player, studio, payment). It has no ambient illustration ahead of prose.
The approved animated diptych moves to Where progress lives; FundingDiagram
moves to The shape of the money. Media remain immutable and chapter-scoped.
Reading order begins opening → Several histories at once → Concord; all 21
stable IDs and seven parts remain. The two early part labels now describe that
local arrangement. This is a section-by-section reconstruction: only chapter one
has been rebuilt. Subsequent history/Concord revisions and dedicated Diablo
origin/franchise chapters remain to be authored; later order is transitional.
The new local branch is codex/sanctuary-stage-setting; the preceding public
edition was merged through PR #51. Local review comes before another PR.

Replayability and duration never establish a payment model. BG3's updates and
paid editions prevent a false frozen-product comparison; D4 seasonal play does
not require cosmetic purchases, and seasonal characters can follow the campaign.
Historical plans remain dated, including D4's August 2022 commercial design.
Date D2 seasonal ladder characters to patch 1.10 (28 October 2003), not the first
leaderboard. D1's Tristram Cathedral and D2's Rogue Monastery are different places.
No cinematic budget, private financing history or inevitable evolution is claimed.

Sanctuary reader, 2026-10-01: `/stepanoskin/game-monetization` serves the
illustrated overview; `?chapter=<stable-id>` directly addresses any of 21
chapters in seven parts. Server rendering sends only the selected chapter and
its image metadata. The English editorial edition includes primary-source notes,
21 individually composed original plates, 20 interactive exhibits and a documented
timeline, plus native contents/inspection dialogs. The plates draw on Loopforge’s
console materials and controlled mischief; see `docs/sanctuary/VISUAL_DIRECTION.md`. The public editorial pack now adds 24 selected publisher images and native zoom.
The ignored archive is only a source-work convenience; its separate endpoint
cannot be enabled in production/Vercel or by browser parameters. The cover uses an
original procedural devil; ambient fire, embers and shared clang/motion controls
restore the presentation atmosphere. Navigation uses the six existing locales; body prose is explicitly
labeled English pending editorial approval and translation. Unknown chapter IDs
return 404. See `docs/sanctuary/README.md` for content and provenance boundaries.

Versioned media, 2026-10-01: Lab owns the asset pipeline in
`apps/lab/scripts/assets.mjs` and catalogs in `apps/lab/assets/`. Optimized files
and manifests under `/media/files/` and `/media/manifests/` use content hashes
and one-year immutable caching. `/media/pointers/<pack>.json` refreshes after
30 seconds in the browser / 60 seconds at Vercel's edge (30-second edge SWR).
`AssetImage` uses prebuilt responsive WebP variants; Stepanoskin's logo,
textures and exact click MP3 are the first pack. First render pins a generated
manifest; optional scene loaders discover newer releases with integrity checks
and last-good fallback. Normal builds retain all old files. Asset rollback is
a pointer change in a new deployment that retains forward-version files, not
a whole-deployment rewind. See `apps/lab/assets/README.md` for publishing,
budgets, rollback and the boundary between Git assets and future object storage.

Route-group update, 2026-09-30: `apps/lab/app/(stepanoskin)/` is a top-level
Lab sandbox group with a pass-through layout. It inherits the root layout and
serves the public `/stepanoskin` landing page without login. Its page lives at
`(stepanoskin)/stepanoskin/page.tsx`.

As of 2026-10-03, `/stepanoskin` is a lightweight project directory linking Data
Science & Production Systems, Sanctuary Economics (game monetization), Loopforge,
and an About placeholder at `/stepanoskin/about`. The factory-style entrance
has moved to `/stepanoskin/loopforge`, with its art, conveyor, sound and motion
preferences preserved. Its three destinations are the game overview, engine
architecture and playable prototype. Loopforge reader/play branding returns to
this entrance; its Stepan Oskin link returns to the project directory.
Native dictionaries cover English (default), French, Spanish, Russian, Mandarin
Chinese and Thai. The `stepanoskin_locale_v1` cookie is shared by the directory,
About placeholder, Loopforge entrance and Sanctuary controls. Both entrances
render the saved language on the server; deck content remains English.

Status: current working memory as of 2026-05-21 after adding the Fruitful Lab customer site foundation.

Use this file as the durable architectural memory for future Codex/LLM work on this repo. It records the structure, layers, contracts, and working patterns that should be assumed going forward unless code proves otherwise.

## What This Project Is

Fruitful Lab is becoming a brand/app monorepo for multiple separately deployed web properties and shared tool infrastructure. The current implementation is still a Next.js + FastAPI platform that hosts Fruitful Pin/Fruitful Lab public tools, gated admin workflows, contractor placeholders, analytics plumbing, and Pinterest account stats ingestion.

Related planning note:

- `docs/BRAND_APP_MONOREPO_ARCHITECTURE.md` is the current target architecture reference. It defines the shift from a single-app layout toward separate apps under `apps/*`, beginning with `apps/lab` for Fruitful Lab and later `apps/fruitful-pin` for the Fruitful Pin migration. Future brand apps may include Bloom Whispers and Bricoli.
- `docs/BRAND_APP_MONOREPO_EXECUTION_PLAN.md` is the active PR-gated execution plan for the monorepo migration. It defines PR 1 as docs/architecture baseline, PR 2 as the completed structure-only `frontend/` to `apps/lab/` move, PR 3 as Fruitful Pin app foundation, and later PRs for inventory, content contracts, templates, CMS integration, and launch prep.
- `docs/fruitful-pin-nextjs-migration-spec-2026-05-20.md` is the current planning reference for a Fruitful Bean / Fruitful Pin-only migration of `fruitfulpin.com` to a coded Next.js marketing site. It explicitly does not propose rebuilding Fruitful Lab, removes Kadence from future cost comparisons, assumes GoDaddy domain registration and prepaid A2 hosting until 2027, prefers Cloudflare hosting for the public Next.js frontend, and keeps WordPress on A2 as the phase-one headless CMS/editor to avoid a CMS learning curve during migration.

The current Fruitful Lab app is not just a marketing site. It is a tool-and-analytics system with:

- public lead/value tools,
- role-gated internal/admin areas,
- contractor-gated work areas,
- GTM data-layer event instrumentation,
- GrowthBook experiment infrastructure,
- a FastAPI/Postgres backend for auth and Pinterest stats.

## Target Monorepo Direction

The target repo shape is:

- `apps/lab/` - current Fruitful Lab Next.js app; hosted on Vercel as a sandbox/prototype platform.
- `apps/fruitful-pin/` - Fruitful Pin commercial marketing site foundation; static-first Next.js app with Cloudflare Pages as the preferred public frontend host.
- `apps/fruitful-lab-site/` - Fruitful Lab customer-facing umbrella marketing site foundation for `fruitfulab.com`; separate from the sandbox app on `fruitfulab.net`.
- `apps/bloom-whispers/` - future separate brand/site example.
- `apps/bricoli/` - future separate brand/site example.
- `packages/*` - shared code extracted only after real cross-app reuse exists.
- `backend/` - current FastAPI backend, used where needed and not assumed by every future brand app.

Current Fruitful Lab code lives in `apps/lab/`.

Working pattern:

- Keep separate brands as separate apps and deployments.
- Do not import directly across apps.
- Promote reusable code into `packages/*` before sharing it across apps.
- Keep hosting assumptions per app: Fruitful Lab sandbox on Vercel, Fruitful Pin public frontend on Cloudflare in the current plan, and Fruitful Lab customer site following the same Cloudflare/static-first direction as Fruitful Pin.
- Use Fruitful Lab as the prototype/sandbox space and promote mature tools into commercial brand apps through shared packages.

## Top-Level Layout Today

- `apps/lab/` - current Next.js App Router app for Fruitful Lab.
- `apps/fruitful-pin/` - separate Next.js App Router foundation for Fruitful Pin.
- `apps/fruitful-lab-site/` - separate Next.js App Router foundation for the public Fruitful Lab customer site at `fruitfulab.com`.
- `backend/` - FastAPI app with SQLAlchemy, Alembic, JWT auth, and Postgres.
- `docs/` - current memory, audits, implementation notes, guides, and archived plans.
- `prompts/` - LLM architect prompts and sprint plans.
- `Makefile` - root convenience commands for backend and Lab app tests/builds.
- `repo-tree.txt` - static repo tree snapshot.


## Fruitful Pin App Foundation

`apps/fruitful-pin/` is now the separate Fruitful Pin app foundation. It is intentionally not a production launch and does not change `fruitfulpin.com`, GoDaddy, A2, WordPress, or Cloudflare settings.

Current foundation:

- static-first Next.js App Router app,
- `output: "export"` for Cloudflare Pages compatibility,
- first-pass public routes for `/`, `/pinterest-services`, `/resources`, `/pinterest-fit-check`, `/blog`, root-level blog posts, `/case-studies`, `/about`, `/contact`, `/privacy`, `/privacy-policy`, `/terms`, and legacy `/services`,
- brand/site constants in `apps/fruitful-pin/lib/site.ts`,
- content boundary in `apps/fruitful-pin/lib/content.ts`,
- WordPress connection placeholder in `apps/fruitful-pin/lib/wordpress.ts`,
- local tests in `apps/fruitful-pin/__tests__/`.

First-pass checkpoint memory:

- Fruitful Pin should feel airy, breezy, editorial, warm, and Pinterest-specific rather than corporate, generic, or boxy.
- Primary CTAs use solid `#950952` pink. Gradients are for text highlights and occasional intentional accents, not CTA buttons.
- Top navigation should stay intentionally lean: Home, Blog, Services, Resources, and About. Case Studies, Contact, Privacy, and Terms can live in the footer and contextual page CTAs.
- Resources is a soft-conversion hub. It features the native Pinterest Fit Check and keeps guide/resource/blog paths underneath.
- Pinterest Fit Check is the Fruitful Pin-native diagnostic tool at `/pinterest-fit-check`; it lives inside `apps/fruitful-pin` rather than importing from `apps/lab`.
- Blog templates should support a sidebar, featured images, table of contents, key takeaways, pin graphic slots, pull quotes, comparison tables, FAQs, and reader navigation.
- Contact is the fit-call page: embedded TidyCal first, then the general inquiry form/email option. Do not wire new email automation, CRM, or form backend integrations without explicit approval.
- Case studies/proof is currently a first-pass holding structure until Susy is ready to build real visual case studies and proof packets.

Use `npm run build` from `apps/fruitful-pin/` or `make fruitful-pin-build` from the repo root to verify the static export. Cloudflare Pages should use `apps/fruitful-pin` as the root, `npm run build` as the build command, and `out` as the build output directory. If later WordPress preview, SSR, or dynamic route needs exceed static export, switch this app to the Cloudflare Workers/OpenNext path in a dedicated PR.

Local preview note for Codex:

- Request network permission before starting `next dev` or any local preview server. Fresh-thread testing on 2026-05-20 confirmed that Codex cannot bind `127.0.0.1:4173` without network permission and fails with `listen EPERM`; after permission is granted, the Fruitful Pin dev server renders locally.
- Confirmed local preview command target: `make fruitful-pin-dev` from the repo root, or `npm run dev:local` from `apps/fruitful-pin/`. Use `http://127.0.0.1:4173/` for browser review.

## Fruitful Lab Customer Site Foundation

`apps/fruitful-lab-site/` is the separate public customer-facing Fruitful Lab site foundation for `https://fruitfulab.com`.

Domain split:

- `fruitfulab.net` remains the sandbox/tools/experiments app in `apps/lab/`.
- `fruitfulab.com` is the public umbrella marketing site in `apps/fruitful-lab-site/`.
- `fruitfulpin.com` remains the Pinterest-specific commercial brand in `apps/fruitful-pin/`.
- Do not use `fruitfullab.com`; Susy confirmed the only correct .com domain is `fruitfulab.com`.

Current foundation:

- static-first Next.js App Router app,
- `output: "export"` for Cloudflare Pages compatibility,
- first-pass public routes for `/`, `/services`, `/how-we-work`, `/blog`, `/blog/[slug]`, `/resources`, `/about`, `/contact`, `/privacy`, and `/terms`,
- brand/site constants in `apps/fruitful-lab-site/lib/site.ts`,
- content boundary in `apps/fruitful-lab-site/lib/content.ts`,
- WordPress connection placeholder in `apps/fruitful-lab-site/lib/wordpress.ts`,
- sitemap and robots metadata routes,
- local tests in `apps/fruitful-lab-site/__tests__/`.

Brand and offer direction memory:

- Fruitful Lab is the bigger umbrella brand where Susi and Esteban can combine AI marketing, funnels, paid media, email, content systems, and workflow expertise.
- Fruitful Lab is the parent-company style home for Fruitful Pin, Bloom Whispers, Bricoli Studio, and future brands.
- Fruitful Pin and Fruitful Lab can share a family resemblance, but Fruitful Lab should lean more navy/gold and less pink while Fruitful Pin stays more pink/yellow and Pinterest-specific.
- Initial site scope includes Home, About, Services, How We Work, Blog, Resources, Contact, Privacy, and Terms.
- Case studies and tools/experiments are intentionally out of the first skeleton.
- Contact path uses `hello@fruitfulab.com` and a TidyCal booking destination. `NEXT_PUBLIC_TIDYCAL_URL` can override the default fallback.
- Phase-one CMS direction is WordPress as headless CMS/editor on the existing prepaid hosting model, following the Fruitful Pin approach.
- Cloudflare/static-first is the preferred public frontend hosting direction when launch work begins.

Use `npm run build` from `apps/fruitful-lab-site/` to verify the static export. Cloudflare Pages should use `apps/fruitful-lab-site` as the root, `npm run build` as the build command, and `out` as the build output directory. Do not point `fruitfulab.com` at this app until preview, content, analytics, redirects, and launch checks are explicitly approved.

## Bloom Whispers Editorial Framework

Bloom Whispers is a separate editorial and ritual brand under `apps/bloom-whispers/` with brand documentation in `docs/brands/bloom-whispers/`.

Current editorial memory:

- The Bloom Whispers Editorial Orchestrator is documented in `docs/brands/bloom-whispers/agents/orchestrator-agent.md`. It is the preferred user-facing coordination layer for multi-stage Bloom Whispers content work.
- Fundamental workflow objective: preserve Bloom Whispers' quality promise while reducing Susy's manual routing between separate researcher, writer, editor, creative, and publisher tasks. The orchestrator should keep deep research, source discipline, Bloom Whispers originality, SEO/Pinterest usefulness, safety boundaries, and human approval gates intact while making the current article state and next action obvious.
- Fundamental reader-arrival principle: research is used to make the article richer and to support the source list, not to make the opening feel academic. Every Bloom Whispers article must give a general English-speaking reader a familiar, sensory, plain-English doorway before introducing dense cultural terms, source names, botanical Latin, or institutional proof. If Susy cannot get past the opening, the draft is not approved no matter how high a prior score was.
- Every orchestrated article package should have `docs/brands/bloom-whispers/content-pipeline/<topic-slug>/pipeline-status.md`, using `docs/brands/bloom-whispers/content-pipeline/_templates/pipeline-status-template.md` as the durable state manifest.
- Bloom Whispers media production is a staged workflow: Media Strategy proposes five concrete Pinterest/article concepts by category, Susy selects, Creative Director creates prototype/creative direction, Production Agent creates ChatGPT-ready prompts plus Canva edit notes, and Publisher implements only approved assets or placeholders. Susy prefers generating text-included image drafts in ChatGPT and refining or rebuilding the text/layout in Canva; Codex image generation is not the default unless explicitly requested.
- The first orchestration pilot is Marigold, with status tracked in `docs/brands/bloom-whispers/content-pipeline/marigold/pipeline-status.md`; current state is live publish authorized / production deployment in progress as of 2026-08-13. The prior V3 editor verdict is superseded because Susy rejected the first-screen reading experience after the 9.1 score; V4 fixed reader arrival, V5 over-tightened and introduced confusing thesis language, and V6 restores V4 as the base with Susy's clearer line: "Marigold meaning changes by where the flower is placed." Susy approved V6 on 2026-08-12, while noting the writing style can still improve as a future polish/watch point. Media direction lives at `docs/brands/bloom-whispers/content-pipeline/marigold/media-ideas-v1.md`; selected concepts are recorded in `docs/brands/bloom-whispers/content-pipeline/marigold/media-selection-decision-v1.md`; prompt/Canva handoff is `docs/brands/bloom-whispers/content-pipeline/marigold/media/production-prompts-v1.md`; first generated PNG QA lives at `docs/brands/bloom-whispers/content-pipeline/marigold/media/asset-review-v1.md`; approved launch media handoff lives at `docs/brands/bloom-whispers/content-pipeline/marigold/media/selected-media-handoff-v1.md`; Publisher Brief Only lives at `docs/brands/bloom-whispers/content-pipeline/marigold/publisher-brief-v1.md`; Site Implementation lives at `docs/brands/bloom-whispers/content-pipeline/marigold/site-implementation-v1.md`. The article is implemented in `apps/bloom-whispers/lib/journalPosts.ts` with canonical clean route `/marigold-meaning/`, internal route `/journal/marigold-meaning/`, five selected assets staged in `apps/bloom-whispers/public/assets/marigold/`, FAQ/schema support, visible safety notes, and source list. A real sub-agent rerun was completed on 2026-08-12 with Writer, Editor/Critic, Media/Creative, Publisher readiness, Production, Publisher Brief, and Publisher QA outputs recorded in the Marigold pipeline. Future quote graphics should feel like wisdom/inspiration/motivation or a useful reminder, not merely cute or decorative.
- The lane-based research workflow is documented in `docs/brands/bloom-whispers/content-research-workflow-2026-06-06.md`.
- The post-research Writer Agent framework is documented in `docs/brands/bloom-whispers/agents/writer-agent.md`.
- The first pilot topic is Queen Anne's lace, with source dossier `docs/brands/bloom-whispers/queen-annes-lace-research-dossier-2026-06-06.md` and visual dossier `docs/brands/bloom-whispers/queen-annes-lace-visual-dossier-2026-06-06.html`.
- The Bloom Whispers Pinterest-to-Metricool scheduling workflow is documented in `docs/brands/bloom-whispers/pinterest-metricool-workflow-notes-2026-07-17.md`; use it before preparing or uploading Bloom Metricool CSVs.

Writing direction approved on 2026-06-07:

- Bloom Whispers articles must be accurate, reader-first, expressive, and original. Factual completeness alone is not enough.
- Use familiar language, short paragraphs, strong verbs, clear headings, and task-focused organization.
- Add a sensory intro / story lead, central curiosity object, and story ladder before flattening into SEO sections. The first 100 to 150 words should follow the reader-arrival ramp: common/familiar anchor, sensory curiosity, plain-English promise, then unfamiliar proper nouns or source-backed details later.
- Curiosity-led copy must create immediate tension, specificity, or a clear reader payoff. Do not treat a number, a vague "surprising things" construction, or ornate internal-brand phrasing as a hook. Public H1s, H2s, Quick Meaning boxes, and first-screen callouts should be plain, useful, and click-worthy before they become poetic.
- Every article should create Bloom Whispers original value: Bloom Wisdom, original quote options for Pinterest/social, synthesized plain-language definitions, and safe ways to bring the flower's meaning into the reader's life.
- Original Bloom Whispers lines may be poetic, inspirational, beautiful, funny, witty, strange, or Pinterest-friendly, but must be clearly distinct from source-backed historical, botanical, cultural, medical, or safety claims.
- Safety boundaries remain strict around foraging, ingestion, recipes, dosage, medicinal advice, and plant identification unless explicitly approved and source-supported.

Working research anchors for the writing framework:

- Nielsen Norman Group on web reading and scannability.
- Digital.gov on plain-language web writing.
- Purdue OWL on leads and inverted pyramid structure.
- Green and Brock on narrative transportation.
- Berger and Milkman on emotional activation and online sharing.
- Google Search Central on people-first helpful content.

## Frontend Layers

### App Router

`apps/lab/app/` owns Fruitful Lab routes, layouts, and Next route handlers.

Current route groups:

- `(site)` - public site shell with `SiteHeader`, `FlashBanner`, `SiteFooter`.
- `(flow)` - tool flow shell for public tool experiences.
- `(admin)` - admin-only area under `/admin`.
- `(contractor)` - contractor/admin-only area under `/contractor`.

Public routes:

- `/` - public hub when logged out. Logged-in users redirect by role.
- `/tools` - public tools index.
- `/tools/pinterest-fit-assessment` - public Pinterest Fit Assessment.
- `/tools/pinterest-potential` - public Pinterest Potential Calculator.
- `/case-studies` - coming-soon public page.
- `/hub` - knowledge hub preview.
- `/login` - login screen.

Protected routes:

- `/admin`, `/admin/*`
- `/contractor`, `/contractor/*`

### Layouts and Shared UI

- `apps/lab/app/layout.tsx` - root HTML/body and GTM injection when `NEXT_PUBLIC_GTM_ID` is present.
- `apps/lab/app/globals.css` - Tailwind import plus project tokens, light/dark variables, scrollbars, and PPC-specific visual tokens.
- `apps/lab/components/layout/*` - headers, footers, flash banner, logout, book-call button, flow shell/header.
- `apps/lab/lib/nav.ts` - shared public and contractor navigation config.


Working pattern:

- Server components by default.
- Client components only for interaction, browser APIs, or analytics event pushes.
- Shared visual tokens live in CSS variables, not scattered hard-coded palettes.
- Do not duplicate route paths in many places when `apps/lab/lib/nav.ts` can own them.

## Tool System

Public tools are explicit flows with typed config/data/compute layers under `apps/lab/lib/tools/*` and UI components under `apps/lab/components/tools/*`. These remain inside `apps/lab/` until a second app needs them; then stable reusable logic should move to `packages/tools` and reusable UI may move to `packages/tool-ui`.

### Pinterest Potential Calculator

Route:

- `apps/lab/app/(flow)/tools/pinterest-potential/page.tsx`

Key UI:

- `PinterestPotentialV1` - `welcome` variant.
- `PinterestPotentialV2` - `no_welcome` variant shell.
- `PinterestPotentialWizard` - core wizard.
- Step components under `apps/lab/components/tools/pinterestPotential/steps/`.
- View components under `apps/lab/components/tools/pinterestPotential/views/`.

Key logic:

- `apps/lab/lib/tools/pinterestPotentialConfig.ts` - variant constants and A/B enable flag.
- `apps/lab/lib/tools/pinterestPotential/compute.ts` - calculation logic.
- `apps/lab/lib/tools/pinterestPotential/pinterestPotentialSpec.ts` - typed spec/contracts.
- `apps/lab/lib/tools/pinterestPotential/leadMode.ts` - lead gating mode resolver.
- `apps/lab/lib/tools/pinterestPotential/leadGatingConfig.ts` - lead gating config.
- `apps/lab/lib/tools/pinterestPotential/leadToken.ts` - current lead-token stub/QA decoder.

Current variant contract:

- Variant type: `welcome | no_welcome`.
- Default: `welcome`.
- Cookie: `pp_variant`.
- `ENABLE_AB_SPLIT` is currently `false`.
- In non-production only, `?variant=` can override for QA.
- Page resolution order is query override, then cookie if A/B split is enabled, then default.

Current lead contract:

- Lead modes: `hard_lock | soft_lock`.
- Known leads come from authenticated user or token-derived lead.
- `resolveLeadFromToken()` is currently a stub/demo decoder, not server-signed verification.
- Optional `ppc_lead_mode` cookie exists as a future override input.

### Pinterest Fit Assessment

Route:

- `apps/lab/app/(flow)/tools/pinterest-fit-assessment/page.tsx`

Key UI:

- `apps/lab/components/tools/pinterestFit/PinterestFitAssessment.tsx`
- `IntroScreen`, `QuestionScreen`, `ResultsScreen`

Key logic:

- `apps/lab/lib/tools/pinterestFit/questions.ts`
- `apps/lab/lib/tools/pinterestFit/engine.ts`
- `apps/lab/lib/tools/pinterestFit/results.ts`
- `apps/lab/lib/tools/pinterestFit/tracking.ts`
- `apps/lab/lib/tools/pinterestFit/types.ts`

Current behavior:

- Client-side seven-question assessment.
- Generates a run id.
- Tracks start, question completion, final completion, result shown, and CTA click.
- Scores deterministically with typed answer/result contracts and guardrails.

## Authentication and Authorization

Authentication is JWT-based, with the frontend storing the backend access token in an HTTP-only cookie.

Cookie:

- `fruitful_access_token`

Frontend auth files:

- `apps/lab/lib/auth.ts`
- `apps/lab/middleware.ts`
- `apps/lab/app/api/auth/login/route.ts`
- `apps/lab/app/api/auth/logout/route.ts`
- `apps/lab/app/login/LoginPageClient.tsx`

Backend auth files:

- `backend/routers/auth.py`
- `backend/security.py`
- `backend/models.py`
- `backend/schemas.py`

Backend endpoints:

- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me`

Login flow:

1. Browser submits email/password to Next route `/api/auth/login`.
2. Next route posts OAuth2 form fields to FastAPI `/auth/login`.
3. FastAPI returns JWT access token.
4. Next route calls FastAPI `/auth/me` with the new token.
5. Next route computes role: admin, contractor, or general.
6. Next route sets `fruitful_access_token` and returns a role-safe `redirectTo`.
7. Login client navigates to `redirectTo`.

Authorization model:

- Admin: `user.is_admin === true`.
- Contractor: `groups` includes `"contractor"`.
- General: authenticated but not admin/contractor.

Protected route enforcement:

- Middleware protects `/admin` and `/contractor`.
- Middleware calls backend `/auth/me` to validate token and role before render.
- Admin layout calls `getCurrentUser()` and fail-closes to login/tools/contractor.
- Contractor layout calls `getCurrentUser()` and fail-closes to login/tools.
- Backend admin APIs use `get_current_admin_user`.
- Backend contractor dependency exists as `get_current_contractor_user`, though current contractor pages are frontend placeholders.

Working pattern:

- Do not rely on UI-only gating.
- Keep role decisions explicit.
- Keep the backend `/auth/me` response as the source of session truth.
- Preserve safe `next` handling in login redirects.

## Experiments and Feature Flags

Experiment config:

- `apps/lab/lib/experiments/config.ts`

GrowthBook integration:

- `apps/lab/lib/growthbook/middleware.ts` - Edge-safe middleware assignment.
- `apps/lab/lib/growthbook/edgeAdapter.ts` - Edge-safe adapter import.
- `apps/lab/lib/growthbook/flags.ts` - server-side adapter with tracking callback.
- `apps/lab/app/api/debug/growthbook/route.ts` - debug/health endpoint.
- `apps/lab/app/api/experiment-events/route.ts` - dev-friendly event intake.

Current registered experiment:

- Key: `pinterest_potential_variant`
- GrowthBook key: `pinterest_potential_variant`
- Variants: `welcome`, `no_welcome`
- Default: `welcome`

Assignment pattern:

- Middleware is the assignment layer.
- Pages should read cookie/query state and render; they should not call GrowthBook directly.
- Middleware ensures stable anonymous id cookie `fp_anon_id` when assignment is enabled.
- Middleware persists variant cookie `pp_variant`.
- GrowthBook is attempted first; local weighted fallback is used if GrowthBook is unavailable.

Current important reality:

- `ENABLE_AB_SPLIT` is set to `false`, so the live resolver defaults to `welcome` unless a non-production query override is used.

## Analytics

GTM/Data Layer:

- Root GTM injection lives in `apps/lab/app/layout.tsx`.
- Data-layer helpers live in `apps/lab/lib/gtm.ts`.
- `window.dataLayer` typing lives in `apps/lab/types/global.d.ts`.

Generic helper pattern:

- `pushEvent(eventName, params)` is the primitive.
- Generic tool helpers wrap `tool_view`, `tool_start`, `lead_submit`, and `cta_click`.
- `useToolAnalytics()` fires `tool_view` once and exposes `trackToolStart`.

Pinterest Potential events:

- `ppc_view_start`
- `ppc_start`
- `ppc_answer`
- `ppc_complete`
- `ppc_cta_click`
- `ppc_lead_view`
- `ppc_lead_submit`
- `ppc_lead_skip`
- `ppc_back`

Pinterest Fit events:

- `assessment_started`
- `assessment_question_completed`
- `assessment_completed`
- `result_strong_fit`
- `result_possible_fit`
- `result_not_right_now`
- `cta_fit_call_clicked`

Working pattern:

- Emit events to `window.dataLayer`.
- Let GTM decide destinations.
- Do not add direct `gtag()` calls.
- Keep event schemas stable and flat enough for GTM/GA4.
- For new tools, define tracking close to the tool library and call through `pushEvent`.

## Backend Layers

Backend entry:

- `backend/main.py`

Routers:

- `backend/routers/auth.py`
- `backend/routers/stats.py`
- `backend/routers/admin_pinterest_stats.py`

Core modules:

- `backend/config.py` - env config for OpenAI and JWT.
- `backend/db.py` - SQLAlchemy engine/session/Base, requires `DATABASE_URL`.
- `backend/security.py` - password hashing, JWT, current-user/admin/contractor dependencies.
- `backend/models.py` - SQLAlchemy models.
- `backend/schemas.py` - Pydantic schemas.
- `backend/utils.py` - parsing helpers for stats ingestion.

Models:

- `User`
  - `email`, `full_name`, `hashed_password`
  - `is_active`
  - `is_admin`
  - `groups` JSON list
  - timestamps
- `PinterestAccountStatsMonthly`
  - `account_name`
  - `calendar_month`
  - `impressions`
  - `engagements`
  - `outbound_clicks`
  - `saves`
  - `uploaded_at`
  - timestamps
  - unique `(account_name, calendar_month)`

Migrations:

- Current migration head: `backend/migrations/versions/3acct101026_account_access.py` (legacy snapshot `c1a2b3c4d5e6` → validated baseline `0f1db0936876` → game `2cdmx101026` → accounts `3acct101026`)
- Original incremental legacy scripts remain under `backend/migrations/_legacy_versions/` for audit. The supported deployed legacy head is connected through an active frozen snapshot; older archived revisions are not automatically adopted.

## Frontend/Backend Contract

Required frontend env:

- `API_BASE_URL` - server-side origin used by middleware, auth, and Next API proxies.
- `NEXT_PUBLIC_API_BASE_URL` - browser/server helper fallback used by legacy dashboard stats fetch.
- `NEXT_PUBLIC_GTM_ID` - optional GTM container id.
- `GROWTHBOOK_CLIENT_KEY` and optional `GROWTHBOOK_API_HOST` - optional experiment SDK config.

Backend required env:

- `DATABASE_URL`
- `JWT_SECRET_KEY`
- optional `JWT_ACCESS_TOKEN_EXPIRE_MINUTES`
- optional `OPENAI_API_KEY`

Primary contracts:

- Frontend `/api/auth/login` proxies backend `/auth/login` and `/auth/me`.
- Frontend `getCurrentUser()` calls backend `/auth/me`.
- Middleware calls backend `/auth/me`.
- Admin frontend proxies under `/api/admin/pinterest-stats/*` forward to backend `/admin/pinterest-stats/*`.
- Legacy dashboard helper calls backend `/pinterest-stats/monthly` directly with bearer token.

Admin Pinterest stats contract:

- Backend `/admin/pinterest-stats/upload` accepts multipart form data with `account_name` and `file`.
- CSV header detection expects normalized fields including `date_range`, `impressions`, `engagements`, `outbound_clicks`, and `saves`.
- Upload upserts by `account_name + calendar_month`.
- Backend `/admin/pinterest-stats/accounts` returns a string array.
- Backend `/admin/pinterest-stats/monthly?account_name=...` returns rows for that account.

## Known Drift / Watch Points

- `docs/SYSTEM_IMPLEMENTATION_AUDIT-2026-01-10.md` is historical and stale in several areas. Use the 2026-05-15 audit for current work.
- Some comments and older prompts still describe contractor route examples or dashboard redirects from prior iterations. Verify against `apps/lab/app/` and `apps/lab/middleware.ts`.
- `apps/lab/app/(admin)/admin/analytics/page.tsx` currently expects accounts as `{ accounts: Account[] }` in one code path, while the proxy/backend returns a raw string array. This looks like a runtime bug or unfinished refactor; verify before relying on that UI.
- `backend/routers/stats.py` still contains older `/pinterest-stats/upload-csv` behavior that constructs monthly stats without `account_name`, even though the model now requires it. Treat `/admin/pinterest-stats/*` as the current admin ingestion path.
- `resolveLeadFromToken()` is not secure verification; it is a stub/demo decoder.

## Testing and Verification

Root commands:

- `make backend-test`
- `make lab-test`
- `make lab-build`
- `make test`
- `make all`

Direct commands:

- `cd backend && uv run pytest -q`
- `cd apps/lab && npm test`
- `cd apps/lab && npm run build`
- `cd apps/lab && npm run ci`

Test surface:

- Backend tests cover auth, auth protection, config, DB schema, health endpoints, Pinterest stats API, security, and Pinterest Fit spec/scenarios.
- Frontend tests cover routes, middleware auth, dashboard, auth helpers, GrowthBook/experiment helpers, Pinterest Potential compute, Pinterest Fit engine/components, public landing, and layout components.

## How To Work With This Project Going Forward

1. Start by reading `docs/REPO_GROUNDING_PACK.md` and this file.
2. Verify current code before trusting old prompts, archived docs, or dated audits.
3. For route or auth changes, inspect `apps/lab/app`, `apps/lab/middleware.ts`, `apps/lab/lib/auth.ts`, and backend auth dependencies together.
4. For tool changes, keep UI, typed config, compute/scoring, and tracking contracts aligned.
5. For analytics changes, update `apps/lab/lib/gtm.ts` or tool-specific tracking helpers and document event schema changes here.
6. For experiment changes, update `apps/lab/lib/experiments/config.ts`, middleware assignment logic, and the tool page resolver together.
7. For API/data changes, update backend model/schema/router, migrations, frontend proxy/helper, and tests together.
8. When architectural contracts change, update this file and add or refresh a dated implementation audit.


### Sanctuary narrative and atmosphere · 2026-10-01

- The 21-chapter Sanctuary reader now includes an integrated literature pass;
  `Chapter.sections` and `Chapter.paragraphCitations` supply optional headings
  and paragraph-level source links. Source numbering follows each chapter’s
  source list, including evidence needed by its retained exhibits.
- Separate soot/shadow and flame passes share a bounded native WebGL canvas.
  Fire uses a transported, cooling heat field and five procedural depth slices;
  no fixed flame columns. The original Canvas2D embers remain independent.
  Both obey manual motion,
  reduced motion and hidden-page suspension. WebGL failure leaves reading and
  embers usable. New lifecycle tests cover suspension, restoration and cleanup.
- The access exhibit separates ownership from readiness in either order. It
  does not imply that an expansion must be bought before its gameplay
  prerequisites can be completed.
- Historical state for this atmosphere change: original-only public media was
  retained then; the 3 October editorial selection above supersedes that rule. ESLint excludes generated `.next-research` output alongside
  `.next`; source files in research routes remain linted.
- Editorial sources, interpretation boundaries and methods are summarized in
  `docs/sanctuary/LITERATURE_PASS.md`.

### Sanctuary reading restraint · 2026-10-02

- Only the subdued upper fringe of the fire appears at the true document end;
  a final in-flow marker follows all reader content and expanded evidence.
  Leaving the bottom hides fire and skips its simulation/shading passes.
  Shadows and embers keep their independent ambient behavior.
- The cover devil has brighter eye cores and a wider warm halo, with a steady
  glow when motion is disabled. Rounded SVG numbers prevent engine-dependent
  hydration differences in the procedural mosaic.


## Loopforge learning prototype — 2026-10-03

The Stepanoskin group now includes two English Loopforge readers (8 overview and
17 architecture chapters) and an eight-shift director console at
`/stepanoskin/loopforge`. Routes/components/logic are scoped to `apps/lab`; owned
art uses the versioned `loopforge` asset pack. See `docs/loopforge/README.md`,
`DELIVERY_CHECKLIST.md`, `ARCHITECTURE_DECISIONS.md`, `BDI_AND_PROTOCOL_REVIEW.md`
and `OPERATIONS_AND_EVALS.md` in that directory.

`POST /api/loopforge/run` validates a bounded seed/command history and reconstructs
server state with `lf-teaching-1`; the public demo allows forks and has no account,
scarce currency or shared-world claim. The pure TS kernel has explicit integer
rules and seeded replay. A small deterministic BDI advisor recommends one-shift
doctrine; persistent autonomous BDI and LLM intention admission remain future work.

`GET/POST /api/loopforge/narrative` is a separate slow lane. It derives evidence
from the kernel, validates structured OpenAI output, and cannot mutate mechanics.
The paid path requires server credentials, a private gate and a durable Redis
reservation budget. It fails closed without configuration. Narration artifacts
retain source hash, model/prompt, usage and latency. Twelve real responses across
two prompt versions and cached retrieval are verified within the owner-approved
$1 allocation. `docs/loopforge/LIVE_EVALUATION.md` records costs, latency and
remaining semantic defects; envelope acceptance is not a human quality score.

Original Stepanoskin landing now links to both decks, the console, Sanctuary
and the Production Systems profile, preserving its translated menu labels.
The broader front-page redesign is deferred. Current Sanctuary work and the
reference Loopforge repository remain separate.

## Production systems profile · 2026-10-03

Public `/stepanoskin/production-systems` is a professional profile and methodology
presentation for Stepan Oskin, linked from the six-language `/stepanoskin` menu.
The profile is in English and sets its own language scope. It presents abstract
current-role context at Prodigy Education, publicly verifiable work, an original
production-loop diagram, four illustrative applications, primary-source notes,
and LinkedIn/print actions. It discloses no internal project details or results.
Static server content and scoped CSS contain most of the page; small client
components handle domain selection and printing. Profile actions reuse `cta_click`.
No auth, API, experiment assignment, dependencies, or other apps change.
See `docs/brands/lab/production-systems-profile.md` for the brief, sources and checks.


### Production profile procedural scenes · 2026-10-03

`/stepanoskin/production-systems` now has eight server-rendered SVG studies based
on Mechanical Turk engravings. `ProfileMotion` owns one visibility observer and
CSS-motion lifecycle, with the independent persistent preference
`production_systems_motion_v1`; reduced motion and hidden/offscreen states stop
movement. No JavaScript retains complete still illustrations. Fine figure paths
are generated offline from the credited public-domain Racknitz plate; no runtime
raster references, fonts, dependencies or per-frame React updates are added.
Professional facts, APIs, analytics and experiment contracts are unchanged.
See `docs/brands/lab/production-systems-design/DESIGN_GUIDELINES.md` for provenance
and `docs/brands/lab/production-systems-evidence/engraving-verification.md` for checks.

Opening lighting refinement (2026-10-04): `turk-lighting.ts` defines the shared
orthographic key and receiver planes. Server-rendered floor/overhang penumbrae,
pierced gear shadows and projected hand shadows replace independent offsets.
There are now 47 synchronized hero animations; Slow/Medium/Fast remain
0.55/1.1/3×. Figure silhouette reuse avoids duplicate vector data. Design
Guidelines v1.9 and `production-systems-evidence/turk-lighting-verification.md`
record the contract and production checks. No new client boundary or frame loop.

Operator composition (2026-10-05): Figure 1 is accepted as complete. Design
Guidelines v2.5 capture its shared quality bar while requiring each later figure
to own its composition. `TurkOperator.tsx` supplies a side cutaway with a sectioned
front wall concealing the lower body, complete engraved Turk above, connected
controls and matching public/indicator/private boards. One 12-second e2–e4
move coordinates operator hands, input lever, Turk arm, both pawns and indicators. The visible candle at
(222, 200) casts a 1.4× silhouette; shared light keyframes move it opposite the
flame while keeping source/caster/receiver aligned. HNF reconstruction evidence
is distinguished from Racknitz's credited character studies. Nine meshing display gears
in two planes and finished walnut joinery inherit Figure 1's material language.
Thirty-one local CSS animations use the existing lifecycle; no new client code
or filters. The upper board now sits within a shorter 68/62-unit articulated
reach; its underside indicators derive from the same board geometry. A tapered
waist, seated lap, shorter resting arm and cloth folds balance the complete figure.
The owner rejected moving the operator's arm behind him. Preserve the original
raised hand and forward lever (grip 334,182; pivot 340,244). The hand pulls toward
the body through 14 degrees; a rigid link and roof rocker transfer the movement.
Only the downstream shaft and its recessed supports belong on the far wall.
See guidelines v2.5 and `production-systems-evidence/operator-restored-verification.md`.


### Sanctuary cinema/catalog plates · 2026-10-03 · local draft

- `AudienceEconomy` now contains a full-width original cinema and three inspectable
  catalog-cover parodies. `cover-references.ts` shares source/creator metadata
  between the drawings and public credits; the Netflix logo retains its manifest.
- `useLivingPlate` gates CSS atmosphere by intersection, document visibility and
  both motion preferences. Native cover dialogs mount enlarged artwork on demand.
- Pass history and delivery constraints: `docs/sanctuary/CINEMA_CATALOG_ART_PASSES.md`.
  This draft is being submitted for PR review; later chapters remain iterative.

## Loopforge entrance conveyor · 2026-10-04

The entrance preserves the restored Canvas2D factory illustration. It now fills
one responsive stage with a compact horizontal text menu and menu-side reset
station. The full conveyor stays visible in the initial desktop/phone viewport;
short landscape uses a compact composition. Brain folds retain illustrated
material shading, seeded variants, damaged cases and cyan braided fibres.

`factory-light.ts` projects a continuous vertical-shaft beacon revolution.
Its housing stays upright below the belt. Cached soft fans, projected cargo
silhouettes, local metal reflections and a viewer-facing flare share its phase;
subtle amber becomes red on a jam. The held line periodically takes up slack,
strains and releases without advancing. The nearby handle tugs and its instruction
is linked to the button. Pointer pull, click and keyboard share one restart action.

There are no new dependencies or runtime image assets. Decorative state remains
separate from simulation/model calls. Cached sprites and a reduced-resolution
light layer run within the shared 30fps, 1800×1100 buffer and 1.25× resolution
limits. Manual/OS preferences, offscreen and hidden-document suspension remain;
pause reuses the renderer. Compact reader/play conveyors are unchanged, and
chapter 01 still has no Working Exhibit. Implementation and measured evidence:
`docs/loopforge/ILLUSTRATED_STAGE.md`. Field/physical-phone performance remains
unmeasured; owner visual acceptance is separate from implementation checks.


### Sanctuary opening sequence — 5 October 2026

The `apps/lab` Sanctuary reader has 24 chapters. Stable opening routes are
`insert-coin` (Pong / the occasion), `studio-to-screen` (business chain and
source-backed platform/cloud charts), and `how-many-lives` (the existing Gauntlet
case). Earlier routes remain valid; navigation derives from the chapter catalog.
Only active-chapter media/notes are serialized; new comparison/charts load for the
business chapter. No backend, auth, asset cache contract or other app changed.
See `docs/sanctuary/BUSINESS_OVERVIEW.md` for data definitions and validation.


### Loopforge prehistory story workshop — 5 October 2026

`/stepanoskin/loopforge/overview/before-the-factory` is a dedicated concept-art
review gallery within The Game. It is linked from the opening chapter and game
chapter navigation, without renumbering the eight overview chapters. Twelve
original paintings explore six alternative social histories, explicitly outside
established canon. The server-rendered gallery uses its own `loopforge-prehistory`
immutable media pack and on-demand native image dialogs; existing chapters do not
import the gallery manifest or content. Brief, provenance and verification:
`docs/loopforge/PREHISTORY_GALLERY.md`.

### Loopforge supervisor scenes — 6 October 2026

The existing `overview/the-cast` chapter is now titled “The supervisors.” Its
scene browser maps 62 owner-supplied paintings to five characters, 30 room
assignments and ten pairings. `supervisor-content.json` separates original
Python rules, art studies and proposed refusal paths. The new
`loopforge-supervisors` media pack uses the existing immutable contract; its
manifest reaches only this chapter and inspectors mount on demand.
`docs/loopforge/SUPERVISOR_ATLAS.md` records provenance and validation;
`STORY_BIBLE.md` preserves the edited global opening and first-shift bridge.
Do not expose the replacement-plan revelation at first-shift entry or describe
independent refusal as implemented in the website’s teaching prototype.


### Sanctuary world-building chapter · 7 October 2026 · local draft

The reader now has 30 chapters. `making-worlds` follows `rockstar-world` and precedes `concord` within the first act. It compares production approaches, explains CDPR’s Unreal partnership, and introduces the author’s Loopforge experiment. The chapter manuscript is `docs/sanctuary/WORLD_BUILDING_MANUSCRIPT.md`. A separate `sanctuary-worlds` asset pack holds three bounded game citations and one owner-authorized Loopforge concept painting. Per-image rights records are in `world-media.json`; the public register distinguishes policy scope from criticism/review rationale. `WorldWorkshop` switches captured fourth-shift outcomes from the actual Loopforge teaching engine (seed 42, same three prior shifts); changing the authored account does not alter the event. It makes no live model request. Wider character agency remains a design ambition. Chapter 1 and other project worktrees are preserved.


### Loopforge procedural commissioning — 2026-10-09

`/stepanoskin/loopforge/play/factory-floor` is a separately loaded Babylon.js 9.30.0 scene, with a framework-free TypeScript fixture kernel and replaceable local clock host. Construction and production share the camera/map; night permits ordered placements, morning precedes a one-minute test shift, and an eighteen-hour shift / six-hour charge world schedule is represented by three-second authored transition cards. The new `loopforge-time-transitions` immutable pack records source prompts and town-scale art references. The fixture contains no private game state, persistence, quota production or LLM calls; the existing `/play` protocol and economics remain unchanged. See `docs/loopforge/PROCEDURAL_FACTORY_STUDY.md`.

### Loopforge calibrated first floor — 2026-10-09

The separate `/stepanoskin/loopforge/play/factory-floor` now renders the full original-map floor, repacked within a 280 × 200 tile extent (six managed rooms and three support zones). Only Security and Conveyor are unlocked on turn one; later wings are covered and sealed. `lib/loopforge/spatial/floor.ts` owns revised footprints, fourteen physical portals, locks, direct supervisor-contact edges and deterministic tile routing. The commissioning snapshot is v4 (spatial map v5) and includes map version, unlocked IDs, per-worker integer positions and room membership. The floor-plan dialog and Babylon renderer share that definition. Original Sim4 / sim_sim adjacency discrepancies are explicitly reconciled in `docs/loopforge/FACTORY_FLOOR_CALIBRATION.md`. Existing `/play` authority and APIs are unchanged. The explicit Equipment study view stages 21 procedural equipment groups across all six rooms, with worker-scale operator and encounter spaces; it does not grant room access or buy equipment. Typed reference placements live in `lib/loopforge/spatial/equipment.ts`; `spatial/capacity.ts` records 18 empty expansion plots, delivery aisles and local camera framing. The Forge is 80 × 56 m with 2,068 m² reserved; equipment remains at its previous physical size. Whole room and Work area separate construction planning from close observation. This supersedes the 105 × 75 scale study, which the owner found too small. See `docs/loopforge/FACTORY_SCALE_AND_EQUIPMENT.md` for source art, dimensions and validation.


Loopforge room refit (10 October 2026): the 280 × 200 scale remains, but room bounds now reclaim broad infill. All nine halls share a 15 m cornice. Theatre (68 × 88 m) and Logistics (52 × 96 m, stable `shipping` ID) fill the eastern rectangles. The 41,536 m² footprint contains 40,032 m² of room floor, 984 m² of narrow pipe walls and 520 m² of passages outside rooms. A dedicated 8 m Security–Theatre corridor adds the fourteenth connection; it requires Theatre unlocked and is sealed on turn one. The thirteen earlier relationships, machine scale and opening crew route survive. Spatial v5, commissioning shape v4. The source-generated SVG, runtime map and Conveyor design tab share these records; build checks map freshness. See `docs/loopforge/FACTORY_FLOOR_CALIBRATION.md`.

### Sanctuary chapter 2 historical opening · 9 October 2026

The current 35-chapter reader opens `studio-to-screen` with `BusinessHistory`: separate continuing arcade, PC and console lanes. Twelve sourced milestones distinguish packaged software from platform competition, then stores, catalogs and cloud routes. Both PC and console histories reach cloud play; PS Now’s 2016 Windows app makes the ecosystem/device crossover explicit. The arcade rail preserves pay-per-play continuity without claiming unchanged hardware. Desktop shows all lanes; mobile selects one lane and wraps its milestones into two columns. The instruction precedes the controls. Original compact SVGs retain bounded, visibility-gated motion; Steam reuses its 5,030-byte unchanged official mark through chapter-scoped assets and the public rights register. The catalog is a collection of original covers with a membership band, not a TV screen. `business-map` remains after the introduction and `market-map` after the access/computing comparison. Composition, references and performance are recorded in `docs/sanctuary/TIMELINE_CRAFT_PASSES.md`. Chapter 1, chapter 3 and the asset/cache, backend and auth contracts are unchanged.

- Chapter 2 cloud-history evidence now distinguishes OnLive on PC/Mac (2010), PS Now on PS4 (2014) and Windows (2016), and Xbox cloud on Android (2020) and PC browsers (2021). The prose connects Sony’s quoted invitation to earning from its library beyond console owners; the market map follows that account.


Loopforge webview direction (10 October 2026): the accepted layout now leads into lobby art calibration. `/stepanoskin/loopforge/architecture/webview` documents Babylon.js hybrid rendering, frontend profiling and versioned asset/CDN delivery. Original lobby art anchors autonomous, modifiable pay-claim desks; worker wages and claims are new design direction, not implemented economy. `WEBVIEW_RENDERING_AND_ASSETS.md`, `LOBBY_ART_DIRECTION.md` and `ASSET_PREFAB_PIPELINE.md` distinguish existing procedural/image delivery from proposed authored 3D kits, lightmaps and GLB/KTX2 schema/tooling. No simulation, spatial or asset-schema change in this pass.


Loopforge lobby kit and route (11 October 2026): the public viewer route is `/stepanoskin/loopforge/play/factory-floor`; the old study address is removed without a redirect. The Webview chapter links to it. `spatial/lobby.ts` defines a presentation-only desk kit and five placements. `lobby-scene.ts` combines native desk/CRT/lamp/pipe geometry with the immutable `loopforge-lobby` image release, two staged clerks, paper/stamp cues and a toggleable feeder. Worker pay is still unimplemented. Accepted room bounds, portals and simulation versions are unchanged. Desktop/mobile evidence belongs in `LOBBY_VISUAL_PASS_2026-10-11.md`. `floor:build` and `floor:preview` provide opt-in bounded-memory local builds and production previews; Vercel defaults are unchanged. Idle rendering is bounded, reduced-motion stopped scenes render on changes, and desk lights are scoped to nearby geometry.

Loopforge factory-floor design gate (11 October 2026): owner requests a dedicated scale/grain/motion design pass before further building. `FACTORY_FLOOR_VISUAL_SCALE_PLAN.md` preserves the accepted large layout. The owner clarifies console-led navigation: one selected room through three authored CCTV angles; focused building/operating/decision workspaces carry the actor role and return to that console context. CCTV positions are distinct from rendering/detail levels. One simulation and renderer share a total multi-camera budget; projected-pixel detail, material scale, task-linked motion and joint visual/performance gates apply to the actual console composition. Review tab: `/stepanoskin/loopforge/design#floor-scale`; linked from the Webview engine chapter. Targets are proposed, not implemented or certified; current renderer and simulation remain unchanged. Calibrate one combined lobby/Security/conveyor slice before room expansion.


Loopforge character-review contract (13 October 2026): the shared catalog and review-contract records define six evidence gates across LIMEN, Worker 01 and STILETTO. Cathexis, Rivet Witch and Thrum are awaiting models, not playable entries. Acceptance applies to named slices; source motion and corrections remain separate. See `docs/loopforge/production/CHARACTER_REVIEW_STRUCTURE.md`. New intakes should extract a common player shell rather than duplicate the entire viewer.


Loopforge cast-to-show contract (17 October 2026): Worker 01’s corrections are owner-approved; LIMEN, STILETTO and CATHEXIS have current review players. `/stepanoskin/loopforge/play/scene-studies` now rehearses three isolated encounters with the accepted bodies, addressed in-world speech, deterministic seek and storyboard/evidence export. `lib/loopforge/encounters` owns admission, atomic actor/station reservations, phases, cancellation and attributed hearing; authored intent providers are replaceable by BDI. The legacy agent fixture shares its reservation primitive. The day engine still owns economy/settlement; multi-day integration, crowd navigation, contacts and blends remain pending. Both day-one advisers now propose LIMEN/Security and STILETTO/Conveyor; explicit override remains available. Engine versions are first-shift-1.0.1 and first-turn-2.0.1, with unchanged transport/schema. `FIRST_FIVE_DAYS_SHOW_PROPOSAL.md` records the constrained rivalry, evidence-based morning proposals and differing week-one outcomes; `production/ROOM_ASSET_BRIEFS.md` proposes compact occupied Lobby/Security interiors and modular Meshy kits without changing current floor geometry. Scene links live in the design deck’s Characters & Motion section.

## Day 1 source continuation · 24 October 2026

Owner expanded the private Loopforge candidate to three starting rooms and a full shift. Runtime contracts, provisional staffing and unresolved Sam/night-art gates are in [DAY_ONE_RUNTIME.md](loopforge/DAY_ONE_RUNTIME.md). Frozen R2 and production acceptance remain separate; this source checkpoint is not a released or visually accepted build.


### Day 1 R2 isolated source checkpoint (2026-10-24)

Chronology now counts tutorial output before Sam clearance/helpers, then paired production with jo joining before Forge, later staffed output, and twelve actual outside transitions beyond y144. Cumulative outputs are 1/2/3. Arrival-only fixtures support Lobby without broadening the managed-room equipment contract. Camera input is locked during normal entry/Security reprise; transient explicit rehearsal override is separate. Typed speech/reaction/action/silence turns and an empty exact-art binding are prepared; no final reaction art or new authored exchanges are claimed. Current pure replay is596.9action seconds, before reading dwell. Required Sam bank/support and visual/end-to-end acceptance remain unavailable; this is not a complete playable-release claim.


### Day 1 R3 source checkpoint (2026-10-24)

The latest 8m Security source replaces the prior compact alternative. Temporary Sam inspection is explicit credential-status presentation, using existing Quiet_Wait/Listening_Gesture with no physical transfers or Draw_ID/Stow_ID alias. Credential validity still guards clearance. Max checks once during the doorway reverse; onward admission requires that clearance and cleared traffic. Ed pickup and Sam kneeling overlap; Ed retreat and complete Sam release overlap, preserving full pickup/stow/release clips and Bob ignorance. Page/export consume original Visual frames and reaction assets; final authored reaction bindings and night image remain pending. Pure replay reaches22actions/12030ticks/601.5s, three outputs and12outside/night. Full runtime remains blocked: jo/max/mae/kit/lou/ben each lack Draw_ID/Stow_ID in all delivered bank levels. No fallback or skipped inspection is authorized for them. Sam precise polish is deferred by owner; actual visuals/contact/application build/performance remain unaccepted.


### Day 1 R4 / shared execution checkpoint — 24 October 2026

Writer R2A supplies108typed turns/13standalone reactions, bound to original state/action phases; words/timing are checked in pure replay. Explicit temporary credential status now covers Sam, jo, max, mae, kit, lou, ben; all clearances stay real and card custody remains stored. Full replay counts tutorial/paired/staffed outputs1/2/3 and12outside/night. The exact supplied night PNG is included for review, not accepted by Visual/owner.

Shared scripted/test-policy selectors enter the same admit/advance/project world. Movement(point/entity), inspection interaction, guarded operation, speech/yell and strike compile to existing Action/Phase/component records;10parity cases cover state/events/presentation, blocked paths, away-from-control rejection and cancellation. The bounded test-policy selector is not general BDI. ECS here means explicit stable-ID component records and deterministic systems, not a new ECS runtime.

The local encounter snapshot separates copied public state and presentation and is used by rehearsalView. It is versioned loopforge.encounter.local/2; it does NOT implement LegacyKVP0001 transport envelopes, handshake/subscriptions, diff recovery, canonical JCS step hashes or a persistent network world. These remain protocol migration work, not hidden compliance claims. Renderer coordinates, camera and art cannot commit movement, custody or output. Full application build/browser/contact/performance/voice/taste acceptance remain open.


### Loopforge R5 source correction — 2026-10-24
The bounded encounter retains its complete authoritative event history; the 512-event display-style truncation lost initial speech/hearing in the longer Day 1. Automatic entry ends at the real Intake input, with six manual control gates across the full day. The separately granted review harness uses two full 734-second action cycles, two-second dwells at each gate and five seconds at night: minimum1502s measured,30s warmup,120s scheduling margin,1652s actual-start ceiling. Numeric quality gates stay unchanged. Common movement consults the connector reservation; swept body clearance, assigned-room authority and generic safe station handover remain unimplemented. CCTV camera proposals remain unaccepted and unintegrated; no browser/performance acceptance follows from source checks.

### Loopforge R6 source candidate — 2026-10-24
R6 applies Director D3's108 turn/shot decisions and150-tick doorway phase;12-second threat speech continues across the real Max check. Level L2 adds optional batch swept-root traversal to the existing kernel, preserving connector/admission guards;0.4m fixture proxy and0.85m root separation are not mesh/hand/blade clearance. Local support assignments/reporting now include actual STILETTO travel; bob/sam share a held exit exchange before all12 leave. Temporary inspections and real1/2/3output history remain. Player pause is separate from authored reading/control holds; reaction docks remain visible; night art is contained with live result chrome outside it.
Fixed-lens16:9 CCTV machinery is implemented and source-fixture checked, but the mount registry remains empty pending the definitive jointly selected Director/Level delivery. No operational CCTV coverage is accepted. The minimal-dressing comparison hides only room-module meshes, retaining the same world/actors/stations/routes/cameras and allocated resources; it measures draw cost, not loading/memory savings. Performance timing derives from the actual registry; numeric thresholds remain unchanged.
The complete source replay passes, but the expanded existing test suite has47passes/16failures, including superseded card/single-output assumptions and unresolved fixture expectations. This is not a build-ready or visually accepted release. R5 stays frozen. Exact evidence, failed attempts, patches and conditional review request are in Engine's R6-complete-integration packet.

### Loopforge R7 source candidate — 2026-10-24
R7 supersedes the historical R6 source-status note: the three jointly selected fixed16:9 operational feeds are installed, with960px scrollable detail and ordinary Story view. Exact jo silent-wait provenance and real138/108.5shutdown listening travel are integrated. Paired bob/Sam crew bookkeeping now reflects actual staffing; four staffed socket/cancellation guards remain. The current18shot recorder replaces obsolete14shot membership without changing numeric thresholds. Full pure replay15582ticks/3outputs/12outside/night passes; fixture repairs retain custody, injury, order, automatic entry, event history and guarded output. See docs/loopforge/DAY_ONE_RUNTIME.md and private R7 evidence for current validation/remaining actual-view gates. NightR1 remains provisional; no browser/build/performance acceptance is inferred.

### Loopforge R8 early review cut — 2026-10-24
Runtime matches validated R7 with138/108.5 shutdown listening mark; exact authorized nightR2 replaces the displayed/exported artwork. R1/R7 originals stay preserved. Full-image contain, aspect reservation, live controls outside artwork and actual all-departed/night state remain. Later-day Systems proposals are not implemented by this image cut. Actual build/mobile/render/performance and owner taste remain open.

### R8 final phase interface — 2026-10-24
Common process admission now validates the single-workpiece transition and reserves it across setup/execution; changed stage cancels before result. Public stationOccupancy distinguishes physical presence from assignment/authority. Local snapshot schema /3 carries this field and rejects /2. Night requires all actual shutdown predicates and12departures; unsupported future action kinds fail explicitly. Day1 counts/words/timing/routes remain; S3's eight-post/authority/capacity/handover/economy/Theatre are explicit future seams, not implemented mechanics. See docs/loopforge/DAY_ONE_RUNTIME.md and DAY_TWO_BOUNDARY.md. No scene/browser/performance acceptance follows from these source checks.


### Loopforge R9 CI correction (2026-10-24)

The app Jest environment remains jsdom and now exposes Node's native structuredClone to that test realm; snapshot production code and schema are unchanged. A viewer-mutation regression verifies nested positions and credential custody cannot modify the world. SpeechBubble exposes the authored speaker/emotion as an accessible group name, while keeping the complete sentence available during visual reveal, pause and reduced-expression presentation. Emoji-image expectations no longer describe this authored-art renderer. Full app Jest coverage is required: pure Node source checks alone do not cover browser-test globals or component accessibility. Actual browser/screen-reader behavior still requires ordinary review.


### Loopforge R13 actual-review correction — 25 October 2026
Actual published Day1 export confirms22actions/3outputs/12outside with590history events;16addressed-listener gaps and confounded cadence remain open. The new isolated79c derivative fixes premature End-of-shift/paired-versus-staffed labels and guards initial Focus hydration/load alignment. The frozen initial R13 passed full-app types, then failed one test whose tick3900 preceded the actual production transition at3911; lint was not reached. Its failure is preserved. The next isolated layout uses a fixed16:9 picture, external clock/status and a reserved dialogue/reaction panel (beside the picture on desktop, below on narrow screens), including the complete night image/result. The revised test asserts both sides of the actual transition. Source timing/assets remain unchanged; fresh validation and actual corrected-view acceptance are still required. See `docs/loopforge/DAY_ONE_RUNTIME.md`.

- D6 / Level R2 additive Day1 candidate: twelve selected exchanges now have charged local approaches; four genuine nonreceipts remain. Jo commits crew/operator state only after the final Belt leg; Bob's third-output reply leaves truthful Intake vacancy and returns before shutdown. Shared hearing/navigation/process authority is unchanged. New clerk/group/exit views retain fixed16:9 and the physical facade; departure follows the last actual actor, never the crowd mean. See `docs/loopforge/DAY_ONE_RUNTIME.md`; route/hearing and corrected pixel acceptance remain pending.

### Loopforge Max Forge procedural cue (2026-10-25 correction candidate)

The final arrival registry binds `Max_Forge_Control_Press` after Writer, hearing, direction and support assembly. It spans the existing S08-T05/S08-T06/Forge phases with starts -2.7/-1.4/0, preserving all ticks and effects. `MotionCue.forgeQuiet` carries the actual assembled quiet endpoint cues and times into the shared sampler. Only Max's encounter performer enables this procedure, after actor placement; the measured weighted palm targets the distinct front-deck cycle control. Bank clips and other actors keep their existing paths. Numerical, scene-contact and rendered acceptance remain separate and pending for this candidate.


### 2026-10-25 Sam rescue candidate integration (unvalidated)

Sam rescue uses explicit Support/Release/Wait cues bound after the final arrival registry assembly. The unchanged two-second release carries one millimetre-rounded root curve shared by the kernel and sampler; other navigation remains unchanged. Native prior/current pose buffers are blended once before the arm/leg procedure, and a procedural predecessor uses its own terminal placement when later travel begins. Actual held-Bob shoulder, weighted hand, and native Quiet sole measurements belong to the loaded worker interface. Candidate physical validation is pending: retained root placement and the absolute source-floor gate conflict with planted soles at the rendered floor. No support, contact, silhouette, or rendered acceptance is claimed. Qualified Max/core/banks/control and the prior site correction remain unchanged.

Sam floor decision 2026-10-25: the measured lobby mesh top (authored -0.01 world m) is transformed through each actual loaded placement. Both source-relative and world clearance retain 3mm limits; sole/slip limits remain 3mm/2mm. Raw absolute source-zero results remain legacy diagnostics. Runtime geometry is read from the actual scene; physical validation remains pending. Producer disposition57579003.

Sam recovery correction, 2026-10-26 (candidate, unvalidated): actual Quiet sole faces use an exclusive Foot/ToeBase cluster with a fixed measured toe transform. Actual fixed-length rejection at release1.075 activates the Producer-authorized measured local Hips-position envelope; placement root, route, timing, bone lengths/scales and other protected channels remain unchanged. Evidence retains raw native Hips differences separately from exact authored expectations, including the following-travel blend. This is not a native-preservation or physical pass. The retained source also has demonstrated partner and checkpoint-portal collisions; a combined correction and fresh affected validation are required. Max and all banks remain unchanged.
