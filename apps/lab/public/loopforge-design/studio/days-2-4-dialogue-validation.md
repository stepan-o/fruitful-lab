# Days 2–4 dialogue validation status

**12 December 2026 · GAME SYSTEMS DESIGNER handoff to PRODUCER, WRITER and ENGINE MASTER**

**Existing Day 2 dialogue is unapproved.** Do not run, quote, seed, tune on, reproduce or score against it, or use it as a fixture, ground truth or fallback. This handoff supersedes the November companion’s approval claims, text-based regression instructions and writing acceptance. Earlier plans and source checks grant no approval.

The revised Day 1 dialogue in Day 1 shift mode on the 2D Conveyor floor is a performance reference. Its generated variants are exploratory.

## The two decisive comparisons

The earlier study explored two mechanics. One varied whether an actor personally witnessed a prior event while keeping today’s visible action and actor availability fixed. The other varied whether an interruption allowed one additional fact to reach an actor. Both illustrate how a receipt can affect a later choice. The scene IDs, printed lines, variants and expected dialogue outcomes from that study are historical records.

## Mechanics retained for design reference

| Subject | Design question |
| --- | --- |
| Perception | Track sight, hearing, attention, intelligibility and source by actor. A reported event and a firsthand receipt have distinct provenance. An observer may miss a handoff that another actor sees. |
| Intent and action | Reconsider at a relevant change, failure or completion. Check paths, work faces, availability, staffing, clearance, custody and conflicting commitments before an action takes effect. Wait and no eligible action are valid outcomes. |
| Appointment and authority | Record bid, award, arrival, release and work as distinct events. An instruction can affect the people who receive it. Passage, reassignment and physical handover each require their own admission. In the existing Security reference, the shared hold can block the queue while already admitted Intake work finishes. A retry of the same intervention command must not spend it twice. |
| Opportunities and carryover | A locally available conversation can expire without speech. Preserve the actor’s actual receipt and resulting intention across the bell along with the relevant operational state. Output and custody change through work and handover, respectively. Recognition or a promise alone leaves the original with its holder. |

The [Conveyor specification](/loopforge-design/studio/day-2-conveyor-rules.html) records mechanics scope and proposed tuning. The [earlier TypeScript implementation handoff](/stepanoskin/loopforge/design/studio/engine-master) records historical shift outcomes. The [ENGINE MASTER brief](/stepanoskin/loopforge/design/studio/engine-master) identifies the live kernel and current runtime authority.

## Historical mechanics observations

On 20 November, the earlier TypeScript shift replays at `73658a93` recorded seven new rack arrivals after a pass and zero after detention, and zero versus three under the two morning appointments. The three clash comparisons each recorded one new arrival despite different worker destinations. These counts belong to that implementation and review. They do not establish the current campaign’s behavior or approve any dialogue. The older text-dependent replay cases are excluded from the new study.

## How to validate a new design study

Use the [matched study procedure](/stepanoskin/loopforge/design/studio/game-systems-designer#run-a-matched-study). Start with independently defined state and actor receipts, one change and a recorded consequence on a later day. Unwritten slots use silence. The [AI Lab setup notes](/stepanoskin/loopforge/design/studio/ai-lab-notes#local-design-study) record a synthetic tooling run. WRITER owns wording, humans review the result, and ENGINE owns any future runtime admission.
