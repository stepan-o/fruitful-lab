# Loopforge AI lab
## Architecture proposal · 10 December 2026

Use one owner-directed workflow for writing, design, art, engineering and browser review. Studio clients serve production work. Game inference has its own approval, evaluation and budget.

**Owner direction.** The ChatGPT subscription is the primary route. Alibaba Cloud Model Studio Token Plan Pro through Qwen Code is the selected alternative for owner-operated interactive work. Qwen Code is configured with `qwen4-max` and has been used for planning. Web Shell is planned for local-only use pending review. Pi is parked for future comparison, Langfuse is proposed and the offline evaluator has no commission.

**Budget and evidence.** Planning use is the evidence for the Qwen Code route. Actual spend, credit usage, quality and performance have not been reported. There is no benchmark or comparative result. The proposed hosted game service has a separate C$25 monthly ceiling including fixed costs. Meshy has its own per-job credit record.

### Full system overview

[Explore the interactive studio, game and monitoring views](/stepanoskin/loopforge/design/studio/ai-lab).

The upper paths cover studio production. An owner commission selects a specialist, client and billing route. Text, specifications, design files, software and media reach the same review record through different forms of verification. The lower path covers the running game: only ENGINE admits simulation inputs. The proposed Langfuse dashboard would receive approved observation data. Game and test operation are independent of the dashboard.

### What exists

| Status | Evidence and implication |
|---|---|
| Studio assignment | The owner can open the same specialist through either interactive route. See the [shared Studio instructions](/stepanoskin/loopforge/design/studio#deliver-through-the-isolated-worker) for delivery and verification. |
| Game authority | The ordinary play page starts the campaign worker, which loads the Rust kernel in Wasm. ENGINE owns attributed beliefs, intention selection, command receipts, and recorded inputs. The model proposal path below is an architecture proposal. [ENGINE handoff](/stepanoskin/loopforge/design/studio/engine-master) |
| Authored behavior specification | SYSTEMS’ H2/H1 comparison fixes the crew, work timing, recipient availability and seed. Bob’s evidence changes according to whether he hears the fragment identifying Ed’s desk before Sam is interrupted. Use the authored choices as fixtures if evaluation is commissioned. [SYSTEMS’ worked example](/loopforge-design/studio/days-2-4-dialogue-validation.html) |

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
| ChatGPT subscription | Primary route for owner-operated specialist sessions and the running worker. Record available included usage separately from any API charges. |
| Alibaba Cloud Model Studio Token Plan Pro through Qwen Code | Selected alternative for owner-operated interactive work. Qwen Code is configured with `qwen4-max` and has been used for planning. The plan region is Singapore. Prompts and outputs cross borders for global inference. Use the plan inside interactive coding and agent tools. Exclude unattended scripts, batch processing, application backends and game inference. [Personal plan and use restrictions](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-overview) · [Token Plan overview](https://www.alibabacloud.com/help/en/model-studio/token-plan-overview) · [Qwen Code guide](https://www.alibabacloud.com/help/en/model-studio/qwen-code) |
| Pi coding agent | Parked for future comparison. [Pi provider guide](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/providers.md) |
| Meshy API | Separate approved 2D and 3D asset jobs. Reconcile credits by operation and job ID. [API pricing](https://docs.meshy.ai/en/api/pricing) |
| Local model or hosted game adapter | Proposed dialogue and bounded BDI studies. Local evaluation and public gameplay require their own scope and rights review. Public inference needs a separately authorized production API and a verified budget stop. |

**Continuity.** Follow the [shared Studio instructions](/stepanoskin/loopforge/design/studio#choose-a-client-and-resume-from-files). Both routes use the same roles and acceptance checks. The owner can resume through either client from the same role brief and repository revision, with decisions, work order, check results and next step. The assignment record carries the provider, client and model, independently of chat history and provider memory.

**Evidence for any comparison.** Use one repeatable assignment with a pinned input, equivalent access and the same acceptance checks. Capture review time, rework, quality against the craft rubric and any available usage. Record differences in route or tool permissions. Keep credits, monetary spend and accepted artifacts in separate fields. There are no comparative observations to report.

### Monitoring and local operation

Langfuse is proposed for monitoring and evaluation. The proposed collection starts with explicit instrumentation in the runner. Each record links the assignment, role, client, provider, model, billing route, versioned input, artifact/build ID, outcome, measurable usage, time and human verdict. Link a Meshy task ID to its resulting asset and a browser journey to its build. Keep binaries, editable media and test recordings in their appropriate artifact stores; Langfuse can carry a pointer and review score. Verify each client's observable events. Subscription-native chats, provider-side token accounting and third-party UI tools can expose different fields. Use a job-level record when a detailed trace is unavailable. [Langfuse experiments](https://langfuse.com/docs/evaluation/experiments/experiments-via-sdk)

The local proposal uses Docker Compose to run Langfuse on demand for review. Persist a bounded, versioned local run record so traces can be imported after it starts, deduplicated by run and attempt. Curated authored game tests may retain their exact input and proposed output. Public traffic sends dimensioned counters, timing, approved version fields and categorized failures to a bounded service-side store for later monitoring. The Legion can be off while the public game runs. Which fields each production provider retains itself remains to be verified separately. Compare model and game performance with the dashboard on and off. Langfuse’s example VM is 4 cores and 16 GiB; actual local use remains unmeasured. [Deployment guidance](https://langfuse.com/self-hosting/deployment/docker-compose)

**Portfolio case.** Keep the initial artifact, one specific failure, the change to the instructions or tools, the measured outcome and the owner’s decision. Select a sanitized comparison for publication. Source material, model outputs and traces stay private until selected.

### Proposed game evaluation

| Controlled condition | H2 | H1 |
|---|---|---|
| What Bob heard | Sam said somebody found a card. | Bob also heard that the loose card was at Ed’s desk. |
| Authored comparison | Ask Ben, the remembered rear witness. | Ask Ed about the loose card. |
| Fact unavailable to Bob | The loose card’s owner. | The loose card’s owner. |

Use three conditions per scene: **rules plus authored line**, **rules plus proposed dialogue** with recipient fixed, and **proposed recipient plus authored line**. A generated line is a study variant for WRITER review. Test delivery and behavior independently. Repeat on held-out exchanges after the fixture passes. Keep the approved line, slot timing, custody and production outcome available to the baseline. A fourth combined condition is justified only after the two independent results.

**Inference boundary.** SYSTEMS defines legal intentions, evidence and reconsideration triggers. A decision window can open when new evidence arrives, a goal is blocked or an intention concludes. Ordinary motion, perception, resource reservation, custody, action execution and tick ordering remain deterministic. A response proposes a permitted action/listener or a line for an already accepted speaker/listener. Include the actor, opportunity ID, evidence references, run/branch, originating tick/version and expiry. Claim-bearing dialogue proposals refer to attributable evidence. An evidence ID alone cannot certify that free text says what that evidence supports. Arbitrary live prose requires separate validation and WRITER/owner review of its observed error rate. Approved line selection is the fallback.

**Admission and replay.** ENGINE validates scope, current beliefs, actor availability, resource ownership, timing and prior commitment in Rust. Reject duplicate, superseded, stale, cancelled or late results. Deduplicate retries; invalidate old proposals when a run is rewound or branched. Journal the accepted proposal or fallback at its ordered simulation tick, with provenance. Link exact display text to the accepted event. Replay makes zero inference requests. Both presentations consume the same projection. An external client receives only the character’s permitted facts. [Rust BDI](https://github.com/stepan-o/fruitful-lab/blob/7bd5ec8d7493975d4628f4f0f29646c77cbaf314/apps/lab/engine/src/bdi.rs) · [Session and replay](https://github.com/stepan-o/fruitful-lab/blob/7bd5ec8d7493975d4628f4f0f29646c77cbaf314/apps/lab/engine/src/session.rs)

### Evidence required for playable integration

| Question | Measurement or proposed acceptance condition |
|---|---|
| Can we trust the evaluator? | Hand it a known-wrong output: H2 Bob identifies Ed’s desk or either Bob asserts ownership. The fixture must catch it. Include a valid paraphrase so the grader cannot win by rejecting everything. |
| Does inference improve behavior or dialogue? | For H2/H1, require the expected legal recipient and attributable evidence. Include samples with the lead absent, someone unavailable and two actors competing for the same slot. Score script fidelity, factual grounding, voice and repetition separately. WRITER and the owner review shuffled samples without provider labels. Promote only the component with a repeatable advantage on held-out scenes and an owner-accepted playable result. |
| Does it preserve play and replay? | Forced timeout, missing service, exhausted budget, duplicate delivery, rewind and changed preconditions must yield one legal outcome per window. Compare native and Wasm projections from the admitted record, plus the exact displayed line. Zero replay inference calls and zero clock stalls are proposed gates. |
| Does the Legion have headroom? | On the actual Fedora 45 Legion Pro 5i, verify the RTX 4070 Laptop GPU’s total/free VRAM, driver compatibility, free RAM and SSD, power mode and sustained thermals. The supplied i9-14900HX, 32 GB RAM and 1 TB-class SSD are planning inputs. Record exact weights, quantization, context, concurrency and runtime once chosen. Measure cold start, time to first usable proposal, completed-response p50/p95 and missed decision windows with the editor, game and browser open. Report sample count and frame-time impact. Repeat during a build and with Langfuse running. |
| Is the experience legible? | Observe a fresh player through both versions without explaining Sam’s interrupted line. Afterwards ask what made Bob choose Ben or Ed. Use this alongside the blinded review; record each participant’s explanation and the sample size. Tynan Sylvester, *Designing Games*, ch. 11, “Over-the-Shoulder Playtesting,” printed p. 297 / PDF page 305 (one-based). |
| Can it operate within its budget? | Track request counts, worst-case capped output, paid retries, peak concurrency, fallback rate and cost per completed shift. Prove the hard-stop path under concurrent requests before public use. High task scores alone cannot offset missed scene timing. |

### Execution and costs

**Development target.** Start with one local inference endpoint behind the evaluation runner. llama.cpp is a candidate runtime. Verify hardware before selecting any specific weights. Local and hosted inference should share a small typed request/response contract and fixtures; each deployment requires its own quality and latency measurements. The player's browser needs no model download. Keep the authored rules fallback available whenever a served response cannot be used.

**Public target.** Prefer an on-demand inference provider behind a small app-owned backend adapter; evaluate the existing FastAPI service first. Compare a provisioned server only if traffic supports its fixed cost. Real web traffic uses the service independent of the Legion’s uptime. Assign bounded event types, request sizes and completion limits. Atomically reserve worst-case cost before dispatch, including in-flight calls, then reconcile actual billable usage. A still-unresolved or ambiguous provider charge keeps its reservation. Count retries against the same budget. Apply a conservative CAD conversion, taxes/fees and fixed-cost allowance. Stop dispatching before an additional call could breach the cap. If an upstream route cannot be bounded, keep that route disabled until it can. Live telemetry records operational fields only; maintain counters when the local dashboard is offline.

| Budget | Listed terms and project status |
|---|---|
| ChatGPT subscription | Primary studio entitlement. Record included usage separately from monetary API charges. |
| Alibaba Token Plan Pro | Listed terms are $43/month, 200,000 credits and 6–8 concurrent agents. Credits reset monthly without rollover. Service pauses after included and add-on credits are exhausted. These figures describe the plan. Actual spend and measured credit usage are unreported. Record credits used separately from plan fees and any approved add-on spending. [Personal plan terms](https://www.alibabacloud.com/help/en/model-studio/token-plan-personal-overview) · [Token Plan overview](https://www.alibabacloud.com/help/en/model-studio/token-plan-overview) |
| Meshy and creative services | Track per-job credits and any plan fee in the separate art budget. Price by operation and approved batch size. |
| Local inference and Langfuse | Capacity planning uses the owner’s existing hardware. Measure power, disk use and maintenance effort if the work is commissioned. |
| Public game inference | Proposed C$25/month inclusive of inference-related fixed hosting. Provider and measured per-shift cost are open. Verify the cap with concurrent requests and retain the authored fallback. |

**Commercial review.** llama.cpp’s MIT license permits commercial use subject to its notice requirement. Langfuse’s self-hosted core is MIT; its enterprise features have separate terms. Both are proposed studio or server tools. Track each selected model, adapter, quantized derivative, evaluation dataset and generated asset with exact version, source, rights and notices. For hosted inference, check the endpoint’s downstream terms and output obligations. Alibaba links its own service agreement and third-party model conditions. Review the exact model and permitted downstream use for any separately proposed inference API. Meshy describes paid users’ rights for assets made from permissible source materials. Document the plan and creation date, reference permissions, any community publication and exact terms for every chosen asset, including textures and animations. Keep those records with the asset manifest. The initial web design ships game code and approved assets. Client-shipped weights would require separate clearance. [llama.cpp license](https://github.com/ggml-org/llama.cpp/blob/master/LICENSE) · [Langfuse editions](https://langfuse.com/faq/all/self-hosting-langfuse) · [Alibaba agreements](https://www.alibabacloud.com/help/en/model-studio/related-agreements) · [Meshy commercial rights](https://help.meshy.ai/en/articles/9992001-can-i-use-meshy-assets-commercially-license-copyright-explained)

### Next work

**Web Shell.** A local-only browser interface for the owner is planned. Follow the [local-only boundary and review requirements](/stepanoskin/loopforge/design/studio/security#current-handoff) before use.

**Offline evaluator.** No commission. If commissioned, AI ARCHITECT, SYSTEMS and WRITER would define the H2/H1 fixtures, authored lines, a valid paraphrase and a deliberately false claim. ENGINE checks receipt semantics. A local evaluator with stub responses and the authored baseline would show which cases pass and why the false claim fails. The owner would review those results before any model evaluation or playable integration.

**Other proposals.** Langfuse needs a collection and retention decision. Pi is parked for future comparison. Qwen VM builds and Qwen-driven publication are unavailable. Each would require separate operational and SECURITY review under the shared instructions.

**Open evidence.** Actual Legion resources, client telemetry, eligible model revision, hosting overhead, cold and warm latency, fixture coverage on the target Rust build and the owner’s playable verdict remain open. The on-demand dashboard and game service are proposals.
