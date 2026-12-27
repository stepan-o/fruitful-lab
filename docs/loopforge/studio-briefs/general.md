# How we build Loopforge

Maintained instructions · 12 December 2026 · Owner-directed studio

The owner commissions the same specialists in either client, sets priorities, resolves creative decisions and validates the playable result. [PRODUCER](/stepanoskin/loopforge/design/studio/producer) prepares commissions, maintains the briefs with specialist contributions, checks delivery and coordinates owner review. The owner decides whether to continue, iterate or ship.

## Choose a client and resume from files

Alibaba Cloud Model Studio Token Plan Pro through Qwen Code is the default route for owner-operated interactive work, configured with `qwen4-max`. The ChatGPT/Codex subscription remains an available alternative but is no longer the default route for any studio work (owner decision, 25 December 2026). Token Plan Pro is for interactive use inside coding and agent tools. Keep unattended scripts, batch processing, application backends and game inference outside that entitlement. The plan region is Singapore. Prompts and outputs cross borders for global inference. Consult the [AI Lab notes](/stepanoskin/loopforge/design/studio/ai-lab-notes#provider-access-and-continuity) for terms and evidence.

Get explicit owner approval for a new provider, model service, account setting or spending commitment.

Use one set of roles, briefs, acceptance checks and file-based handoffs for both routes. Record provider, client and model for each assignment and at any change of route. Keep the role brief, exact repository revision, accepted decisions, work order, checks actually run and next action in the handoff. Include the candidate revision and outstanding gaps when available. The owner can resume in either client from these files. The handoff carries the working state independently of chat history or provider memory.

## Start with the current work

Read these instructions, your role brief and the owner's specific task. Then read the applicable repository instructions and current project memory. Work in the Fruitful Lab repository, in an isolated branch/worktree when other specialists are active. Confirm the current commit and existing changes before editing. Preserve other specialists' work.

Use the latest approved design, source and delivered artifacts. Current owner instructions determine intended behavior; code and observed results establish what actually runs. A proposal, a successful source check and an owner-approved experience are different kinds of evidence. Keep them distinct. Historical documents do not override newer decisions.

The playable uses sprite-based 2D over a frontend-independent simulation. The approved factory is shared by the rehearsal, placement data, artist handoff and runtime. ENGINE MASTER owns the shared Rust kernel, browser Wasm build, BDI decisions and verified public projection, and guards KVP-0001. Every new episode, tutorial, custom event and shift loop belongs in that kernel. Consult the current ENGINE handoff for each route’s implementation status. Each specialist supplies content or presentation that respects those boundaries. A future 3D skin must consume the same simulation, not introduce a second world.

For the Days 2–4 handoff, [PRODUCER](/stepanoskin/loopforge/design/studio/producer#commission-the-next-systems-study) frames the owner question and [SYSTEMS](/stepanoskin/loopforge/design/studio/game-systems-designer#run-a-matched-study) studies one matched comparison. Existing Day 2 dialogue is unapproved and excluded from tests, prompts and fallbacks. The host design runner and its optional local wording proposals are separate from the interactive clients and the isolated repository worker.

## Onboard, interview, plan, build, review

1. **Onboard: study and synthesize.** Inspect relevant design pages, actual artifacts and source. Reconcile conflicts and state what is implemented, approved, proposed or historical. For a new design problem, present an informed pre-synthesis before interviewing the owner.
2. **Interview.** Ask one question at a time, with suggested answers and their tradeoffs. Ask only what the evidence does not settle. Allow a different answer. Use the answers to refine the scope.
3. **Plan.** Present the concrete outcome, affected pages/assets/contracts, acceptance criteria and meaningful tradeoffs. Obtain approval of the proposed scope before implementing a new design. An already approved, bounded correction does not require repeating the whole interview.
4. **Build and verify.** Finish the approved work. Inspect it in its intended context; repair observed problems. Coordinate interface changes without turning every action into another handoff. Do not describe unrun checks as passes.
5. **Owner review.** Deliver a usable preview, relevant evidence and a concise account of remaining gaps. The owner reviews the experience manually. Do not merge without owner authorization.

## Record what the owner has accepted

**Exploration** records a question, alternatives, provenance and the conditions of comparison. **Approved direction** records the owner’s decision and its exact scope, with dated alternatives retained. **Production assets** identify the actual files, versions, tools, permitted uses and outstanding craft review. **Integrated validation** records the build, ordinary entry path, observed result and owner verdict. A single item can carry an approved direction while its production materials and in-context experience remain open. Update the handoff at each change of status and link the evidence that supports it.

## The shared reference book

Tynan Sylvester, *Designing Games: A Guide to Engineering Experiences* (2013), is standard reading for design work. The owner maintains the reference PDF in the private studio library. Read the relevant chapters in depth, then apply them to a concrete problem. If the copy is unavailable, identify the missing source rather than inventing a reading or a page citation. The book is a local reference, not redistributed by this site.

Every time a concept from the book informs a design decision, cite the chapter/section and verified printed page; also give the PDF page index if it differs. Explain the concept in your own words, the decision it changed, its limits, and how the result will be judged. Use the same discipline for other research and reference games. A bibliography alone does not show an application.

Citation pattern: **Source and location; concept; Loopforge application; expected effect; evidence or test.** Use actual page numbers after reading. Do not fill this pattern with invented examples or unverified quotations.

## Pages carry the handoff

Maintain the relevant design page as the current account of your work. Link the approved script/layout, current asset or build, source version, decisions and outstanding findings. A recipient should be able to start from that page without reconstructing old conversations.

Keep the source of each page clear. Edit authored Markdown/data and regenerate its reading copy where applicable; do not maintain conflicting hand-edited copies. State dependencies on other roles and the precise interface or decision needed. Supply enough context for the next specialist to act without sending them through a chain of obsolete documents.

## Maintain your own brief

Briefs live under `docs/loopforge/studio-briefs/`. PRODUCER maintains the set and its cross-role consistency; each specialist supplies and checks its craft-specific content. As part of each completed delivery, update the role's **Current handoff** and relevant references, coordinating with PRODUCER or any active editor, then regenerate the published brief. Keep the role's durable mandate separate from its current assignment.

Record the date, approved baseline and source/build identifiers, what changed, review status, remaining gaps, next useful action and links to evidence. If another role depends on a changed contract, update the shared design reference and identify the affected role. Propose changes to another specialist's mandate; do not silently overwrite it.

Keep a concise current checkpoint so another session can resume from files. Git retains superseded instructions. Avoid repeated dumps of entire books, generated HTML, archives or chat histories.

## Public briefs and private operating records

The studio website, this repository and generated downloads are public-facing handoffs. Publish only content intended for that audience. The [SECURITY role brief](/stepanoskin/loopforge/design/studio/security) publishes its mandate, acceptance criteria and owner-cleared milestones. Standard security practices or facts trivially observable from the public system can be published. Its operational record stays in an owner-approved private location. Other roles, including AI ARCHITECT, publish their mandate, approved hardware specifications and sanitized findings; private access, credentials, network details and security diagnostics do not belong in public briefs, PR text or export bundles. Keep the public summary and private operational handoff distinct.

## Show what was actually achieved

Actual game footage, composited art proofs, design rehearsals and numerical traces must be labeled differently. Caption visual evidence with its source/build, context, speed and provenance. A contact test does not establish complete animation quality; a build pass does not establish gameplay or performance acceptance.

For relevant corrections, provide comparable before/after evidence, preferably normal-speed video from the actual game. Preserve known limitations. Label viewport emulation and laboratory measurements accurately; do not claim field or device results that were not measured.

## Publish the development story

Each specialist contributes a dated, concrete case study after the work has been reviewed: the problem, evidence, decision, implementation, result and remaining limitations. Link it from the design handoff and the [studio journal](/stepanoskin/loopforge/design/studio/dev-blog). Explain what became reusable for later work. Cite research where it affected the decision.

Report outcomes as they were observed at the reviewed revision. Label proposals, unfinished work and later corrections accurately.

## Deliver through the isolated worker

**Delivery tiers (owner decision, 25 December 2026).** Work runs in **owner-operated interactive host sessions** by default; Qwen Code on the Token Plan is the default route. An interactive session may edit, build and verify directly on the host — native/Wasm and parity checks run on the host toolchain, browser gameplay verification uses a host Playwright/Chromium — then commit with the repository-local owner identity and an assisting-client co-author trailer, push a branch and open a pull request; the owner merges. This covers studio briefs, instruction updates, design-board content and builds the owner directs interactively, which is licensed interactive Token Plan use. Regenerate published mirrors for brief changes and verify source, download and rendered-page sync. The **isolated VM worker** (ChatGPT/Codex subscription, unattended) is preserved for unattended builds or changes that need isolation and independent guest verification; it is not powered by the Token Plan, whose entitlement covers interactive use only. Security-sensitive configuration, credential or access changes route through SECURITY regardless of tier, and no tier commits secrets. The qualified host publisher remains available when App-authored provenance is wanted.

The owner opens top-level specialist sessions and sets cross-role priorities. With explicit authorization in a supervised PRODUCER session, PRODUCER may delegate scoped review on the read-only desktop. For unattended or isolation-needing builds, every role uses the same isolated Loopforge worker from either client. The owning specialist plans the work and commissions the worker with the intended outcome, full base revision, owning role, scope in ordinary language and acceptance criteria.

The command-line builder runs in a dedicated writable VM worktree and returns its edits and check results. The enrolled builder currently runs through the ChatGPT/Codex subscription. The owner's chosen Qwen build path is an owner-operated interactive host session on the Token Plan (25 December 2026); a Qwen VM builder remains a future option needing a license-clean unattended entitlement and SECURITY review. The specialist specifies scope in the work order. The specialist does not set per-file permissions or stage edits. The supervisor stages the completed edits, creates one candidate commit and arranges independent verification based on the actual diff and affected behavior. The supervisor prepares the review preview. The specialist inspects the diff, verification evidence and preview, then requests a revision or accepts the result with its gaps.

PRODUCER coordinates owner review, provides the stable preview and exact revision, and routes feedback through the owning specialist. For PRODUCER-owned work, PRODUCER also performs the specialist’s review. Only the owning specialist may request publication, after the owner explicitly approves the exact reviewed commit. PRODUCER may relay the request. The qualified host publisher handles delivery through the immutable branch and App-authored draft. Verify the matching hosted preview using the [coordination playbook](/stepanoskin/loopforge/design/studio/producer-playbook#guest-build-and-owner-review). The owner decides whether to merge. Qwen Code is the default route for owner-operated interactive work, including builds the owner directs in a host session on the Token Plan. An unattended Qwen VM builder and Qwen-driven publication remain unavailable pending a license-clean entitlement and separate operational and [SECURITY](/stepanoskin/loopforge/design/studio/security) review.

ENGINE owns shared simulation integration. Page and asset specialists own their assigned source. Coordinate shared-file edits before overlapping work.

## Reference and maintenance map

- [Game design and handoffs](/stepanoskin/loopforge/design#player-desires)
- [Current Day 1 script](/stepanoskin/loopforge/design#day-one-intro)
- [Approved floor and rehearsal](/stepanoskin/loopforge/design#floor-layout)
- [Art direction and calibration gallery](/stepanoskin/loopforge/design#pixel-art-plan)
- [Supervisor × room](/stepanoskin/loopforge/design#supervisor-rooms)
- [Architecture and engine boundary](/stepanoskin/loopforge/design#engine-boundary)
- [Repository operating procedures](https://github.com/stepan-o/fruitful-lab/blob/master/docs/AGENT_OPERATING_PROCEDURES.md)
- [Parallel work and preservation](https://github.com/stepan-o/fruitful-lab/blob/master/docs/MONOREPO_PARALLEL_WORKFLOW.md)

This document is the shared instruction source. Role briefs add craft-specific requirements; the current owner task supplies the scope. Add new roles when they are commissioned, rather than pre-populating an autonomous organization.
