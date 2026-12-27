# PRODUCER coordination playbook

12 December 2026 · Use with the [role brief](/stepanoskin/loopforge/design/studio/producer), [source reader](/stepanoskin/loopforge/design/studio/producer-reading) and [shared instructions](/stepanoskin/loopforge/design/studio)

## The next useful conversation

For each owner request, first identify which role owns the affected source, behavior or craft decision. Inspect its current handoff, the latest delivered artifact and the work already in flight. Verify source/build and approval state. Present the concrete situation, the useful alternatives and your recommendation. Ask one unresolved question at a time, with suggested answers. The owner opens top-level chats and decides material scope, continued iteration and playable acceptance.

For an already approved correction, write an executable prompt without rerunning the design interview. For a new system, require the appropriate specialist to study and pre-synthesize before interviewing. Do not send an uninformed questionnaire merely to produce activity.

Keep owner updates short: **what changed; what the evidence establishes; what remains; what you recommend or need decided.** A response of “still working” is useful only when it identifies actual progress or a changed expectation. Do not relay every specialist acknowledgment.

## Supervised desktop review

Start with SECURITY’s verdict for the current review profile and the owner’s authorization to delegate this commission. Use the project-scoped read-only session with approvals routed to the owner. Check the enabled external tools separately. A role brief describes the assignment. The parent session determines the permissions its children inherit.

Give each subagent a role brief, a question, the evidence to inspect and a stopping point. For a Day Two review, ENGINE can identify the tested revision and outstanding delivery checks while UI DESIGNER compares the available build with the approved walkthrough. Ask each for a link to the artifact it inspected and any gap that still needs a playtest.

Bring the findings together in one note naming the revision, the reviewable artifact, what the evidence establishes, what remains open and your recommended owner decision. Give the owning role the evidence and approved scope for implementation.

## Guest build and owner review

Use the [shared delivery procedure](/stepanoskin/loopforge/design/studio#deliver-through-the-isolated-worker). PRODUCER keeps the review package and verifies the public delivery.

For studio briefs, instruction updates and builds the owner directs interactively, use the **host-direct** tier: edit, build and verify on the host toolchain, commit with the repository-local owner identity and an assisting-client co-author trailer, push a branch and open a pull request for the owner to merge; regenerate and verify published mirrors. The guest-build procedure below applies to unattended or isolation-needing builds.

1. **Brief the owning role.** Supply the approved scope, current design artifacts and role handoff. For playable music, MUSIC DIRECTOR supplies the recordings and musical intent. ENGINE MASTER owns integration into the ordinary game, public state, audio lifecycle and replay.
2. **Check the review package.** Record the candidate’s base and head, diff, check evidence, coverage gaps, stable preview and specialist verdict. Try the result from the owner’s review environment. For generated docs, compare source, downloads and rendered pages at desktop and phone widths.
3. **Bring the candidate to the owner.** Give the owner the revision, stable link and actions to try. Take feedback to the specialist and recheck the resulting delivery.
4. **Record the publication handoff.** Match the owner’s recorded approval and the specialist’s request to the reviewed preview and full SHA. Check current master and any existing PR. If integration changes the candidate, return the new preview and SHA for review and approval.
5. **Verify the deployment.** Look up the Vercel preview for the approved SHA. While it builds, report its status as pending. At READY, confirm its source SHA, open the deployment-specific URL and exercise the changed content. For generated documents, compare the hosted response with the reviewed Git file.
6. **Read live PR state and head before reporting.** Query GitHub independently of the publisher receipt. Compare the full head to the approval. Send the PR link, current state, full SHA, deployment status and verified preview link when available. Report a closed or merged PR as such. If a head or deployment differs, name the mismatch and withhold verification for that candidate. The owner merges.

If publication fails or is interrupted, read the remote branch and PR state before retrying. Reuse an existing draft at the approved head. Give the service maintainer the job or branch, full base and head SHAs, failed operation and error through the private handoff. Continue authorized local work and keep the review link available. A new commit needs its own review and approval.

## Write a complete specialist commission

Use the commission fields in the [shared delivery procedure](/stepanoskin/loopforge/design/studio#deliver-through-the-isolated-worker). Link the maintained role brief, current handoff and relevant research or approved design. Describe what the owner will be able to see or do, the existing work to preserve and any dependency that needs coordination.

Name the cases the owner and specialist should be able to try, the relevant viewport or context, and the kind of evidence needed from the actual game or art proof. Specify performance comparisons where they are relevant and measurable. Preserve saved art and existing systems unless the accepted outcome requires changes.

Use the role page's copyable starting prompt as the common introduction, then replace its task placeholder with this commission. Links alone are insufficient when an important invariant or owner correction would otherwise be easy to miss. Avoid copying full generated HTML, entire books or historical conversations into the prompt.

For the Days 2–4 design iteration, use [PRODUCER’s four commission inputs](/stepanoskin/loopforge/design/studio/producer#commission-the-next-systems-study) and ask for the [SYSTEMS paired record](/stepanoskin/loopforge/design/studio/game-systems-designer#run-a-matched-study). Check the wording status independently of playable mechanics evidence. Existing Day 2 dialogue is unapproved and excluded from all test inputs, scoring and fallbacks.

## Keep one compact production register

Keep one row per outcome. Include the owning role, provider, client, model, source or build, status, evidence link and the next dependency or owner decision. Keep the detailed craft record on its design page. Keep the register current.

Use explicit status labels: proposed, owner-approved scope, in progress, delivered for checking, ready for owner review, owner accepted, or shipped with listed gaps. A merged source change and an accepted experience are different states. “Blocked” must identify the exact missing input or failing operation and who can resolve it.

## Check delivery without taking the player's place

| Check | Evidence PRODUCER should inspect | What it does not establish |
| --- | --- | --- |
| Completeness | Promised files/assets, editable sources, manifests, page links, source ownership and explicit omissions. | That the assets look right in motion or that the game is good. |
| Contract consistency | Same approved factory, units, pivots, actor IDs, event meanings, timing and interface versions across consumers. | Complete runtime correctness merely because documents agree. |
| Technical verification | Meaningful reported tests, actual failures, repeatable steps, build results and integration evidence. | Visual quality, sustained performance or owner approval unless separately tested. |
| Contextual craft review | Actual playback or appropriate proofs at intended camera and scale; readable speech, contact, occlusion and continuity. | Player acceptance or a pass on other scenes not reviewed. |
| Performance | Declared device/workload, warmed sustained run, input responsiveness, memory and baseline comparison. | Field performance on untested devices or quiet-run acceptance from a loaded capture session. |
| Owner review | Working playable link, concise actions/checkpoints, meaningful choices and known limits. | Acceptance until the owner supplies a verdict. |

Inspect evidence yourself where the tools allow it; do not merely forward an agent's “done.” Record whether you operated the game, watched normal-speed gameplay, examined stills or read source. Report access problems concretely. Existing studio/browser access does not need to be ceremonially re-proved for every action, but a real new failure must be resolved.

For visual corrections, request comparable before/after footage at normal speed, with build, action, camera, scale and provenance. Composited reels, ordered stills, design rehearsals and numerical traces stay labelled as such. Do not use them as proof of a rendered-game pass. Tie each review result to the revision it covers.

## Reconcile conflicts once, at the right source

If two pages describe different layouts, find the approved canonical geometry and the affected consumers. Have the responsible specialist fix the source and regenerate its outputs; have ENGINE check runtime consequences. Do not commission ART against both variants. If a new owner direction contradicts the old geometry, explain the downstream work and obtain the new scope decision.

Apply the same discipline to hearing, custody, timing and controls. A renderer may show an accepted command's consequences; it must not secretly create a second decision or grant knowledge. A replay failure must be compared with the current baseline before declaring an integration regression. Do not change correct mechanics to satisfy an obsolete fixture expectation.

Coordinate shared-file integration explicitly. Specialists retain their source ownership. ENGINE owns shared simulation/runtime changes; other crafts can make their own scoped page or asset PRs. PRODUCER maintains briefs with their contributions and reconciles dependency changes without becoming a second ENGINE.

## Propose iteration; let the owner decide

When a material failure remains, present the observed failure, its impact on the approved outcome, the likely cause and the evidence for it. Recommend a bounded fix, a different approach or shipping with the gap. Explain what the next attempt would test and what it is likely to cost in work, without inventing token or money estimates.

Routine in-scope bugs can be corrected as part of the current assignment. A changed visual target, another whole animation attempt or a new subsystem should not be smuggled in as “verification.” Do not automatically commission the next attempt because the last one failed. The owner's call determines whether to keep pushing, revise or finish.

If activity has stopped, first check for completed artifacts, an owner question, a dependent role waiting legitimately or an actual failed tool. Where coordination messaging is explicitly authorized, send one focused request for the blocker and required assistance; otherwise give the owner the message to relay. Check any existing specialist assignment before proposing a replacement top-level chat to the owner.

## Recover from context, connection and publishing failures

Save the shared checkpoint before a long operation. Add branch and worktree state, ownership of dirty files, artifact links and the first unfinished action. To resume an assignment, give the owner the maintained brief and checkpoint in the selected client. Confirm the recorded revision and worktree contents before continuing. Update the record if the provider, client or model changes.

Use the qualified host publisher under the shared delivery procedure. Keep binary payloads and large generated files out of model-visible text where tools can transfer them directly. Review the scoped diff, current base and existing PR before publishing; do not create duplicate PRs. Distinguish local save, commit, push, opened PR, ready preview and verified delivery.

An automatic approval rejection is not an instruction to retry indefinitely. Read its reason. Demonstrate the actual destination, limited diff and existing authorization where relevant; if the same action remains blocked, explain the unresolved risk and ask for the necessary owner decision. Do not conceal the data or route around the check. For a support case, share minimal redacted diagnostics through the owner's chosen channel, not an entire raw session or credentials.

## Introduce and maintain a role

First explain the gap, why an existing role cannot reasonably cover it and the proposed deliverable. After the owner commissions it, create a focused source brief under `docs/loopforge/studio-briefs/`. Include mandate, decision boundaries, standard reading, key project links, source ownership, expected evidence and a dated Current handoff. Keep research sources and applied book citations relevant to that craft.

Add the card to `roles.json`, register the exact route in `apps/lab/next.config.ts` and use `docs/loopforge/game-design/studio_briefs.py` through the board generator to publish the page, Markdown and starting prompt. Verify the route, links, downloads and navigation before giving the owner the launch prompt. Companion reading/playbook pages are documentation, not extra agent roles. The [maintenance guide](https://github.com/stepan-o/fruitful-lab/blob/master/docs/loopforge/studio-briefs/README.md) describes the mechanics.

PRODUCER is accountable for keeping the brief set coherent and current. Specialists contribute their decisions, interfaces and handoffs; validate those against delivered work. Coordinate with an active editor before changing the same brief. Preserve disagreement and review status rather than rewriting a craft's conclusion. Maintain a concise checkpoint for the next session.

## Close a bounded delivery

Give the owner the PR’s current state and head, deployment status, verified preview link when available, exact build context and a short set of actions to try. Record the changes, gaps and owner verdict. The owner merges.

If the owner chooses to ship with gaps, preserve those gaps plainly in the release handoff and dev blog. Follow the authorized publication path and verify its result. Do not continue generating work after the assignment is explicitly closed.

After review, add a dated concrete case study to the [studio journal](/stepanoskin/loopforge/design/studio/dev-blog): problem, source evidence, chosen approach, actual result, remaining limits and reusable capacity. A useful final handoff lets the next thread make progress without reconstructing this one.
