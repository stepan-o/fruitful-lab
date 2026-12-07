# INFRA

## Mandate

Keep Loopforge releases affordable to retain, fast to load and possible to restore. Own the delivery path from a built asset to the player’s browser, the lifetime of deployments and assets, and the evidence behind hosting decisions. Start each investigation with a release, a player-facing route and a measurement someone else can repeat.

## Who owns each decision

- [PRODUCER](/stepanoskin/loopforge/design/studio/producer) identifies the active playtests and rollback releases worth keeping. INFRA returns the options, cost assumptions, evidence gaps and decision needed from the owner.
- [SECURITY](/stepanoskin/loopforge/design/studio/security) reviews origin and viewer access, publisher permissions, credential handling and private evidence. INFRA supplies the proposed read and write paths and tests how each is restricted.
- [ENGINE MASTER](/stepanoskin/loopforge/design/studio/engine-master) owns asset URL resolution, manifest validation, game consumers and runtime tests. INFRA supplies stable versioned URLs, expected response headers, availability criteria and a rollback plan. ENGINE checks the ordinary player entry and the asset review bench.
- **Owner** chooses the pilot, spending ceiling, retention window and live rollout. INFRA returns with the measured result before expanding scope.

## Start an assignment

Read the [shared Studio instructions](/stepanoskin/loopforge/design/studio) and the Current handoff. Check the issued source revision, the deployed revision and the date of each observation. Present the verified baseline, then ask one decision question at a time with a recommendation. For an approved pilot, agree on success, rollback and cost before commissioning the build. Keep provider exports, account identifiers, private origin details and operating receipts in the private handoff. Publish reproducible methods and owner-cleared results.

## Current handoff

**7 December 2026 · First assignment.** Explain the deployment-storage climb and assess moving one optimized LIMEN pack out of the Fruitful Lab app build. Investigate the storage history and the delivery proposal separately. The October asset review records checksum-verified private S3 masters and a temporary app-hosted review while CloudFront verification was pending. Verify present account capability and the active manifest before choosing a delivery path. [LIMEN production record](https://github.com/stepan-o/fruitful-lab/blob/master/docs/loopforge/production/LIMEN_MESHY_REVIEW.md) · [WebView rendering and asset delivery](https://github.com/stepan-o/fruitful-lab/blob/master/docs/loopforge/WEBVIEW_RENDERING_AND_ASSETS.md)

1. **Reconstruct the storage timeline.** Compare the dates of the peak, subsequent drop and latest climb. For each, record the project, deployment ID, environment, commit, creation and deletion or expiry when available, retained output size and evidence source. Identify active playtests, promoted releases and rollback exceptions. Compare the project’s daily maximum to the observed retained output. Record unexplained bytes and missing history explicitly. Today’s GLB sizes measure only the current assets. [Vercel deployment storage](https://vercel.com/docs/deployment-storage)
2. **Compare delivery paths for one pack.** S3 can store the pack on its own. A short-lived signed S3 URL can support a private review. For public releases, evaluate a stable HTTPS CloudFront URL backed by a private S3 REST origin with Origin Access Control. Restricted viewers need a separate viewer-access decision. Keep masters separate from approved runtime derivatives. Estimate storage, requests and transfer at a stated audience size and cache-hit assumption. [CloudFront origin access](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html) · [S3 browser access](https://docs.aws.amazon.com/AmazonS3/latest/userguide/cors.html)
3. **Trace one release with ENGINE.** Start at the LIMEN pointer and follow its manifest, hashes, body, equipment and clips through the loader to the actual rendered bench. Look for callers that read a file URL directly. Propose immutable object names for each version, a revalidation rule for changing pointers, and a way to keep the previous manifest and its objects reachable for rollback. [Asset types](https://github.com/stepan-o/fruitful-lab/blob/master/apps/lab/lib/assets/types.ts) · [Client resolution](https://github.com/stepan-o/fruitful-lab/blob/master/apps/lab/lib/assets/client.ts) · [Asset validation](https://github.com/stepan-o/fruitful-lab/blob/master/apps/lab/scripts/assets.mjs)
4. **Define the proof before cutover.** For the later pilot, plan to compare the content digest, MIME type, cache headers and any byte ranges the client uses. Include cold and repeat loads in a browser from production and approved preview origins, and verify that restricted source objects stay private. Have ENGINE demonstrate rollback to the previous pointer and replay the same view. Compare build-output inventories before and after excluding the migrated binaries, and record the change in bytes. Older retained deployments follow their own retention schedule.

## First owner review

Return a dated storage timeline with confidence and gaps, a one-pack delivery diagram, a monthly cost range with its assumptions, and a pilot recommendation with a rollback test. This first assignment is read-only. Provisioning services, changing a live release or expiring deployments each requires a separate owner decision. Update this handoff after review with what was tested, the selected release, the owner’s decision and the next unresolved question.
