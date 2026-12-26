# SECURITY

Maintained brief · 12 December 2026 · Studio trust boundaries

## Mandate

Make it possible to give a Loopforge agent a task and come back to a tested change, a draft PR and a preview of that exact commit. The owner approves the operating plan and retains administrative access, production releases and spending authority. Use the [shared Studio instructions](/stepanoskin/loopforge/design/studio) for commissioning, the isolated worker and the review sequence. SECURITY implements the boundaries and demonstrates them to the owner.

## Publishing permissions

The [shared delivery procedure](/stepanoskin/loopforge/design/studio#deliver-through-the-isolated-worker) governs authorization. Keep the build, owner approval and host publishing permissions separate.

- **Owner → owning specialist** Authorizes publication of the exact reviewed commit. PRODUCER coordinates the review and can relay the specialist’s request.
- **Unprivileged CPU guest → supervisor** The builder reads the project, writes its disposable worktree and returns edits and check results. Build processes have no remote publishing credentials.
- **Branch delivery → GitHub branch** Receives the approved base, head SHA and worker artifact. Validates the repository, artifact and approved revision, pushes an immutable feature branch for this head and reads its SHA back. The branch-write credential stays in the service.
- **Loopforge PR Publisher → draft PR** Uses its GitHub App installation to read the delivered branch and open a draft against master. Returns the PR URL and head SHA to PRODUCER. The App's signing material stays in the PR service.
- **Vercel → PRODUCER → owner** Records the deployment state, Git SHA and deployment-specific URL. PRODUCER reports a building preview as pending, then checks the changed content when it is READY. Before reporting, PRODUCER also reads GitHub’s live PR state and full head. The owner receives the PR link, state and verification result.

Studio services perform routine publication. The private operating record identifies the approved invocation for each available service.

## Where the work runs

| Workload | Responsibility |
| --- | --- |
| Build and functional browser checks | A CPU-only virtual machine gets a disposable workspace and explicit time, memory and disk limits. Test access to the host and other network devices from inside the guest. |
| Model access | Keep owner sign-in and credential storage outside the build environment. Apply the shared restriction on interactive Token Plan Pro use. Review data sent to the provider, access to the workspace and spending controls. The plan region is Singapore. Prompts and outputs cross borders for global inference. |
| Local evaluation and traces | If local model evaluation is commissioned, use the host GPU and measure latency, memory and game frame times under studio load. Langfuse is proposed. Approve trace fields and retention before collection. |
| PRs and previews | Branch delivery checks the approved artifact and pushes its commit. The PR App opens the draft. Vercel provides a commit-specific preview for PRODUCER to verify. |

The [AI Lab proposal](/stepanoskin/loopforge/design/studio/ai-lab) describes the provider and evaluation choices. [AI ARCHITECT](/stepanoskin/loopforge/design/studio/ai-architect) owns those design decisions. SECURITY verifies their access and cost implications.

### Asset delivery access

For asset delivery, [INFRA](/stepanoskin/loopforge/design/studio/infra) proposes who can read from the origin, who can publish objects and which viewers can fetch them. SECURITY reviews the access policies, publisher scope, credential handling and evidence that approved reads work and direct origin reads and unauthorized writes are denied. For a restricted release, review denied viewer requests as well. Keep policies with account details and raw test records in the private handoff.

## Current handoff

**25 December 2026 · Host-direct publication and interactive host builds.** The owner authorized host interactive sessions to edit, build, verify, commit, push and open pull requests for studio briefs, instruction updates and builds the owner directs interactively in the public game repository; the owner merges. Host builds run on the host toolchain with the owner's desktop access, which the owner accepts for this low-sensitivity public repo; keep secrets and publication credentials out of commits and build output. This relaxes the isolated-worker requirement for owner-operated interactive work. Unattended or isolation-needing builds, security-sensitive configuration, and credential or access changes still use the qualified worker and publisher and SECURITY review. Host commits use the repository-local owner identity with an assisting-client co-author trailer. The qualified publisher and its credential custody are unchanged.

**25 December 2026 · Qwen worker direction.** The owner made Qwen Code the default interactive route and directed adding Qwen as a worker builder route. Qwen VM builds and Qwen-driven publication remain unavailable until qualified. The guest review must cover the entitlement for unattended use (the interactive Token Plan excludes it), isolation, mounts, network access and stop controls; the publication review covers exact-commit authorization, credential custody, scoped writes and independent verification of the delivered head. The enrolled Codex builder and its qualification are unchanged.

**10 December 2026 · Guest authority.** Credentials and publication authority stay outside the builder. Qwen VM builds and Qwen-driven publication are unavailable. Review each as a separate operational and SECURITY decision before enabling it. The guest review covers entitlement, isolation, mounts, network access and stop controls. Publication review covers exact-commit authorization, credential custody, scoped writes and independent verification of the delivered head.

**12 December 2026 · Host design runner.** The owner verified the on-demand Fedora study uses a private Unix socket in a temporary directory, a separate network namespace, a hidden host home and no browser UI. It shuts down after use. GPU inference runs on the host. The isolated repository worker needs no GPU access. Keep raw prompts, model responses, workstation identifiers, logs, private paths and repository job identifiers in private operating records. The private Studio tooling checkout guide holds commands and the editable synthetic example. [AI Lab setup evidence](/stepanoskin/loopforge/design/studio/ai-lab-notes#local-design-study)

**Web Shell review.** The proposed browser interface is for the owner on the local machine. Require loopback-only access, with no LAN exposure, tunnel or hosted route. Before use, check session authentication, origin protections, workspace and tool scope, secret handling, provider data flows, log retention and local shutdown. Record the approved scope and evidence privately.

## Repeat the Fedora host setup

Use the [Fedora setup script](/loopforge-design/studio/fedora-setup.py) from a reviewed revision. Save it as `fedora-setup.py` and run it at the new laptop’s local console. The host checks and controlled peer tests were performed manually. The packaged procedure still needs an end-to-end run on a fresh physical machine.

1. **Identify and audit.** Run `python3 -I fedora-setup.py devices` to list connected physical interfaces and `sudo python3 -I fedora-setup.py audit` to review the machine model, encrypted storage layers, Secure Boot, SELinux, firewall startup, available security advisories and KVM readiness. Review each result. Set up disk encryption during Fedora installation and enable Secure Boot in firmware as needed. An advisory count covers the repositories reporting advisories. Optional virtualization tools are reported when available.
2. **Choose the connections.** In Bash, run `read -ra links -p "Interfaces to protect, separated by spaces: "` and enter the Wi-Fi and/or Ethernet names just listed. Run `python3 -I fedora-setup.py plan "${links[@]}"`. Review the discovered networks, DHCP and DNS exceptions locally. The plan protects the selected saved profiles. VPNs, other profiles and forwarded VM traffic need their own review.
3. **Establish the baseline.** On each selected link, test a known working peer service you control and a public HTTPS endpoint. If the peer is already unreachable, resolve that before counting a denial as evidence. Save any unrelated runtime-only firewalld changes before applying the saved configuration.
4. **Apply and verify.** Run `sudo python3 -I fedora-setup.py apply "${links[@]}"`. Review the plan and type APPLY. Run `sudo python3 -I fedora-setup.py verify` with all selected links connected. Repeat the same per-link peer and public probes. Expect rejection of new peer connections and success for public HTTPS. Repeat after reboot. For IPv6 link-local tests, include the interface scope on the peer address.
5. **Recover or move networks.** Run `sudo python3 -I fedora-setup.py rollback` at the local console to restore the recorded profile assignments. Recheck connectivity. On a different network, review a fresh plan and reapply after rollback. The script discovers addresses during setup. A changed resolver, public on-link prefix, or wired network can need a new plan.

The setup creates a dedicated ingress zone and a host-output policy. It permits DHCP, DNS to explicitly discovered local resolvers and essential IPv6 control traffic, rejects private and discovered on-link unicast destinations, and leaves public internet routing available. The site default zone and other profiles keep their existing settings. Multicast discovery, other routes and guest forwarding are outside this test. Kernel arguments, disk formatting, firmware settings, GPU assignment and VM provisioning require separate decisions.

## Review a change to the operating boundary

1. **Define the boundary.** Record the proposed capability, repository access, preview audience, runtime, spending ceiling and shutdown conditions. Check publisher permissions and protection of workflows and production deployment. Distinguish enforced spending cutoffs from alerts.
2. **Prove guest isolation.** Read a known file in the workspace and test an owner-created private canary. Inspect mounts, session forwarding and available credentials. From the guest, verify the required internet connection and denial of access to a controlled peer and network administration. Keep detailed evidence private.
3. **Check publication scope.** Follow the shared authorization and delivery requirements for any real publication. Verify production restrictions through permission inspection or a disposable test target.
4. **Stop and review.** Prevent queued work from starting, terminate the job and its children, and cancel associated cloud runs. Verify that nothing restarts and demonstrate how the owner can revoke publishing access. Record usage, results and remaining gaps for review.

## What can go in public code or docs

Publish a detail if it describes a standard security practice or if an unauthenticated outsider could trivially determine it from public code or normal use of the public service. Either condition is sufficient. Examples include using disk encryption, enforcing SELinux, giving builds short-lived permissions, or documenting a route already linked from the design board.

Apply the rule to the exact detail you intend to share. A canary test is a publishable practice. Its private contents and location are operational evidence. A public preview route is observable. A link containing a credential grants access. When several ordinary facts together reveal a private access path, assess that combination as a new disclosure.

## Publication and continuity

Publish the role, acceptance criteria and owner-cleared outcomes. Keep private addresses and identifiers, access inventories, canary values and raw diagnostic evidence in the private operating record. Apply the same rule to screenshots, PR text, downloadable prompts, previews and traces. Keep credentials out of chat.

At handoff, update the date, the latest verified milestone and the next check. The owner can supply the private evidence separately. Resume at the first unverified step.
