# Loopforge AI lab
## Architecture and design study status · 25 December 2026

Use one owner-directed workflow for writing, design, art, engineering and browser review. Studio clients serve production work. Game inference has its own approval, evaluation and budget.

**Owner direction.** Alibaba Cloud Model Studio Token Plan Pro through Qwen Code is the default route for owner-operated interactive work, configured with `qwen4-max`. The ChatGPT/Codex subscription remains an available alternative but is no longer the default route for any studio work (owner decision, 25 December 2026). The owner's chosen Qwen build path is an owner-operated interactive host session on the Token Plan (25 December 2026); the enrolled VM worker still runs Codex for unattended or isolation-needing builds. An unattended Qwen VM builder remains a future option pending a license-clean entitlement for unattended use and SECURITY qualification. Web Shell is planned for local-only use pending review. Pi is parked for future comparison. Langfuse is proposed.

**Budget and evidence.** Planning use is the evidence for the Qwen Code route. Actual spend and credit usage are unreported. A matched quality and performance comparison of the interactive clients remains open. The proposed hosted game service has a separate C$25 monthly ceiling including fixed costs. Meshy has its own per-job credit record.

### Full system overview

[Explore the interactive studio, game and monitoring views](/stepanoskin/loopforge/design/studio/ai-lab).

The upper paths cover studio production. An owner commission selects a specialist, client and billing route. Text, specifications, design files, software and media reach the same review record through different forms of verification. The lower path covers the running game: only ENGINE admits simulation inputs. The proposed Langfuse dashboard would receive approved observation data. Game and test operation are independent of the dashboard.

### What exists

| Status | Evidence and implication |
|---|---|
| Studio assignment | The owner can open the same specialist through either interactive route. See the [shared Studio instructions](/stepanoskin/loopforge/design/studio#deliver-through-the-isolated-worker) for delivery and verification. |
| Game authority | The ordinary play page starts the campaign worker, which loads the Rust kernel in Wasm. ENGINE owns attributed beliefs, intention selection, command receipts, and recorded inputs. The model proposal path below is an architecture proposal. [ENGINE handoff](/stepanoskin/loopforge/design/studio/engine-master) |
| Local design study | The Studio verified the on-demand Fedora runner on the host using the invented signal bench. See [setup evidence](#local-design-study). |

### Local design study

SYSTEMS can use the on-demand local design runner now. The Studio verified llama.cpp running Qwen3-4B-Instruct-2507 Q4_K_M on Fedora with 37/37 layers on the host RTX 4070 Laptop GPU. The runner uses a private Unix socket inside a temporary directory, a separate network namespace and a hidden host home. It has no browser UI and shuts down after use. The isolated repository worker needs no GPU access. The enrolled VM worker executes Studio roles through the ChatGPT/Codex client for unattended builds; the owner's chosen Qwen build path is an interactive host session on the Token Plan (25 December 2026). Local Qwen proposes wording within a study. The private Studio tooling checkout guide is the source for commands and the editable synthetic example.

In the invented signal-bench comparison, one observer saw the indicator on one route and missed it on the other. That receipt changed the next day’s branch. A second observer lacked the receipt on both routes. The run recorded six windows, two GPU proposals and four silent decisions. Replay reproduced the saved read with no model calls. Setup checks exercised failed expectations, per-actor evidence, limits, unavailable inference and timeout/silence. These results establish setup and replay behavior. Timing under a representative workload, concurrent game headroom, the 8B comparison and production service clearance remain open.

**Offline evaluator.** An earlier Studio commission produced an independently checked evaluator candidate. The reviewed candidate remains private and outside the published game. Any further evaluation or gameplay integration requires a separate commission and owner approval.

**Existing Day 2 dialogue is unapproved.** Do not run, quote, seed, tune on, reproduce or score against it, or use it as a fixture, ground truth or fallback. Earlier plans and review labels grant no approval. The revised Day 1 dialogue in Day 1 shift mode on the 2D Conveyor floor is a performance reference. Its generated variants are exploratory. [SYSTEMS study procedure](/stepanoskin/loopforge/design/studio/game-systems-designer#run-a-matched-study)

### Studio work, tools and review

| Work and accountable specialist | What the lab produces | Evidence the owner can review |
|---|---|---|
| WRITER and PRODUCER · prose, dialogue, case studies | Approved lines, variants, scripts, sourced case studies and a dated decision record. Preserve the authored master and distinguish exploration from approved copy. | Compare the precise passages changed, factual sources and corrections. Case studies link an actual build, clip or evaluation and identify who did the work. |
| SYSTEMS and UI DESIGNER · rules and interaction design | Behavioral contracts, BDI cases, state/interaction diagrams, layouts, sketches, wireframes and clickable prototypes. | An example and counterexample for a rule, alternative layouts at intended viewports, and the owner’s response to the actual interaction. |
| ART DIRECTOR and art specialists · visual development, 2D and 3D | Keep original sketches and editable masters. A Meshy adapter may send an approved reference to text/image-to-image, image-to-3D, texture, rig or animation operations as applicable. Track generated candidates through selection, cleanup, export and engine import. | 2D contact sheets and in-game scale/pivot checks. For 3D, a turntable, texture/material review, topology, scale/origin, rig/deformation and in-engine silhouette. Record model, source rights, job ID, credits and selected version. |
| ENGINE and UI · code generation and playable prototypes | Rust changes where they affect simulation, presentation code where they affect the UI, supervisor-committed candidates, checks and review previews. Publication follows exact-commit owner approval. Maintain interchangeable skins over the same KVP public state. | Native/Wasm checks for game authority, staged browser scenarios on desktop and compact layouts, screenshots or footage tied to a build, and owner playthrough. |
| Browser QA and PRODUCER · cross-role delivery | A browser runner, such as Playwright, exercises the ordinary entry and both routes against a pinned preview. Reuse the existing recording scripts and test fixtures where possible. | Journey completion, assertions, failed steps, input/replay IDs, performance samples and attributable evidence. Browser interactions can verify delivery while voice, composition, timing and feel need human review. |
| MUSIC DIRECTOR and voice production · existing audio work | Approved cues, takes, processed lines and playback previews can use the same job and asset records. Existing audio providers and authority stay task-specific. | Matched in-context listening clips, source and rights record, and the owner’s selection. |

**Media execution.** Treat a Meshy generation as an asynchronous paid job. Save its task ID, await completion, download the selected result before provider expiry and retain an editable source plus a versioned game export. A timeout during submission requires reconciliation before issuing a second paid job. Browser tests and local code checks can run unattended within the approved assignment. Optional image or audio generation uses its own permitted provider and price schedule. [Meshy API](https://docs.meshy.ai/en/api) · [Meshy usage records](https://docs.meshy.ai/en/api/usage) · [Browser verification in the ENGINE brief](/stepanoskin/loopforge/design/studio/engine-master)

### Provider access and continuity

| Route | Intended use and evidence |
|---|---|
| ChatGPT subscription | Available alternative; no longer the default route for any studio work (25 December 2026). Currently powers the enrolled worker builder. Record available included usage separately from any API charges. |
| Alibaba Cloud Model Studio Token Plan Pro through Qwen Code | Default route for owner-operated interactive work (25 December 2026). Qwen Code is configured with `qwen4-max` and has been used for planning. The plan region is Singapore. Prompts and outputs cross borders for global inference. Use the plan inside interactive coding and agent tools. Exclude unattended scripts, batch processing, application backends and game inference. [Personal plan and use restrictions](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-overview) · [Token Plan overview](https://www.alibabacloud.com/help/en/model-studio/token-plan-overview) · [Qwen Code guide](https://www.alibabacloud.com/help/en/model-studio/qwen-code) |
| Pi coding agent | Parked for future comparison. [Pi provider guide](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/providers.md) |
| Meshy API | Separate approved 2D and 3D asset jobs. Reconcile credits by operation and job ID. [API pricing](https://docs.meshy.ai/en/api/pricing) |
| Local model or hosted game adapter | Proposed dialogue and bounded BDI studies. Local evaluation and public gameplay require their own scope and rights review. Public inference needs a separately authorized production API and a verified budget stop. |

**Continuity.** Follow the [shared Studio instructions](/stepanoskin/loopforge/design/studio#choose-a-client-and-resume-from-files). Both routes use the same roles and acceptance checks. The owner can resume through either client from the same role brief and repository revision, with decisions, work order, check results and next step. The assignment record carries the provider, client and model, independently of chat history and provider memory.

**Evidence for any comparison.** Use one repeatable assignment with a pinned input, equivalent access and the same acceptance checks. Capture review time, rework, quality against the craft rubric and any available usage. Record differences in route or tool permissions. Keep credits, monetary spend and accepted artifacts in separate fields. The matched comparison of interactive clients remains open.

### Monitoring and local operation

Langfuse is proposed for monitoring and evaluation. The proposed collection starts with explicit instrumentation in the runner. Each record links the assignment, role, client, provider, model, billing route, versioned input, artifact/build ID, outcome, measurable usage, time and human verdict. Link a Meshy task ID to its resulting asset and a browser journey to its build. Keep binaries, editable media and test recordings in their appropriate artifact stores; Langfuse can carry a pointer and review score. Verify each client's observable events. Subscription-native chats, provider-side token accounting and third-party UI tools can expose different fields. Use a job-level record when a detailed trace is unavailable. [Langfuse experiments](https://langfuse.com/docs/evaluation/experiments/experiments-via-sdk)

The local proposal uses Docker Compose to run Langfuse on demand for review. Persist a bounded, versioned local run record so traces can be imported after it starts, deduplicated by run and attempt. Curated authored game tests may retain their exact input and proposed output. Public traffic sends dimensioned counters, timing, approved version fields and categorized failures to a bounded service-side store for later monitoring. The Legion can be off while the public game runs. Which fields each production provider retains itself remains to be verified separately. Compare model and game performance with the dashboard on and off. Langfuse’s example VM is 4 cores and 16 GiB; actual local use remains unmeasured. [Deployment guidance](https://langfuse.com/self-hosting/deployment/docker-compose)

**Portfolio case.** Keep the initial artifact, one specific failure, the change to the instructions or tools, the measured outcome and the owner’s decision. Select a sanitized comparison for publication. Source material, model outputs and traces stay private until selected.

### Proposed game evaluation

A future commissioned evaluation starts with independent synthetic inputs or specifically approved material. For the current design study, start with rules and silence. Optional wording follows the already selected speaker, listener and intent and uses only the cue and that actor’s received evidence. Review fact fidelity, implied authority, voice and player feedback by hand. The sketch in [AI Lab’s game view](/stepanoskin/loopforge/design/studio/ai-lab#game) illustrates attributed information. Existing Day 2 dialogue remains excluded from testing and fallback.

### Evidence required for playable integration

| Question | Proposed acceptance condition |
|---|---|
| Can the review detect a false claim? | Use an invented case with one fact absent from the actor’s evidence and one valid variant. Keep the expected receipt and legal consequence in the saved record. |
| Does it preserve play and replay? | For a separately approved integration, ENGINE checks current beliefs, actor availability, permissions, timing, expiry and resources in Rust. Reject stale, duplicate and superseded results. Check timeout, unavailable service, rewind and changed preconditions. Verify native and Wasm agreement, recorded provenance and zero replay inference calls. |
| Is the experience legible? | Ask a fresh player to explain what changed between approved test routes. Record their explanation and the sample size. Tynan Sylvester, *Designing Games*, ch. 11, “Over-the-Shoulder Playtesting,” printed p. 297 / PDF page 305 (one-based). |
| Does the target have headroom? | Measure cold start, time to first usable proposal, response p50/p95, VRAM and frame time under a declared workload. Record model version, quantization, context, concurrency and sample count. |
| Can the service operate within budget? | Measure capped output, paid retries, peak concurrence and cost per shift. Verify the concurrent hard stop before any public service is enabled. |

### Execution and costs

**Development target.** The host study is available on demand. Any later game-facing adapter needs its own typed contract, quality and latency checks, and approved behavior when a response is unavailable. Unwritten study slots use silence.

**Public target.** Prefer an on-demand inference provider behind a small app-owned backend adapter; evaluate the existing FastAPI service first. Compare a provisioned server only if traffic supports its fixed cost. Real web traffic uses the service independent of the Legion’s uptime. Assign bounded event types, request sizes and completion limits. Atomically reserve worst-case cost before dispatch, including in-flight calls, then reconcile actual billable usage. A still-unresolved or ambiguous provider charge keeps its reservation. Count retries against the same budget. Apply a conservative CAD conversion, taxes/fees and fixed-cost allowance. Stop dispatching before an additional call could breach the cap. If an upstream route cannot be bounded, keep that route disabled until it can. Live telemetry records operational fields only; maintain counters when the local dashboard is offline.

| Budget | Listed terms and project status |
|---|---|
| ChatGPT subscription | Alternative studio entitlement; no longer the default (25 December 2026). Currently powers the enrolled worker. Record included usage separately from monetary API charges. |
| Alibaba Token Plan Pro | Default interactive route (25 December 2026). Listed terms are $43/month, 200,000 credits and 6–8 concurrent agents. Credits reset monthly without rollover. Service pauses after included and add-on credits are exhausted. These figures describe the plan. Actual spend and measured credit usage are unreported. Record credits used separately from plan fees and any approved add-on spending. [Personal plan terms](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-overview) · [Token Plan overview](https://www.alibabacloud.com/help/en/model-studio/token-plan-overview) |
| Meshy and creative services | Track per-job credits and any plan fee in the separate art budget. Price by operation and approved batch size. |
| Local inference and Langfuse | Capacity planning uses the owner’s existing hardware. Measure power, disk use and maintenance effort if the work is commissioned. |
| Public game inference | Proposed C$25/month inclusive of inference-related fixed hosting. Provider and measured per-shift cost are open. Verify the cap with concurrent requests and specify the approved behavior at the cap. |

**Commercial review.** llama.cpp’s MIT license permits commercial use subject to its notice requirement. Langfuse’s self-hosted core is MIT; its enterprise features have separate terms. The local design runner uses llama.cpp today. Langfuse remains proposed. Track each selected model, adapter, quantized derivative, evaluation dataset and generated asset with exact version, source, rights and notices. For hosted inference, check the endpoint’s downstream terms and output obligations. Alibaba links its own service agreement and third-party model conditions. Review the exact model and permitted downstream use for any separately proposed inference API. Meshy describes paid users’ rights for assets made from permissible source materials. Document the plan and creation date, reference permissions, any community publication and exact terms for every chosen asset, including textures and animations. Keep those records with the asset manifest. The initial web design ships game code and approved assets. Client-shipped weights would require separate clearance. [llama.cpp license](https://github.com/ggml-org/llama.cpp/blob/master/LICENSE) · [Langfuse editions](https://langfuse.com/faq/all/self-hosting-langfuse) · [Alibaba agreements](https://www.alibabacloud.com/help/en/model-studio/related-agreements) · [Meshy commercial rights](https://help.meshy.ai/en/articles/9992001-can-i-use-meshy-assets-commercially-license-copyright-explained)

### Next work

**Web Shell.** A local-only browser interface for the owner is planned. Follow the [local-only boundary and review requirements](/stepanoskin/loopforge/design/studio/security#current-handoff) before use.

**Other proposals.** Langfuse needs a collection and retention decision. Pi is parked for future comparison. The owner's chosen Qwen build path is an owner-operated interactive host session on the Token Plan (25 December 2026). An unattended Qwen VM builder and Qwen-driven publication remain unavailable until qualified: a license-clean entitlement separate from the interactive Token Plan, plus the separate operational and SECURITY review under the shared instructions.

**Open evidence.** Concurrent workload headroom on the Legion, client telemetry, hosting overhead, cold and warm latency under a declared workload, coverage on the target Rust build and the owner’s playable verdict remain open. The on-demand dashboard and game service are proposals.
