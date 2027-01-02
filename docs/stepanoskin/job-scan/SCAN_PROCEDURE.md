# Job Scan — repeatable scan procedure

This is the procedure the scheduled job (and any on-demand re-run) follows to refresh the
Stepanoskin job-scan manifest. It is self-contained so a scheduled prompt can execute it.

## Target profile (filter everything through this)

Senior growth/experimentation & product data science, 5+ years: A/B testing (frameworks built
from scratch + GrowthBook and similar), user-behavior modeling, gaming analytics. AI-dev roles
may be more junior. Contractor-from-Mexico friendly. Priorities: (1) gaming analytics/DS,
(2) edutainment, (3) any digital product doing product dev via testing/analytics. Open to
adjacent domains that fit the profile.

## Steps

1. **Research.** Use `web_search` (current year in queries). Cover each tier:
   - Gaming analytics/DS: `Playrix Nexters MY.GAMES Product Madness Voodoo Homa SayGames ZiMAD Azur Belka Tripledot CrazyLabs Kwalee Wildlife data scientist product analyst remote contractor`.
   - Gaming adtech/analytics: `Sensor Tower Moloco AppLovin Unity ironSource AppsFlyer Adjust Liftoff Naavik Liquid and Grit GameRefinery data scientist remote LatAm`.
   - Edutainment: `Novakid Duolingo Preply ELSA Crehana Platzi Lingokids Prodigy Age of Learning data scientist ML remote Latin America contractor`.
   - Broad product/experimentation: `PostHog Automattic Supabase Grafana Netlify LawnStarter Statsig GrowthBook Amplitude VWO AB Tasty Kameleoon data scientist experimentation remote contractor`; LatAm digital products `Konfio Rappi Clip Nubank Mercado Libre Kavak Bitso dLocal data scientist Mexico remote`.
   - Boards/channels: GetOnBoard, LATOjobs, WorkInLatam, RemoteRocketship, Jobgether, Landed, The Game Scientist, Hitmarker, gamejobs.co, InGameJob, experimentationjobs.com; agencies Revelo/Listopro, Terminal, Near, Tecla, Teilur, Toptal, Turing, BairesDev, Globant.
   - Verify promising roles on the employer's own careers page (`web_fetch`) before trusting them.

2. **Classify** each entry: `tier` (gaming/edutainment/product/channel), `signal`
   (mx/world/agency/restricted/monitor/board), `priority` (1 strongest MX-contractor fit, 2 strong,
   3 watch), `level`, `roles`, `segment`, `note`.

3. **Quality safeguards (mandatory before publishing):**
   - `applyUrl` must be the employer's official careers page, or a clearly-labeled LinkedIn search
     for unverified targets. Never use a raw aggregator/scam link as `applyUrl`.
   - `sourceUrl` is the evidence page (aggregator/listing allowed here).
   - All URLs `https://`. Dedup by company (case-insensitive). No duplicate companies.
   - Drop obvious scam/spam listings (e.g. "Jobs Ai" keyword-stuffed posts, unrealistically low pay
     for senior roles). Treat aggregator salary/level figures as snapshots, note uncertainty.
   - Keep only roles that fit the profile; mark no-current-opening companies as `monitor`.

4. **Build the manifest** `{ "scanDate": "YYYY-MM-DD", "entries": [ ... ] }` where each entry matches
   `apps/lab/lib/job-scan/types.ts` (`company, tier, segment, roles, level, signal, priority,
   applyUrl, sourceUrl, note`). Write it to `/tmp/job-scan.json`.

5. **Validate** before publishing. The page's `parseManifest` (in `lib/job-scan/data.ts`) is the
   authority: valid `scanDate`, 1–500 entries, unique companies, valid tier/signal/priority, https
   URLs, all string fields present. If validation fails, do NOT publish; keep the previous manifest.

6. **Publish to the gist** (this drives the live page via hourly ISR):
   ```bash
   gh gist edit 043b522c0b7504800f9efa645e85caf0 -f job-scan.json /tmp/job-scan.json
   ```
   Confirm: `curl -fsSL https://gist.githubusercontent.com/stepan-o/043b522c0b7504800f9efa645e85caf0/raw/job-scan.json`
   returns the new `scanDate` and entry count.

7. **Republish the local artifact** (optional preview surface): regenerate
   `.qwen/tmp/stepanoskin-scan.html` from the same dataset and re-run the Artifact tool with that
   same path (updates the same URL).

8. **Report** the new `scanDate`, entry count, and notable additions/removals. Do not claim a role
   is verified unless its employer page was opened.

## Notes

- Host-only: the scheduled job runs in the host Qwen session; it does not run while the host is off.
- The page falls back to the bundled seed (`lib/job-scan/seed.ts`) if the gist is unreachable or
  invalid, so a failed scan never breaks the public page.
- Updating the seed dataset in the repo is a normal code change (branch/PR); day-to-day content
  refreshes go to the gist only.